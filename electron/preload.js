const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('posAPI', {
  cargar: () => ipcRenderer.sendSync('datos:cargar'),
  guardar: (json) => {
    if (!ipcRenderer.sendSync('datos:guardar', json)) throw new Error('No se pudo escribir el archivo de datos');
  },
  rutaDatos: () => ipcRenderer.sendSync('datos:ruta'),
});
