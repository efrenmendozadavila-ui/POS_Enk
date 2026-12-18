# Enkil POS web — punto de venta multi-sucursal

Punto de venta para refaccionaría de motocicletas con varias sucursales. Es una sola página (`index.html`) sin build: HTML, CSS y JavaScript sin dependencias.

> **Versión de producción (fase 1):** app de escritorio para Windows en [`desktop/`](../desktop/README.md), con base local por sucursal y sincronización por paquetes con la Matriz.

## Documentación

| Documento | Contenido |
|---|---|
| [docs/arquitectura.md](docs/arquitectura.md) | Arquitectura actual con diagramas, flujos de venta y traspaso, ventajas y costos, arquitectura objetivo y ruta de migración |
| [docs/modulos.md](docs/modulos.md) | Módulos y reglas de negocio (descuentos, IVA, crédito, traspasos, arqueo, cierres) |
| [docs/modelo-datos.md](docs/modelo-datos.md) | Colecciones y campos |
| [docs/decisiones.md](docs/decisiones.md) | Registro de decisiones de arquitectura (ADR) |
| [docs/operacion.md](docs/operacion.md) | Puesta en marcha, rutina diaria, cierres y buenas prácticas |
| [CHANGELOG.md](CHANGELOG.md) | Historial de versiones |

## Módulos

| Módulo | Qué hace |
|---|---|
| Acceso | Usuarios con PIN y perfiles (Administrador, Encargado, Cajero, Almacén o personalizados) que muestran u ocultan módulos y acciones. |
| Vender | Cuadrícula táctil con categorías y pantalla de cobro con teclado. Búsqueda por SKU, descripción, marca o modelo (sin importar acentos). Muestra existencia aquí y en otras sucursales. Ticket con cliente, descuento por tipo, IVA, pago en efectivo/tarjeta/transferencia/crédito, cambio y cancelación con motivo. |
| Buscar entre sucursales | Matriz producto × sucursal con piezas en tránsito y botón para pedir. |
| Traspasos | Solicitado → en tránsito (descuenta origen) → recibido (suma destino, admite diferencias). Rechazo y cancelación con devolución. |
| Inventario | Existencias y mínimos, sugerencias de traspaso, entradas de proveedor (actualiza costo), movimientos y kárdex, valuación por sucursal y categoría. |
| Clientes | Público, taller y mayoreo; descuento propio o por tipo; límite de crédito, saldo, abonos e historial. |
| Cierres | Día, semana (lun–dom), quincena (1–15 / 16–fin) y mes, por sucursal o todas. Utilidad bruta sin IVA, formas de pago, por cajero/sucursal/día, top productos, crédito y abonos, compras, cancelaciones, traspasos. Arqueo de caja en el cierre de día. |
| Asistente IA | Responde con datos del sistema: productos y compatibilidades, faltantes, ventas por periodo, traspasos pendientes, clientes y valuación. Solo lectura. |
| Catálogo | Alta y edición de productos, importación CSV de productos y existencias. |
| Usuarios | Alta de usuarios, sucursales asignadas, matriz de permisos y bloqueo automático. |
| Configuración | Negocio y ticket, IVA, descuentos, formas de pago, reglas de venta, fondo de caja, sucursales, proveedores, indicaciones para la IA. |

## Cómo corre hoy

La página está pensada para vivir como artifact de claude.ai, que le da dos servicios a través de `window.claude.use(...)`:

- `db`: base de datos compartida en tiempo real entre todos los que abren la página (API tipo Firestore: `collection`, `doc`, `get`, `set`, `delete`, `where`, `orderBy`, `limit`, `onSnapshot`).
- `sample`: llamadas a Claude con herramientas para el asistente.

Si abres `index.html` directo en un navegador, arranca en **modo local**: funciona, pero no guarda nada al recargar y el asistente queda desactivado.

## Llevarlo a un servidor propio

Toda la persistencia pasa por cuatro funciones en el script: `setDoc`, `delDoc`, `getDoc` y `range`, más las suscripciones en el bloque de arranque (`sub(...)`). Para migrar a Supabase, Firebase o una API propia basta con reimplementar esas funciones con el mismo modelo de datos (ver `docs/modelo-datos.md`) y cambiar el asistente para que llame a la API de Anthropic desde un backend.

## Datos de ejemplo y plantillas

- `datos-ejemplo/semilla.json`: 3 sucursales, 12 productos, existencias y 3 clientes de ejemplo, agrupados por colección.
- `plantillas/productos.csv` y `plantillas/existencias.csv`: formato para la importación desde Catálogo.

## Pendientes

- Usuarios y permisos por sucursal (hoy se elige la sucursal en un selector).
- Impresión de ticket y facturación CFDI con un PAC.
- La base del artifact admite 25,000 documentos; para operación de largo plazo conviene backend propio.
