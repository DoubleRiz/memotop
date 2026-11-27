const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('memo', {
  load: () => ipcRenderer.invoke('load'),
  save: (data) => ipcRenderer.send('save', data),
  notify: (title, body) => ipcRenderer.send('notify', { title, body }),
  hide: () => ipcRenderer.send('hide'),
  onShown: (cb) => ipcRenderer.on('shown', cb),
});
