import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  isElectron: true,
  getAppVersion: () => ipcRenderer.invoke('app:version'),
  getSystemInfo: () => ipcRenderer.invoke('app:system-info'),
  openSaveDialog: (options: {
    title?: string;
    defaultPath?: string;
    filters?: { name: string; extensions: string[] }[];
  }) => ipcRenderer.invoke('dialog:save', options),
  openFileDialog: (options: {
    title?: string;
    filters?: { name: string; extensions: string[] }[];
    multiSelections?: boolean;
  }) => ipcRenderer.invoke('dialog:open', options),
  writeFile: (filePath: string, data: string | Uint8Array) =>
    ipcRenderer.invoke('fs:write-file', filePath, data),
  readFile: (filePath: string) => ipcRenderer.invoke('fs:read-file', filePath),
  readFileBase64: (filePath: string) => ipcRenderer.invoke('fs:read-file-base64', filePath),
  exportPdf: (htmlContent: string, outputPath: string, landscape: boolean, pageSize: string) =>
    ipcRenderer.invoke('export:pdf', { htmlContent, outputPath, landscape, pageSize }),
  saveAutosave: (projectId: string, content: string) =>
    ipcRenderer.invoke('project:save-autosave', projectId, content),
  loadAutosaves: () => ipcRenderer.invoke('project:load-autosaves'),
  openExternalSafe: (url: string) => ipcRenderer.invoke('shell:open-external', url),
});
