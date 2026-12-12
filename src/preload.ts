import { contextBridge, ipcRenderer } from 'electron'

/** The only bridge between the shell's local pages and the main process. */
contextBridge.exposeInMainWorld('shell', {
  getSettings: () => ipcRenderer.invoke('wizard:get'),
  chooseDir: () => ipcRenderer.invoke('wizard:choose-dir'),
  finishWizard: (values: unknown) => ipcRenderer.invoke('wizard:finish', values),
  retry: () => ipcRenderer.invoke('error:retry'),
  openLog: () => ipcRenderer.invoke('error:open-log'),
  quit: () => ipcRenderer.invoke('error:quit'),
})
