# Enkil POS · escritorio (fase 1)

Punto de venta para la red de franquicias **Flacos / Dimor**. Se instala en Windows, guarda sus datos en una base **SQLite** en cada computadora y funciona **sin internet**. La Matriz consolida la información de las sucursales mediante **paquetes de sincronización** (archivos `.enkil`).

```
Matriz Dimor (CEDIS) ──paquete de catálogo, precios, usuarios y red──▶ Sucursal
        ▲                                                                │
        └──────────paquete de ventas, turnos, inventario, etc.───────────┘
Sucursal A ──archivo de traspaso (viaja con la mercancía)──▶ Sucursal B
```

## Obtener el instalador
1. En GitHub, abre **Actions → "Enkil POS · instalador Windows"**.
2. Abre la ejecución más reciente y descarga el artefacto **EnkilPOS-Windows**. Trae `EnkilPOS-Setup-x.y.z.exe`.
3. Para una versión publicada, crea un tag `enkil-v1.0.0`: el instalador queda adjunto en *Releases*.

> El instalador no está firmado digitalmente. La primera vez Windows SmartScreen puede advertir: *Más información → Ejecutar de todas formas*. Para quitar el aviso se necesita un certificado de firma de código.

## Primer arranque
| Computadora | Pasos |
|---|---|
| **Matriz** | Elige *Matriz Dimor*, código del CEDIS (ej. `CEDIS`) → crea el administrador → **Configuración**: negocio, IVA, sucursales (`TOL`, `MET`, …), proveedores → **Catálogo**: productos con su precio por sucursal → **Usuarios** → **Sincronizar → Enviar a una sucursal** (un paquete por sucursal). |
| **Sucursal** | Elige *Sucursal* y escribe **exactamente** el código que la Matriz le dio → **Importar paquete de la Matriz** → entra con tu PIN → **Catálogo → Importar existencias** para la carga inicial. |

## Operación diaria (sucursal)
1. **Abrir turno** con el fondo de caja.
2. Vender. Desde la venta también se puede **Cotizar** o **Apartar**.
3. Las devoluciones y garantías se registran en **Ventas**, desde la venta original.
4. **Cerrar turno**: se captura el efectivo contado y se imprime el corte.
5. **Sincronizar → Generar paquete para la Matriz** y enviarlo por USB, correo o WhatsApp. Recomendado: diario.

## Módulos
- **Vender**: cuadrícula táctil, lector de código de barras, cobro con teclado, ticket térmico de 80 o 58 mm.
- **Ventas**: historial por día; devoluciones y garantías con seguimiento; apartados (anticipo, abonos, entrega y cancelación); cotizaciones con vigencia; exportación CSV para facturar en otro sistema (con factura o global a público en general).
- **Turnos**: fondo, retiros y depósitos, corte con efectivo esperado contra contado.
- **Buscar en sucursales**: existencias de toda la red según el último paquete de la Matriz.
- **Traspasos**: solicitar, enviar (genera el archivo que viaja con la mercancía) y recibir con diferencias.
- **Inventario, Clientes, Cierres, Asistente IA, Catálogo, Usuarios, Configuración**: igual que la versión web. El catálogo, los precios, los usuarios y la configuración del negocio se administran **solo en la Matriz**.

## Perfiles y niveles de acceso
Para cada módulo, cada perfil tiene un nivel: **Sin acceso** (no aparece en el menú), **Solo consulta** (puede ver, pero los botones que cambian datos no aparecen) o **Edición**. Las acciones finas (crédito, cancelar, devoluciones, apartados, retiros de caja, exportar para facturar, enviar traspasos, entradas, ajustes, ver costos, borrar productos, cierres de toda la red) se marcan aparte.

| Módulo | Administrador | Encargado | Cajero | Almacén |
|---|---|---|---|---|
| Vender | Edición | Edición | Edición | — |
| Ventas | Edición | Edición | Consulta | — |
| Buscar en sucursales | Acceso | Acceso | Acceso | Acceso |
| Traspasos | Edición | Edición | Edición (pide y recibe) | Edición |
| Inventario | Edición | Edición | — | Edición |
| Clientes | Edición | Edición | **Consulta (los ve y les vende)** | — |
| Cierres | Edición | Edición | — | — |
| Asistente IA | Acceso | Acceso | Acceso | — |
| Catálogo | Edición | Edición | — | Consulta |
| Sincronizar | Edición | Edición | — | Edición |
| Usuarios, Configuración | Edición | — | — | — |

Los perfiles se editan en la **Matriz** y llegan a las sucursales en el paquete. Si hay perfiles guardados en el formato anterior (sí/no), se convierten solos: "sí" pasa a Edición. Clientes pasa a Consulta si el perfil no podía editar clientes.

## Datos y respaldos
- Carpeta de datos: `%APPDATA%\Enkil POS\` → `enkil-pos.db` y `respaldos\`. Se abre desde *Archivo → Abrir carpeta de datos*.
- Respaldo automático diario (se guardan los últimos 30), más **Respaldar ahora** y **Restaurar** en Configuración. Antes de restaurar se guarda una copia de los datos actuales.

## Asistente IA
Es opcional y necesita internet. En **Configuración → Esta computadora** se captura la llave de la API de Anthropic. Se guarda cifrada con el almacén seguro de Windows y nunca sale en los paquetes.

## Desarrollo
```bash
cd desktop
npm install          # instala y recompila better-sqlite3 para Electron
npm start            # abre la app
npm rebuild better-sqlite3 && npm test   # pruebas de sincronización con Node
npm run dist:win     # instalador (en Windows o en CI)
```
- La prueba de punta a punta (`test/e2e.js`) levanta una Matriz y dos sucursales reales en Electron y valida el flujo completo. En Linux se corre con `xvfb-run -a node test/e2e.js`.
- **Demo sin instalar**: ver [demo/README.md](demo/README.md).
- Documentación: [docs/sincronizacion.md](docs/sincronizacion.md) y [docs/arquitectura.md](docs/arquitectura.md).
