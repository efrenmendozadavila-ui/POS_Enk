# Arquitectura

## Resumen

![Arquitectura técnica actual](img/actual.png)

Hoy el POS es una **aplicación de una sola página (SPA) con cliente grueso y sin servidor propio**. Toda la lógica de negocio corre en el navegador de cada sucursal. La plataforma de claude.ai aporta tres servicios: sesión y permisos, una base de documentos en tiempo real compartida por todas las sucursales y Claude para el asistente.

```mermaid
flowchart LR
  subgraph NAV["Navegador de cada sucursal"]
    UI["Módulos de UI<br/>Vender · Inventario · Cierres…"]
    ST["Estado en memoria<br/>store + índices + render"]
    DA["Capa de datos<br/>setDoc · getDoc · delDoc · range"]
    IA["Asistente IA<br/>tools de solo lectura"]
    UI --> ST --> DA
    IA --> ST
  end
  subgraph PLAT["Plataforma claude.ai"]
    AU["Sesión y permisos<br/>por artifact"]
    DB[("Base de documentos<br/>realtime compartida")]
    CL["Claude<br/>tool calling"]
  end
  UI -.-> AU
  DA <--> DB
  IA <--> CL
```

## Capas

### Front
- Un solo archivo `index.html` con HTML, CSS y JavaScript sin framework, sin dependencias ni compilación.
- Cada vista se dibuja con plantillas de texto (`map().join('')`). Todo valor que viene de datos pasa por `esc()` antes de entrar al HTML.
- Los cambios se agrupan con `requestAnimationFrame` (`schedule()` → `renderAll()`), una reactividad casera que redibuja una vez por cuadro.
- Rutas por hash: `#vender`, `#buscar`, `#traspasos`, `#inventario`, `#clientes`, `#cierres`, `#asistente`, `#catalogo` y `#configuracion`.
- Preferencias por equipo en `localStorage`: la sucursal activa y quién atiende. El ticket en curso sobrevive a una recarga mediante `claude.hot`.

### Estado
- El objeto `S` guarda un arreglo por colección. Además hay índices `Map` para leer en O(1):
  - `pmap`: productos.
  - `imap`: inventario, con clave `SUC__SKU`.
  - `smap`: sucursales.
  - `cmap`: clientes.
- Se alimenta con suscripciones en tiempo real (`onSnapshot`). Las colecciones que crecen se suscriben con `orderBy('ts','desc').limit(n)`, con estos topes: ventas 600, movimientos 500, traspasos 400, abonos 400, entradas 200 y cierres 150.

### Acceso a datos
Es una capa tipo repositorio y **el único punto que habla con la base**:

| Función | Uso |
|---|---|
| `setDoc(path, data)` | Crea o reemplaza un documento |
| `getDoc(path)` | Lee un documento fresco del servidor, para leer, modificar y escribir |
| `delDoc(path)` | Borra un documento |
| `range(col, a, b)` | Consulta por rango de `ts`, para los cierres; si no se puede, filtra lo que ya está cargado |
| `adj(suc, sku, delta, abs, mov)` | Ajusta existencia en una cola serializada y, si se indica, registra el movimiento |
| `adjSaldo(cliente, delta)` | Ajusta el saldo del cliente en la misma cola |

Sin la plataforma, por ejemplo al abrir el archivo localmente, las mismas funciones operan sobre `S` en memoria. Es el **modo local**: funciona, pero no guarda nada.

### Modelo de datos
- La base es de documentos y está desnormalizada: cada venta, entrada y traspaso guarda una **foto** del nombre, el precio, el descuento y el costo al momento de la operación, para que el histórico no cambie si se edita el catálogo.
- La existencia es **un documento por sucursal y SKU** (`inventario/SUC__SKU`), lo que reduce los choques entre sucursales.
- La existencia y el saldo de cliente son **contadores que se modifican** con lectura, cambio y escritura.
- `movimientos` es una bitácora de entradas, ajustes, traspasos, cancelaciones e importaciones. Las ventas normales no generan movimiento, para ahorrar documentos; el kárdex las toma de `ventas`.
- Detalle por colección en [modelo-datos.md](modelo-datos.md).

### Cierres
- Se calculan al consultar: `calcular(tipo, fecha, sucursal)` trae ventas, abonos y entradas del rango y agrega en el navegador.
- Al guardar se escribe una **foto fija** en `cierres/{SUC}_{tipo}_{fecha inicio}`. Guardar otra vez el mismo periodo lo reemplaza.
- Periodos: día; semana de lunes a domingo; quincena del 1 al 15 y del 16 a fin de mes; mes calendario.

### Asistente IA
- Usa `claude.use("sample")` con *tool calling*. El modelo decide qué consultar.
- Las herramientas se ejecutan **en el navegador sobre el estado ya cargado**: `buscar_productos`, `bajo_minimo`, `resumen_ventas`, `traspasos_pendientes`, `clientes` y `valuacion_inventario`. No hay herramientas que escriban.
- Cada llamada lleva un *prompt* de sistema con el contexto: negocio, sucursal activa, fecha, IVA, descuentos, proveedores y las indicaciones del dueño que se capturan en Configuración.
- La conversación vive solo en memoria; no se guarda.

### Seguridad
- Autenticación: la sesión de claude.ai.
- Autorización: por página completa. Quien la edita puede escribir; quien solo la ve no escribe.
- **No hay roles ni restricción por sucursal**: cada usuario elige su sucursal en un selector.
- No hay secretos en el código.

## Flujos críticos

### Venta
```mermaid
sequenceDiagram
  participant C as Caja
  participant D as Capa de datos
  participant B as Base
  C->>C: totals() aplica descuento e IVA
  loop por renglón
    C->>D: adj(suc, sku, -qty)
    D->>B: get inventario/SUC__SKU
    D->>B: set qty - n
  end
  opt pago a crédito
    C->>D: adjSaldo(cliente, +total)
  end
  C->>B: set ventas/{folio}
  B-->>C: onSnapshot actualiza todas las cajas
```

### Traspaso
```mermaid
stateDiagram-v2
  [*] --> solicitado: destino pide
  [*] --> en_transito: origen envía directo
  solicitado --> en_transito: origen envía (descuenta origen)
  solicitado --> rechazado: origen rechaza
  solicitado --> cancelado: destino cancela
  en_transito --> recibido: destino recibe (suma lo que llegó)
  en_transito --> cancelado: origen cancela (regresa a origen)
  recibido --> [*]
```

## Ventajas y costos del diseño actual

| Ventaja | Costo o riesgo |
|---|---|
| Cero infraestructura, tiempo real incluido | Depende de claude.ai para operar |
| Un archivo, se itera muy rápido | No escala en equipo ni con pruebas automatizadas |
| Lógica junto al usuario, respuesta inmediata | La lógica de negocio es visible y manipulable desde el navegador |
| Lectura, cambio y escritura por documento | **No hay transacciones entre cajas.** Si dos cajas mueven el mismo SKU en el mismo instante, una escritura puede pisar a la otra. La cola local solo lo evita dentro de la misma pestaña. |
| Una base compartida sencilla | Tope de 25,000 documentos y 100 MB; sin aislamiento entre sucursales |
| La IA solo lee estado local | Ve únicamente lo que ya está cargado (por ejemplo, las últimas 600 ventas en el kárdex); los cierres sí consultan por rango |

**Uso recomendado hoy:** piloto o tienda chica, de 1 a 3 sucursales, con pocas cajas por sucursal.

## Arquitectura objetivo para producción

![Arquitectura técnica objetivo](img/produccion.png)

Versiones vectoriales: [img/produccion.svg](img/produccion.svg) y [img/actual.svg](img/actual.svg). Los diagramas se generan con `img/fuente/generar_diagramas.py` usando Tabler Icons (MIT).

```mermaid
flowchart LR
  subgraph TIENDA["Sucursal"]
    PWA["SPA / PWA offline-first<br/>IndexedDB + cola de sync"]
    AG["Agente local<br/>impresora ESC/POS · terminal"]
    PWA --- AG
  end
  subgraph NUBE["Nube"]
    API["API / Edge Functions<br/>reglas de negocio"]
    PG[("Postgres<br/>RLS por sucursal")]
    AI["Servicio IA<br/>Anthropic API + tools SQL lectura"]
    PAC["PAC CFDI 4.0"]
  end
  PWA <--> API
  API <--> PG
  API --> AI
  AI --> PG
  API --> PAC
```

1. **Postgres**, ya sea en Supabase o con una API propia en Node o .NET.
   - Existencias como **libro de movimientos** (`stock_movements`): la existencia es la suma de movimientos, mantenida en una vista materializada o en una tabla de saldos que se actualiza por *trigger*.
   - Venta, traspaso, entrada y abono como **transacciones completas** en una sola función SQL o un endpoint, que se aplican enteras o no se aplican.
2. **Seguridad**: usuarios con rol de cajero, encargado o dueño. Seguridad a nivel de registro (RLS) para que cada usuario opere solo su sucursal. Bitácora de auditoría.
3. **IA del lado del servidor**: la API de Anthropic se llama desde el backend con herramientas que hacen consultas SQL de solo lectura bajo el rol del usuario.
4. **Front que funcione sin internet**: el mismo SPA migrado a componentes, con IndexedDB y una cola de sincronización para vender aunque se caiga el internet. Los folios se generan en la caja con un prefijo por caja.
5. **Integraciones**: un proveedor de facturación (PAC) para timbrar CFDI 4.0, impresora térmica, terminal de pago e importación de listas de precios de proveedores (Nasaki, Alessia).

### Ruta de migración
| Fase | Entregable |
|---|---|
| 0 | Hecho: POS web en artifact; el modelo de datos sirve de especificación funcional |
| 1 | Esquema Postgres equivalente a `modelo-datos.md` y script de migración desde `semilla.json` o una exportación |
| 2 | Reimplementar `setDoc`, `getDoc`, `delDoc`, `range` y las suscripciones contra la API; cambiar `adj` y `adjSaldo` por llamadas transaccionales |
| 3 | Usuarios, roles y RLS por sucursal |
| 4 | Asistente IA en el backend |
| 5 | Funcionamiento sin internet, impresión de tickets y CFDI |

La UI no cambia en las fases 1 y 2, porque toda la persistencia está aislada en la capa de datos.
