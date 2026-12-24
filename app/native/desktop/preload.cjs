const { contextBridge, ipcRenderer } = require('electron');

const STATUS_CHANNEL = 'phyzix:update-status';

contextBridge.exposeInMainWorld('phyzixDesktop', {
  updateStatus: () => ipcRenderer.invoke('phyzix:update-status'),
  installUpdate: () => ipcRenderer.invoke('phyzix:update-install'),
  onUpdateStatus: (callback) => {
    const listener = (_event, status) => callback(status);
    ipcRenderer.on(STATUS_CHANNEL, listener);
    return () => ipcRenderer.removeListener(STATUS_CHANNEL, listener);
  },
});
