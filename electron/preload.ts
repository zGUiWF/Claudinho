import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  getUsage: () => ipcRenderer.invoke('usage:get'),
  onRefresh: (cb: () => void) => {
    const handler = () => cb()
    ipcRenderer.on('refresh', handler)
    return () => ipcRenderer.removeListener('refresh', handler)
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    onChange: (cb: (settings: any) => void) => {
      const handler = (_: unknown, settings: any) => cb(settings)
      ipcRenderer.on('settings:changed', handler)
      return () => ipcRenderer.removeListener('settings:changed', handler)
    },
  },
})
