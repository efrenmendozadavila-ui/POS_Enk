# POS Refacciones

Punto de venta de escritorio para Windows, pensado para refaccionarias y tiendas de accesorios automotrices. Funciona sin internet y guarda todo en la PC.

## Funciones

- **Venta**
  - Busca por nombre, SKU, código de barras, marca o vehículo compatible (por ejemplo, `tsuru 2010` o `balatas jetta`).
  - Funciona con lector de código de barras: al escanear o escribir el código y presionar Enter, el producto se agrega.
  - `3*SKU` agrega 3 piezas de ese SKU.
  - El precio se puede ajustar en cada línea (por ejemplo, para mayoreo) y se puede aplicar un descuento global.
  - Puedes asignar un cliente a la venta.
- **Cobro**
  - Efectivo (con botones de billetes rápidos y cálculo de cambio), tarjeta o transferencia (con referencia).
  - Imprime el ticket en impresora térmica de 80 mm.
- **Inventario**
  - SKU, código de barras, categoría, marca, compatibilidad, ubicación en el almacén, costo, precio, margen, existencia y stock mínimo.
  - Alertas de stock bajo y botón de entrada de mercancía.
  - Importa y exporta en CSV (compatible con Excel).
- **Ventas**
  - Historial con filtros por fecha, folio o cliente.
  - Ver detalle, reimprimir y cancelar ventas; al cancelar, las piezas regresan al inventario.
  - Exporta en CSV.
- **Clientes**
  - Datos de contacto, RFC, vehículo e historial de compras.
- **Corte de caja**
  - Totales por forma de pago, efectivo esperado en caja (fondo inicial + ventas en efectivo), IVA, descuentos, costo, utilidad y productos más vendidos.
  - Se puede imprimir.
- **Configuración**
  - Datos del negocio para el ticket.
  - Tasa de IVA y si los precios ya incluyen IVA.
  - Respaldo y restauración en JSON.

### Atajos de teclado

| Tecla | Acción |
|---|---|
| F1 | Ir a la pantalla de venta |
| F2 | Cobrar |
| Enter (en el buscador) | Agregar el producto con ese código o SKU |
| Esc | Cerrar la ventana emergente |

## Dónde se guardan los datos

En `%APPDATA%\POS Refacciones\datos-pos.json`.

- Cada día que se abre el programa se crea un respaldo automático en la subcarpeta `respaldos` (se conservan los últimos 30).
- Para abrir esa carpeta, usa **Archivo → Abrir carpeta de datos y respaldos**.
- Al desinstalar el programa no se borran los datos.

## Instalar en Windows

Descarga desde la pestaña **Actions** del repositorio (workflow *Compilar para Windows* → artefacto `POS-Refacciones-Windows`):

- `POS Refacciones-Setup-x.y.z.exe`: el instalador. Crea accesos directos en el escritorio y en el menú Inicio.
- `POS Refacciones-Portable-x.y.z.exe`: no requiere instalación.

> Como el ejecutable no está firmado digitalmente, Windows SmartScreen puede mostrar una advertencia la primera vez. Da clic en *Más información → Ejecutar de todas formas*.

## Desarrollo

Requisitos: Node.js 20 o superior.

```bash
npm install
npm start          # abre la aplicación
npm run dist:win   # genera el instalador y el portable en dist/ (en Windows)
```

`index.html` también se puede abrir directamente en un navegador para hacer pruebas rápidas. En ese caso los datos se guardan en el `localStorage` del navegador.

Estructura:

```
index.html, css/, js/     Interfaz y lógica del punto de venta
electron/main.js          Ventana, menú, guardado en archivo y respaldos
electron/preload.js       Puente seguro entre la interfaz y el sistema de archivos
build/                    Íconos de la aplicación
```
