import { contextBridge, ipcRenderer } from "electron";
contextBridge.exposeInMainWorld("vectraSIWC", {
  getState: () => ipcRenderer.invoke("siwc:state"),
  signIn: () => ipcRenderer.invoke("siwc:signin"),
  disconnect: () => ipcRenderer.invoke("siwc:disconnect"),
  selectProfile: (id: string) => ipcRenderer.invoke("siwc:select-profile", id),
  listModels: () => ipcRenderer.invoke("siwc:models"),
  respond: (payload: {prompt:string;model:string}) => ipcRenderer.invoke("siwc:respond", payload),
  openUsage: () => ipcRenderer.invoke("siwc:usage"),
  onState: (callback: (state: unknown) => void) => {
    const listener = (_event: Electron.IpcRendererEvent, value: unknown) => callback(value);
    ipcRenderer.on("siwc:state", listener);
    return () => ipcRenderer.removeListener("siwc:state", listener);
  }
});
