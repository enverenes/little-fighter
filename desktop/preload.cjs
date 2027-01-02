// The only door between the game's page and the computer.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('kessaiDesktop', {
  quit: () => ipcRenderer.send('quit'),
  full: () => ipcRenderer.send('full'),
  read: () => ipcRenderer.sendSync('read'),
  write: save => ipcRenderer.send('write', String(save)),
});
