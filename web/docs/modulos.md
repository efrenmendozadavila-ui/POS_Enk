# Módulos y reglas de negocio

## Acceso, usuarios y perfiles
- **Primer uso**: si no hay usuarios, la caja pide crear al administrador con nombre y PIN de 4 a 6 dígitos.
- **Entrada**: pantalla "¿Quién atiende?" con los usuarios activos; cada uno entra con su PIN en un teclado numérico. El PIN se valida al completar sus dígitos.
- **Bloqueo**: botón de candado y bloqueo automático tras N minutos sin uso (0 = nunca). Al bloquear, la venta en curso se conserva.
- **Sesión**: cada venta guarda `por` (nombre) y `uid` (id del usuario).
- **Sucursales por usuario**: un usuario puede operar todas las sucursales o solo las que se le asignen; el selector de sucursal muestra solo esas.

### Perfiles predeterminados
| Módulo / acción | Administrador | Encargado | Cajero | Almacén |
|---|:-:|:-:|:-:|:-:|
| Vender | ✓ | ✓ | ✓ |  |
| Buscar en sucursales | ✓ | ✓ | ✓ | ✓ |
| Traspasos | ✓ | ✓ | ✓ | ✓ |
| Inventario | ✓ | ✓ |  | ✓ |
| Clientes | ✓ | ✓ | ✓ |  |
| Cierres | ✓ | ✓ |  |  |
| Asistente IA | ✓ | ✓ | ✓ |  |
| Catálogo | ✓ | ✓ |  | ✓ |
| Usuarios | ✓ |  |  |  |
| Configuración | ✓ |  |  |  |
| Vender a crédito | ✓ | ✓ | ✓ |  |
| Cancelar ventas | ✓ | ✓ |  |  |
| Crear y editar clientes | ✓ | ✓ | ✓ |  |
| Enviar y cancelar traspasos | ✓ | ✓ |  | ✓ |
| Registrar entradas de proveedor | ✓ | ✓ |  | ✓ |
| Ajustar existencias | ✓ | ✓ |  | ✓ |
| Ver costos, utilidad y valuación | ✓ | ✓ |  |  |
| Borrar productos | ✓ |  |  |  |
| Cierres de todas las sucursales | ✓ |  |  |  |

- Los perfiles se editan en la matriz del módulo **Usuarios**; se pueden crear perfiles nuevos copiando los permisos de otro.
- **Administrador** siempre tiene todo y no se puede editar. Siempre debe quedar al menos un administrador activo.
- Lo que el perfil no permite **se oculta**: módulos del menú, botones (Cancelar, Ajustar, Enviar, Borrar, Nuevo cliente, Entrada de mercancía), columnas de costo y margen, la pestaña de valuación, la utilidad en cierres y los costos en las respuestas del asistente. Si alguien entra por enlace a un módulo no permitido, se le manda al primero que sí tiene.


## Vender
- **Pantalla táctil**: cuadrícula de productos con filtro por categoría, precio con descuento del cliente, existencia aquí y en otras sucursales, y contador de piezas en la venta. Los productos sin existencia muestran **Pedir a…** para generar el traspaso.
- **Venta actual** a la derecha (en teléfono, barra flotante "Ver venta"), con cantidades −/+ y total grande.
- **Cobro**: pantalla con forma de pago (efectivo, tarjeta, transferencia, crédito), teclado numérico, montos rápidos (exacto y redondeos), cambio en vivo y referencia opcional para tarjeta o transferencia. Al cobrar muestra el cambio en grande, el folio y botones para ver o copiar el ticket o iniciar una nueva venta.
- **Atajos**: F2 enfoca la búsqueda, F4 o F9 abre el cobro, Enter confirma, Esc cierra.
- **Búsqueda** por SKU, descripción, marca, categoría o modelo compatible. Ignora acentos y mayúsculas, y la búsqueda debe coincidir en todas las palabras. Enter con un SKU exacto lo agrega al ticket.
- Cada resultado muestra la existencia en la sucursal activa, las piezas en tránsito hacia ella y la existencia en las otras sucursales, con un botón **Pedir a…** a la que más tiene.
- **Cliente en el ticket**: el descuento es el propio del cliente o, si no tiene, el de su tipo (taller o mayoreo, según Configuración).
- **Totales**: si los precios incluyen IVA, `base = total / (1 + IVA)`; si no, `total = base × (1 + IVA)`. Cada precio unitario con descuento se redondea a centavos.
- **Formas de pago**: las activas en Configuración. Crédito aparece solo con un cliente que tenga límite y bloquea el cobro si `saldo + total > límite`.
- **Sin existencia**: no deja cobrar, salvo que Configuración permita vender en negativo. Ofrece pedir el faltante por traspaso.
- **Quién atiende**: opcionalmente obligatorio antes de cobrar.
- **Cancelación de venta**: requiere motivo y estar dentro del plazo en horas de Configuración. Regresa las piezas, revierte el saldo si fue a crédito y registra un movimiento "Venta cancelada".
- **Ticket**: datos del negocio, sucursal, folio, renglones con descuento, subtotal, IVA, total, pago, cambio y pie. Se copia como texto.

## Buscar entre sucursales
Muestra una matriz producto × sucursal con existencia, piezas en tránsito y total. Un filtro deja solo lo que no tengo en mi sucursal y sí hay en otra.

## Traspasos
| Estado | Quién actúa | Efecto en inventario |
|---|---|---|
| Solicitado | El destino lo crea | Ninguno |
| En tránsito | El origen envía | −qty en origen (movimiento "Traspaso salida") |
| Recibido | El destino confirma la cantidad real | +recibido en destino ("Traspaso entrada"); si no coincide, queda "con diferencias" |
| Rechazado | El origen | Ninguno |
| Cancelado | Destino si estaba solicitado; origen si estaba en tránsito | Si estaba en tránsito, +qty en origen ("Traspaso devuelto") |

- Si el origen es la sucursal activa, el traspaso se crea ya en tránsito.
- No se puede enviar sin existencia suficiente.
- Cada cambio de estado queda en el historial con fecha y quién lo hizo.

## Inventario
- **Existencias**: existencia, mínimo, piezas en tránsito y existencia en otras sucursales. El menú muestra un contador de piezas bajo mínimo.
- **Sugerencias de traspaso**: para cada pieza bajo mínimo, propone la sucursal con mayor sobrante (existencia menos su propio mínimo). La cantidad sugerida es el menor entre lo que me falta, descontando lo que ya viene en tránsito, y ese sobrante.
- **Ajuste**: captura la existencia física y el mínimo, con motivo (conteo físico, merma, garantía, corrección o uso interno). Registra la diferencia.
- **Entrada de mercancía**: proveedor, factura y renglones con cantidad y costo. Suma existencia y, si se elige, actualiza el costo del producto. Guarda el documento en `entradas`.
- **Movimientos y kárdex**: el kárdex de una pieza combina sus movimientos con las ventas recientes.
- **Valuación**: valor a costo y a precio de venta por sucursal, y a costo por categoría.

## Clientes
- Tipos: público, taller y mayoreo. Campos: teléfono, correo, RFC, descuento propio, límite de crédito y notas.
- **Saldo**: sube con cada venta a crédito y baja con abonos o cancelaciones.
- **Abono**: monto y forma de pago. Cuenta en el arqueo si es en efectivo.
- El botón **Venderle** abre Vender con el cliente asignado.

## Cierres
- **Periodos**: día; semana de lunes a domingo; quincena del 1 al 15 y del 16 a fin de mes; mes. Se calculan para una sucursal o para todas.
- **Indicadores**:
  - ventas netas, tickets y ticket promedio;
  - utilidad bruta sin IVA, igual a la base menos el costo sin IVA, y su margen;
  - crédito otorgado y abonos;
  - compras a proveedores, cancelaciones y traspasos.
- **Desgloses**: por forma de pago; por quien atendió o por sucursal; por día; los 10 productos más vendidos.
- **Arqueo** (solo en cierre de día por sucursal): `esperado = fondo + ventas en efectivo + abonos en efectivo`, y `diferencia = contado − esperado`.
- **Guardar** deja una foto fija con el texto del resumen. **Analizar con IA** envía el resumen al asistente.

## Asistente IA
Responde con los datos del sistema y nunca inventa existencias ni precios. Solo consulta; para cualquier acción, indica qué hacer en el sistema. Las indicaciones del dueño se capturan en Configuración.

## Catálogo
Alta y edición de productos: SKU, descripción, marca, categoría, compatibles, precio, costo y proveedor habitual. Muestra el margen. Importa productos y existencias desde CSV o pegando desde Excel, con plantillas en `plantillas/`.

## Configuración
Se guarda en `config/general` y aplica a todas las sucursales:
- negocio y datos del ticket;
- IVA y si los precios lo incluyen;
- descuentos de taller y mayoreo;
- formas de pago;
- vender sin existencia y obligar a capturar quién atiende;
- fondo de caja y horas para cancelar;
- proveedores e indicaciones para la IA.

Aquí también se administran las sucursales y se borran los datos de ejemplo.
