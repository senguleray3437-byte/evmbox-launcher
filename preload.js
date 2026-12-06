const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  init: () => ipcRenderer.invoke('init'),
  save: s => ipcRenderer.invoke('save', s),
  status: () => ipcRenderer.invoke('status'),
  launch: s => ipcRenderer.invoke('launch', s),
  openFolder: () => ipcRenderer.invoke('open-folder'),
  on: (channel, cb) => {
    if (['log', 'progress', 'state'].includes(channel)) ipcRenderer.on(channel, (_e, d) => cb(d));
  }
});
