# Sincronización por paquetes (fase 1)

Cada computadora tiene su propia base. La información viaja en archivos `.enkil`: JSON comprimido con gzip y una huella SHA-256 que detecta si el archivo está dañado o fue alterado. Importar un paquete es **idempotente**: se puede importar varias veces o en distinto orden sin duplicar nada.

## Quién manda en cada dato
| Colecciones | Dueño | Regla al importar |
|---|---|---|
| productos, precios, sucursales, usuarios, perfiles, config | **Matriz** | La sucursal acepta solo lo que viene de la Matriz; la Matriz ignora cambios de las sucursales a estos datos. |
| inventario, ventas, abonos, movimientos, entradas, cierres, turnos, devoluciones, apartados, cotizaciones, clientes | **La sucursal del registro** (`suc`) | La Matriz acepta de cada sucursal solo sus propios registros. Una sucursal nunca deja que un paquete sobrescriba lo suyo. De la Matriz, la sucursal solo recibe el **inventario de las demás** (vista de la red). |
| traspasos | Compartida (origen y destino) | Gana el estado más avanzado (`solicitado` < `en_transito` < `recibido`/`cancelado`/`rechazado`); si empatan, el más reciente. Un estado nunca retrocede. |
| sync | Local | Bitácora de paquetes; nunca se exporta. |

- Cada escritura lleva una marca `upd` (milisegundos, siempre creciente). Entre dos versiones del mismo registro gana la más reciente.
- Las bajas se guardan como **borrado lógico**, así un producto borrado en la Matriz también desaparece en las sucursales.
- Los folios llevan el código de la sucursal (`V-TOL-261217-AB12`) para que no choquen entre sucursales.

## Tipos de paquete
| Tipo | Lo genera | Contenido | Lo importa |
|---|---|---|---|
| `sucursal` | Sucursal | Todo lo que es dueño la sucursal + los traspasos donde participa | Matriz (y opcionalmente otra sucursal, para traspasos) |
| `matriz` | Matriz, uno por sucursal destino | Catálogo, precios, sucursales, usuarios, perfiles, configuración, inventario de toda la red y los traspasos de esa sucursal | Solo la sucursal destino (las demás lo rechazan) |
| `traspaso` | Origen o destino de un traspaso | El documento del traspaso | La otra sucursal |

## Flujo de un traspaso sin internet
1. **Metepec** pide 2 piezas a **Toluca** y genera el *archivo del traspaso*. También llega a Toluca vía la Matriz.
2. **Toluca** lo importa, pulsa **Enviar** (se descuentan 2 piezas) y guarda el archivo, que viaja con la mercancía.
3. **Metepec** lo importa y pulsa **Recibir**, capturando la cantidad real (se suman las piezas).
4. En sus siguientes paquetes, la Matriz ve el traspaso cerrado en ambas sucursales.

## Validaciones
- Un paquete de la Matriz para `TOL` es rechazado en `MET`.
- Una instalación no puede importar su propio paquete.
- Una sucursal no puede introducir registros de otra sucursal en la Matriz.
- Si la huella SHA-256 no coincide, el paquete se rechaza completo.
- Todo paquete se aplica en una sola transacción: entra completo o no entra.

## Fase 2 (en línea)
Los mismos paquetes se enviarán solos a un servicio en la nube, por ejemplo cada 5 minutos o al cerrar el turno. El formato, las reglas de propiedad y la resolución de conflictos no cambian; solo deja de ser necesario mover archivos a mano.
