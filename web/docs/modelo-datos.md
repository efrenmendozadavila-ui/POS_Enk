# Modelo de datos

Cada colección guarda un documento por registro. `ts` es milisegundos desde 1970 y `dia` es la fecha local `AAAA-MM-DD`.

## usuarios/{id}
`nombre`, `perfil` (id de perfil), `sucursales[]` (vacío = todas), `activo`, `color`, `salt`, `pin` (SHA-256 de `salt:PIN`), `pinLen`, `ts`

## perfiles/{id}
`nombre`, `mods {modulo: bool}`, `acc {accion: bool}`. `admin`, `encargado`, `cajero` y `almacen` tienen valores predeterminados en el código; un documento con el mismo id los sobrescribe (salvo `admin`).

## sucursales/{CODIGO}
`nombre`, `dir`

## productos/{SKU normalizado}
`sku`, `nombre`, `marca`, `cat`, `compat` (modelos compatibles), `precio`, `costo`, `prov` (proveedor habitual), `ejemplo?`

El id es el SKU en mayúsculas con cualquier carácter fuera de `A-Z 0-9 _ -` cambiado por `_`.

## inventario/{SUCURSAL}__{SKU}
`suc`, `sku`, `qty`, `min`

## traspasos/{folio}
`folio`, `origen`, `destino`, `estado` (`solicitado` | `en_transito` | `recibido` | `cancelado` | `rechazado`), `items[] {sku, nombre, qty, rec?}`, `nota`, `ts`, `hist[] {e, ts, por}`

## ventas/{folio}
`folio`, `suc`, `items[] {sku, nombre, qty, precio, desc, pu, costo}`, `subtotal`, `iva`, `total`, `pago`, `recibido`, `ref`, `uid`, `cliente {id, nombre} | null`, `por`, `ts`, `dia`, `estado` (`ok` | `cancelada`), `cancel? {motivo, por, ts}`

## clientes/{id}
`nombre`, `tipo` (`publico` | `taller` | `mayoreo`), `tel`, `email`, `rfc`, `desc` (null = el del tipo), `limite`, `saldo`, `notas`, `ts`

## abonos/{folio}
`folio`, `cliente`, `nombre`, `monto`, `pago`, `suc`, `por`, `ts`, `dia`

## entradas/{folio}
`folio`, `suc`, `proveedor`, `factura`, `items[] {sku, nombre, qty, costo}`, `total`, `por`, `ts`, `dia`

## movimientos/{id}
`tipo` (Entrada proveedor, Ajuste, Traspaso salida/entrada/devuelto, Venta cancelada, Importación), `suc`, `sku`, `nombre`, `qty` (con signo), `antes`, `despues`, `ref`, `motivo?`, `costo?`, `por`, `ts`, `dia`

Las ventas normales no generan movimiento; el kárdex las toma de `ventas`.

## cierres/{SUC|TODAS}_{tipo}_{fecha inicio}
`tipo` (`dia` | `semana` | `quincena` | `mes`), `suc`, `periodo`, `desde`, `hasta`, `total`, `tickets`, `utilidad`, `arqueo {fondo, esperado, contado, dif} | null`, `texto`, `por`, `ts`

## config/general
`negocio`, `rfc`, `dir`, `tel`, `pie`, `iva`, `incluyeIva`, `descTaller`, `descMayoreo`, `pagos {Efectivo, Tarjeta, Transferencia, Crédito}`, `sinExistencia`, `pedirCajero`, `fondo`, `horasCancel`, `bloqueoMin`, `proveedores[]`, `iaNotas`
