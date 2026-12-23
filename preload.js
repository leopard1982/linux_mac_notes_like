const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('nativeStore', {
  load: () => ipcRenderer.invoke('notes:load'),
  put: (kind, obj) => ipcRenderer.invoke('notes:put', kind, obj),
  del: (kind, id) => ipcRenderer.invoke('notes:del', kind, id),
  setLang: l => ipcRenderer.invoke('lang:set', l),
  exportFile: o => ipcRenderer.invoke('export:file', o),
  exportAll: files => ipcRenderer.invoke('export:all', files)
});
