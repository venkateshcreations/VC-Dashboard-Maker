export interface ElectronAPI {
  isElectron: boolean;
  getAppVersion: () => Promise<string>;
  getSystemInfo: () => Promise<{
    platform: string;
    arch: string;
    cpus: number;
    totalMemoryMB: number;
    freeMemoryMB: number;
  }>;
  openSaveDialog: (options: {
    title?: string;
    defaultPath?: string;
    filters?: { name: string; extensions: string[] }[];
  }) => Promise<string | null>;
  openFileDialog: (options: {
    title?: string;
    filters?: { name: string; extensions: string[] }[];
    multiSelections?: boolean;
  }) => Promise<string[]>;
  writeFile: (filePath: string, data: string | Uint8Array) => Promise<boolean>;
  readFile: (filePath: string) => Promise<string>;
  readFileBase64: (filePath: string) => Promise<string>;
  exportPdf: (
    htmlContent: string,
    outputPath: string,
    landscape: boolean,
    pageSize: string
  ) => Promise<boolean>;
  saveAutosave: (projectId: string, content: string) => Promise<boolean>;
  loadAutosaves: () => Promise<{ file: string; content: string }[]>;
  openExternalSafe: (url: string) => Promise<boolean>;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}
