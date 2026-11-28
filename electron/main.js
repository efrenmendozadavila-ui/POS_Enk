const { app, BrowserWindow, ipcMain, Menu, shell, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

const DATA_DIR = app.getPath('userData');
const DATA_FILE = path.join(DATA_DIR, 'datos-pos.json');
const BACKUP_DIR = path.join(DATA_DIR, 'respaldos');
const MAX_RESPALDOS = 30;

let win;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
  });
}

function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Un respaldo automático por día (se conservan los últimos MAX_RESPALDOS). */
function respaldoDiario() {
  try {
    if (!fs.existsSync(DATA_FILE)) return;
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const destino = path.join(BACKUP_DIR, `datos-pos_${hoy()}.json`);
    if (!fs.existsSync(destino)) fs.copyFileSync(DATA_FILE, destino);
    const archivos = fs.readdirSync(BACKUP_DIR).filter((f) => /^datos-pos_\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
    for (const f of archivos.slice(0, Math.max(0, archivos.length - MAX_RESPALDOS))) fs.unlinkSync(path.join(BACKUP_DIR, f));
  } catch (e) { console.error('Respaldo diario falló:', e); }
}

ipcMain.on('datos:cargar', (e) => {
  try {
    e.returnValue = fs.existsSync(DATA_FILE) ? fs.readFileSync(DATA_FILE, 'utf8') : null;
  } catch (err) {
    console.error(err);
    e.returnValue = null;
  }
});

ipcMain.on('datos:guardar', (e, json) => {
  try {
    JSON.parse(json); // nunca escribir algo corrupto
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = DATA_FILE + '.tmp';
    fs.writeFileSync(tmp, json, 'utf8');
    fs.renameSync(tmp, DATA_FILE); // escritura atómica
    e.returnValue = true;
  } catch (err) {
    console.error(err);
    e.returnValue = false;
  }
});

ipcMain.on('datos:ruta', (e) => { e.returnValue = DATA_FILE; });

function crearMenu() {
  const plantilla = [
    {
      label: 'Archivo',
      submenu: [
        { label: 'Abrir carpeta de datos y respaldos', click: () => shell.openPath(DATA_DIR) },
        { type: 'separator' },
        { label: 'Salir', role: 'quit' },
      ],
    },
    {
      label: 'Ver',
      submenu: [
        { label: 'Recargar', role: 'reload' },
        { type: 'separator' },
        { label: 'Acercar', role: 'zoomIn' },
        { label: 'Alejar', role: 'zoomOut' },
        { label: 'Tamaño normal', role: 'resetZoom' },
        { type: 'separator' },
        { label: 'Pantalla completa', role: 'togglefullscreen' },
        { label: 'Herramientas de desarrollo', role: 'toggleDevTools' },
      ],
    },
    {
      label: 'Ayuda',
      submenu: [
        {
          label: 'Atajos de teclado',
          click: () => dialog.showMessageBox(win, {
            type: 'info', title: 'Atajos de teclado',
            message: 'Atajos de teclado',
            detail: 'F1  – Ir a la pantalla de venta\nF2  – Cobrar\nEnter en el buscador – Agrega el producto (código de barras o SKU)\n3*SKU – Agrega 3 piezas de ese SKU\nEsc – Cerrar ventana emergente',
          }),
        },
        { label: `Versión ${app.getVersion()}`, enabled: false },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(plantilla));
}

function crearVentana() {
  win = new BrowserWindow({
    width: 1366,
    height: 820,
    minWidth: 1000,
    minHeight: 640,
    show: false,
    title: 'POS Refacciones',
    icon: path.join(__dirname, '..', 'build', 'icon.png'),
    backgroundColor: '#eef1f5',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.loadFile(path.join(__dirname, '..', 'index.html'));

  // Enlaces externos se abren en el navegador del sistema
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('file://')) { e.preventDefault(); shell.openExternal(url); }
  });
}

app.whenReady().then(() => {
  respaldoDiario();
  crearMenu();
  crearVentana();
});

app.on('window-all-closed', () => app.quit());
