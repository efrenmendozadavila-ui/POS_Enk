# Demo en navegador

Permite ver y probar la app de escritorio sin instalarla (por ejemplo, desde una Mac). Simula tres computadoras: **Matriz Dimor CEDIS**, **Flacos Toluca** y **Flacos Metepec**. Cada una tiene su propia base, guardada en el navegador, y una bandeja compartida reemplaza a los archivos `.enkil`.

Para armarla:
1. Copia `desktop/renderer/` a una carpeta nueva.
2. Copia `demo.js` a `js/` y `demo.css` a `css/`.
3. En `index.html`, agrega `<link rel="stylesheet" href="css/demo.css">` después de `app.css`, y `<script src="js/demo.js"></script>` antes de `bridge.js`.
4. Sírvela con cualquier servidor estático, por ejemplo `python3 -m http.server`.

PIN de la demo: Efrén 1111 (administrador), Ana 2222 (cajera, Toluca), Luis 3333 (encargado, Metepec).

Lo que la demo no hace: imprimir (muestra el ticket en pantalla), guardar archivos (copia el CSV al portapapeles), respaldos ni el asistente IA.
