# Guía de operación

## Puesta en marcha
0. **Acceso**: la primera vez que se abre, crea el usuario administrador con tu PIN. En **Usuarios** da de alta a cada persona con su perfil y sus sucursales.
1. **Configuración**: captura los datos del negocio, IVA, descuentos y formas de pago, el fondo de caja y los proveedores. Pulsa *Guardar configuración*.
2. **Sucursales**: da de alta cada una con un código corto (por ejemplo `TOL`) y su nombre.
3. **Catálogo**: importa los productos con `plantillas/productos.csv` y luego las existencias por sucursal con `plantillas/existencias.csv`.
4. **Clientes**: da de alta talleres y clientes de mayoreo con su límite de crédito.
5. Borra los datos de ejemplo desde Configuración.
6. Comparte la página con tu equipo con permiso de edición. Cada persona entra con su PIN; la sucursal se limita a las que tenga asignadas.

## Rutina diaria por sucursal
| Momento | Acción |
|---|---|
| Apertura | Revisa *Traspasos → Por enviar / Por recibir* y las sugerencias en *Inventario* |
| Durante el día | Vende; si falta una pieza, *Pedir a…*; registra entradas de proveedor cuando llegue mercancía |
| Al recibir un traspaso | Cuenta físicamente y confirma la cantidad real |
| Cierre | *Cierres → Día*, captura el efectivo contado y *Guardar cierre* |

## Cierres periódicos
- **Semanal** (lunes): *Cierres → Semana* con "Todas las sucursales" y *Analizar con IA* para obtener acciones de surtido y cobranza.
- **Quincenal**: útil para cortes de comisiones y para la cobranza a talleres.
- **Mensual**: utilidad bruta, valuación de inventario y compras del mes.

## Preguntas útiles para el asistente
- "¿Qué me falta en esta sucursal y quién lo tiene?"
- "¿Qué hay para frenos de FT150 y en qué sucursal?"
- "¿Cómo van las ventas de la semana en todas las sucursales?"
- "¿Qué talleres me deben y cuánto?"
- "Arma el pedido para Nasaki con lo que está bajo mínimo."

## Buenas prácticas
- Un SKU por pieza, igual en todas las sucursales.
- No edites a mano la existencia de una pieza que está en un traspaso en tránsito; recíbelo primero.
- Usa el motivo correcto en los ajustes: la merma y el conteo físico se distinguen en el kárdex.
- Guarda el cierre de día todos los días; la lista de cierres guardados sirve de bitácora de caja.

## Límites actuales
- Los perfiles y PIN se validan en el navegador: ordenan la operación pero no son seguridad fuerte; quien puede editar la página puede leer los datos.
- No hay impresión de ticket ni CFDI.
- La base admite 25,000 documentos y cada venta ocupa uno. Sirve para un piloto; ver la ruta de migración en [arquitectura.md](arquitectura.md).
- Si dos cajas venden el mismo SKU en el mismo segundo, una de las escrituras de existencia puede perderse. Conviene un conteo físico periódico de las piezas de alta rotación.
