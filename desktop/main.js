'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, safeStorage, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const { Store } = require('./store');

const DATA = process.env.ENKIL_DATA_DIR || app.getPath('userData');
const DB_FILE = path.join(DATA, 'enkil-pos.db');
const BACKUPS = path.join(DATA, 'respaldos');
const KEEP = 30;
let store, win;

if (!process.env.ENKIL_DATA_DIR && !app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

const hoy = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const stamp = () => hoy().replace(/-/g, '') + '-' + new Date().toTimeString().slice(0, 5).replace(':', '');

async function respaldoDiario() {
  try {
    fs.mkdirSync(BACKUPS, { recursive: true });
    const f = path.join(BACKUPS, `enkil-pos_${hoy()}.db`);
    if (!fs.existsSync(f)) await store.backup(f);
    const list = fs.readdirSync(BACKUPS).filter(x => /^enkil-pos_\d{4}-\d{2}-\d{2}\.db$/.test(x)).sort();
    for (const x of list.slice(0, Math.max(0, list.length - KEEP))) fs.unlinkSync(path.join(BACKUPS, x));
  } catch (e) { console.error('Respaldo diario falló', e); }
}

function open() {
  fs.mkdirSync(DATA, { recursive: true });
  store = new Store(DB_FILE);
  respaldoDiario();
  setInterval(respaldoDiario, 60 * 60 * 1000);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1366, height: 860, minWidth: 1024, minHeight: 680, show: false,
    title: 'Enkil POS', backgroundColor: '#0f1521', icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', e => e.preventDefault());
}

Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: 'Archivo', submenu: [
    { label: 'Abrir carpeta de datos y respaldos', click: () => shell.openPath(DATA) },
    { type: 'separator' }, { label: 'Salir', role: 'quit' }] },
  { label: 'Ver', submenu: [{ role: 'reload', label: 'Recargar' }, { role: 'togglefullscreen', label: 'Pantalla completa' }, { type: 'separator' },
    { role: 'zoomIn', label: 'Acercar' }, { role: 'zoomOut', label: 'Alejar' }, { role: 'resetZoom', label: 'Tamaño normal' },
    ...(app.isPackaged ? [] : [{ role: 'toggleDevTools', label: 'Herramientas de desarrollo' }])] },
]));

// ---------- datos ----------
const H = (ch, fn) => ipcMain.handle(ch, async (_e, ...a) => fn(...a));
H('db:get', (c, id) => store.get(c, id));
H('db:set', (c, id, d) => { store.set(c, id, d); return true; });
H('db:del', (c, id) => { store.del(c, id); return true; });
H('db:query', (c, opt) => store.query(c, opt || {}));

// ---------- instalación ----------
ipcMain.on('inst:get', e => { e.returnValue = store.meta('inst'); });
H('inst:set', v => {
  if (!v || !['matriz', 'sucursal'].includes(v.modo) || !/^[A-Z0-9_-]{2,12}$/.test(v.suc || '')) throw new Error('Datos de instalación no válidos');
  const prev = store.meta('inst');
  if (prev) throw new Error('Esta instalación ya está configurada');
  const inst = { modo: v.modo, suc: v.suc, nombre: String(v.nombre || v.suc).slice(0, 80), id: crypto.randomUUID(), creada: Date.now() };
  store.setMeta('inst', inst); return inst;
});
ipcMain.on('app:info', e => { e.returnValue = { version: app.getVersion(), datos: DATA }; });

// ---------- ajustes locales (no se sincronizan) ----------
H('local:get', () => { const l = store.meta('local', {}); return { ...l, aiKey: undefined, aiConfigured: !!l.aiKey }; });
H('local:set', v => { const l = store.meta('local', {}); const n = { ...l, ...v }; delete n.aiKey; if (l.aiKey) n.aiKey = l.aiKey; store.setMeta('local', n); return true; });
H('ai:setKey', key => {
  const l = store.meta('local', {});
  if (!key) delete l.aiKey;
  else l.aiKey = safeStorage.isEncryptionAvailable() ? 'enc:' + safeStorage.encryptString(key).toString('base64') : 'raw:' + key;
  store.setMeta('local', l); return true;
});
const aiKey = () => {
  const k = store.meta('local', {}).aiKey; if (!k) return null;
  return k.startsWith('enc:') ? safeStorage.decryptString(Buffer.from(k.slice(4), 'base64')) : k.slice(4);
};
H('ai:ready', () => !!store.meta('local', {}).aiKey);
H('ai:chat', async ({ messages, tools }) => {
  const key = aiKey(); if (!key) return { error: 'El asistente no tiene llave configurada', code: 'not_granted' };
  const model = store.meta('local', {}).aiModel || 'claude-sonnet-5-5';
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 2048, messages, tools: tools && tools.length ? tools : undefined }),
    });
    const j = await r.json();
    if (!r.ok) return { error: j?.error?.message || ('Error ' + r.status), code: r.status === 429 ? 'rate_limited' : 'error' };
    return { content: j.content, stop_reason: j.stop_reason };
  } catch (e) { return { error: 'Sin conexión a internet: el asistente necesita internet', code: 'offline' }; }
});

// ---------- paquetes ----------
H('sync:export', async ({ tipo, destino, ids, nombre }) => {
  const inst = store.meta('inst'); if (!inst) throw new Error('Configura la instalación primero');
  const { pkg, buffer } = store.buildPackage({ tipo, inst, destino, ids });
  const def = `ENKIL_${tipo}_${inst.suc}${destino ? '-a-' + destino : ''}_${stamp()}.enkil`;
  const r = await dialog.showSaveDialog(win, { title: 'Guardar paquete', defaultPath: path.join(app.getPath('documents'), nombre || def), filters: [{ name: 'Paquete Enkil POS', extensions: ['enkil'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, buffer);
  return { ...pkg, archivo: path.basename(r.filePath), bytes: buffer.length };
});
H('sync:import', async () => {
  const inst = store.meta('inst'); if (!inst) throw new Error('Configura la instalación primero');
  const r = await dialog.showOpenDialog(win, { title: 'Importar paquete', properties: ['openFile'], filters: [{ name: 'Paquete Enkil POS', extensions: ['enkil'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const res = store.applyPackage(fs.readFileSync(r.filePaths[0]), inst);
  return { ...res, archivo: path.basename(r.filePaths[0]) };
});

// ---------- archivos ----------
H('file:save', async (name, content, ext) => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), name), filters: ext ? [{ name: ext.toUpperCase(), extensions: [ext] }] : [] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, (ext === 'csv' ? '\ufeff' : '') + content, 'utf8'); return path.basename(r.filePath);
});
H('backup:now', async () => {
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath('documents'), `enkil-pos_respaldo_${stamp()}.db`), filters: [{ name: 'Respaldo', extensions: ['db'] }] });
  if (r.canceled || !r.filePath) return null;
  await store.backup(r.filePath); return path.basename(r.filePath);
});
H('backup:restore', async () => {
  const r = await dialog.showOpenDialog(win, { title: 'Restaurar respaldo', properties: ['openFile'], filters: [{ name: 'Respaldo', extensions: ['db'] }] });
  if (r.canceled || !r.filePaths[0]) return null;
  const Database = require('better-sqlite3');
  try { const t = new Database(r.filePaths[0], { readonly: true }); t.prepare('SELECT count(*) n FROM docs').get(); t.close(); }
  catch { throw new Error('El archivo no es un respaldo válido'); }
  await store.backup(path.join(BACKUPS, `antes-de-restaurar_${stamp()}.db`));
  store.close();
  for (const s of ['', '-wal', '-shm']) { try { fs.unlinkSync(DB_FILE + s); } catch {} }
  fs.copyFileSync(r.filePaths[0], DB_FILE);
  app.relaunch(); app.exit(0);
});
H('data:open', () => shell.openPath(DATA));

// ---------- impresión de tickets ----------
H('print:printers', async () => (await win.webContents.getPrintersAsync()).map(p => ({ name: p.name, isDefault: p.isDefault })));
H('print:text', async (text, opt = {}) => {
  const ancho = opt.ancho === 58 ? 58 : 80;
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>@page{margin:0}body{margin:0;padding:3mm;width:${ancho - 6}mm;font:${ancho === 58 ? 10 : 11.5}px/1.35 ui-monospace,Consolas,monospace;color:#000}pre{margin:0;white-space:pre-wrap;word-break:break-word;font:inherit}</style></head><body><pre>${String(text).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</pre></body></html>`;
  const w = new BrowserWindow({ show: false, width: 400, height: 600, webPreferences: { sandbox: true, javascript: true } });
  await w.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  const hpx = await w.webContents.executeJavaScript('document.body.scrollHeight');
  return new Promise(res => {
    w.webContents.print({ silent: !!opt.silent && !!opt.impresora, deviceName: opt.impresora || undefined, printBackground: false, margins: { marginType: 'none' },
      pageSize: { width: ancho * 1000, height: Math.max(60000, Math.ceil(hpx * 264.6) + 8000) } }, (ok, err) => { w.close(); res({ ok, err }); });
  });
});

app.whenReady().then(() => {
  try { open(); }
  catch (e) {
    dialog.showErrorBox('Enkil POS no pudo abrir su base de datos', `${e && e.message || e}\n\nCarpeta de datos: ${DATA}\nRevisa que no haya otra copia de Enkil POS abierta. Si el problema sigue, restaura un respaldo de la carpeta "respaldos".`);
    app.quit(); return;
  }
  createWindow();
});
app.on('window-all-closed', () => { try { store && store.close(); } catch {} app.quit(); });
