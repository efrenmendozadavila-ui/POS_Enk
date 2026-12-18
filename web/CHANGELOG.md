# Historial de cambios

## Escritorio 1.1.0 · 2026-12-17
- **Niveles de acceso por módulo** en los perfiles: Sin acceso, Solo consulta o Edición. Cada pantalla oculta lo que el nivel no permite y las funciones lo validan antes de actuar. Por ejemplo, el cajero consulta clientes y les vende, pero no los crea ni los edita.
- Si la base de datos no abre al iniciar, la app muestra un mensaje con la carpeta de datos y cómo restaurar.

## Escritorio 1.0.0 · 2026-12-17
App de escritorio para Windows en [`desktop/`](../desktop) (fase 1 de producción para la red Flacos / Dimor).
- Instalación como **Matriz Dimor** o **Sucursal**, cada una con su base SQLite, sin internet.
- **Paquetes de sincronización** `.enkil` con reglas de propiedad por colección, huella SHA-256 y aplicación en una sola transacción.
- **Precios por sucursal** administrados por la Matriz.
- **Turnos** con fondo, retiros y depósitos, y corte con efectivo esperado contra contado.
- **Devoluciones y garantías** con seguimiento, **apartados** con abonos, **cotizaciones** con vigencia.
- **Exportación CSV para facturar** fuera del POS (ventas con factura y factura global), con datos fiscales del cliente y claves SAT del producto.
- Impresión de ticket térmico de 80 o 58 mm, respaldos diarios automáticos, respaldar y restaurar.
- Asistente IA opcional con la llave guardada cifrada en la computadora.

## 0.3.0 · 2026-12-17
### Agregado
- **Usuarios y perfiles**: entrada con PIN, pantalla "¿Quién atiende?", bloqueo manual y automático, sucursales por usuario, matriz de permisos por módulo y por acción, perfiles predeterminados (Administrador, Encargado, Cajero, Almacén) y perfiles personalizados.
- Las ventas registran el usuario (`uid`).
### Cambiado
- **Nueva experiencia tipo POS comercial**: barra lateral con íconos (compacta en tablet, inferior en teléfono), cuadrícula táctil de productos con categorías, carrito fijo, pantalla de cobro con teclado numérico, montos rápidos y pantalla de venta completada; atajos F2/F4.
- Se ocultan costos, utilidad y valuación a perfiles sin permiso, también en el asistente IA.
- "Ventas de hoy" pasa a un botón en el carrito.

## 0.2.0 · 2026-12-17
### Agregado
- **Configuración**:
  - negocio y ticket;
  - IVA y precios con o sin IVA;
  - descuentos de taller y mayoreo;
  - formas de pago;
  - vender sin existencia y obligar a capturar quién atiende;
  - fondo de caja y horas para cancelar;
  - sucursales y proveedores;
  - indicaciones para la IA;
  - borrar datos de ejemplo.
- **Inventario**: entradas de proveedor que actualizan el costo, ajustes con motivo, movimientos, kárdex y valuación por sucursal y categoría.
- **Clientes**: tipos con descuento, límite de crédito, saldo, abonos e historial; asignación de cliente al ticket.
- **Ventas**: pago a crédito con validación de límite; cancelación con motivo y plazo.
- **Cierres**: día, semana, quincena y mes, por sucursal o todas. Utilidad bruta, desgloses, productos más vendidos, arqueo de caja, guardado y análisis con IA.
- **Asistente IA** con herramientas de solo lectura sobre productos, faltantes, ventas, traspasos, clientes y valuación.

### Corregido
- La búsqueda ignora acentos ("bujia" encuentra "Bujía").

## 0.1.0 · 2026-12-17
### Agregado
- Venta con ticket, IVA desglosado y corte del día.
- Búsqueda de SKU con existencia en todas las sucursales.
- Traspasos entre sucursales: solicitar, enviar, recibir con diferencias, rechazar y cancelar.
- Inventario por sucursal con mínimos y sugerencias de traspaso.
- Catálogo con importación CSV.
