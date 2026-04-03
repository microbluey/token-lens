const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  hideApp: () => ipcRenderer.send('hide-app'),
  openExternal: (url) => ipcRenderer.send('open-external', url),
  resizeWindow: (width, height) => ipcRenderer.send('resize-window', width, height)
})
