import { app, BrowserWindow, dialog, ipcMain, Menu, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';

const isDev = !app.isPackaged;
let mainWindow: BrowserWindow | null = null;
let splashWindow: BrowserWindow | null = null;

function getAssetPath(...segments: string[]): string {
  if (isDev) {
    return path.join(process.cwd(), ...segments);
  }
  return path.join(process.resourcesPath, ...segments);
}

function getIconPath(): string {
  const icoPath = isDev
    ? path.join(process.cwd(), 'build', 'icon.ico')
    : path.join(path.dirname(app.getPath('exe')), 'resources', 'app.asar.unpacked', 'build', 'icon.ico');
  if (fs.existsSync(icoPath)) return icoPath;
  const fallback = path.join(__dirname, '..', 'build', 'icon.png');
  return fallback;
}

function createSplashWindow(): BrowserWindow {
  const splash = new BrowserWindow({
    width: 580,
    height: 360,
    frame: false,
    transparent: true,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    icon: getIconPath(),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  const splashPath = isDev
    ? path.join(process.cwd(), 'electron', 'splash.html')
    : path.join(__dirname, 'splash.html');
  splash.loadFile(splashPath);
  return splash;
}

function createMainWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    title: 'VC-Dashboard Maker',
    backgroundColor: '#020617',
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
    },
  });

  Menu.setApplicationMenu(null);

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  const splashStart = Date.now();
  mainWindow.once('ready-to-show', () => {
    const elapsed = Date.now() - splashStart;
    const remaining = Math.max(0, 2600 - elapsed);
    setTimeout(() => {
      if (splashWindow && !splashWindow.isDestroyed()) {
        splashWindow.close();
        splashWindow = null;
      }
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.maximize();
        mainWindow.show();
        mainWindow.focus();
      }
    }, remaining);
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// IPC Handlers (100% Local-First)
ipcMain.handle('app:version', () => app.getVersion());

ipcMain.handle('app:system-info', () => ({
  platform: process.platform,
  arch: process.arch,
  cpus: os.cpus().length,
  totalMemoryMB: Math.round(os.totalmem() / (1024 * 1024)),
  freeMemoryMB: Math.round(os.freemem() / (1024 * 1024)),
}));

ipcMain.handle('dialog:save', async (_e, options) => {
  const res = await dialog.showSaveDialog(mainWindow!, {
    title: options.title || 'Save File',
    defaultPath: options.defaultPath,
    filters: options.filters,
  });
  return res.canceled ? null : res.filePath;
});

ipcMain.handle('dialog:open', async (_e, options) => {
  const res = await dialog.showOpenDialog(mainWindow!, {
    title: options.title || 'Open File',
    filters: options.filters,
    properties: options.multiSelections ? ['openFile', 'multiSelections'] : ['openFile'],
  });
  return res.canceled ? [] : res.filePaths;
});

ipcMain.handle('fs:write-file', async (_e, filePath: string, data: string | Uint8Array) => {
  fs.writeFileSync(filePath, data);
  return true;
});

ipcMain.handle('fs:read-file', async (_e, filePath: string) => {
  return fs.readFileSync(filePath, 'utf-8');
});

ipcMain.handle('fs:read-file-base64', async (_e, filePath: string) => {
  return fs.readFileSync(filePath).toString('base64');
});

ipcMain.handle('export:pdf', async (_e, { htmlContent, outputPath, landscape, pageSize }) => {
  const pdfWin = new BrowserWindow({
    show: false,
    width: 1400,
    height: 900,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  await pdfWin.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(htmlContent)}`);
  await new Promise((r) => setTimeout(r, 900));
  const pdfBuffer = await pdfWin.webContents.printToPDF({
    landscape: Boolean(landscape),
    pageSize: pageSize || 'A4',
    printBackground: true,
  });
  fs.writeFileSync(outputPath, pdfBuffer);
  pdfWin.close();
  return true;
});

ipcMain.handle('project:save-autosave', async (_e, projectId: string, content: string) => {
  const dir = path.join(app.getPath('userData'), 'autosave');
  fs.mkdirSync(dir, { recursive: true });
  const safeId = projectId.replace(/[^a-zA-Z0-9_-]/g, '_');
  fs.writeFileSync(path.join(dir, `${safeId}.vcdash`), content, 'utf-8');
  return true;
});

ipcMain.handle('project:load-autosaves', async () => {
  const dir = path.join(app.getPath('userData'), 'autosave');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.vcdash'))
    .map((f) => ({
      file: f,
      content: fs.readFileSync(path.join(dir, f), 'utf-8'),
    }));
});

ipcMain.handle('shell:open-external', async (_e, url: string) => {
  if (url.startsWith('https://venkateshcreations.github.io/')) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});

app.whenReady().then(() => {
  splashWindow = createSplashWindow();
  createMainWindow();
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
