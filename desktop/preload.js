'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const inv = (ch, ...a) => ipcRenderer.invoke(ch, ...a);
contextBridge.exposeInMainWorld('enkil', {
  get: (c, id) => inv('db:get', c, id),
  set: (c, id, d) => inv('db:set', c, id, d),
  del: (c, id) => inv('db:del', c, id),
  query: (c, opt) => inv('db:query', c, opt),
  inst: () => ipcRenderer.sendSync('inst:get'),
  setInst: v => inv('inst:set', v),
  info: () => ipcRenderer.sendSync('app:info'),
  localGet: () => inv('local:get'),
  localSet: v => inv('local:set', v),
  aiSetKey: k => inv('ai:setKey', k),
  aiReady: () => inv('ai:ready'),
  ai: req => inv('ai:chat', req),
  exportPkg: spec => inv('sync:export', spec),
  importPkg: () => inv('sync:import'),
  saveFile: (name, content, ext) => inv('file:save', name, content, ext),
  backupNow: () => inv('backup:now'),
  restore: () => inv('backup:restore'),
  openData: () => inv('data:open'),
  printers: () => inv('print:printers'),
  printText: (t, o) => inv('print:text', t, o),
});
