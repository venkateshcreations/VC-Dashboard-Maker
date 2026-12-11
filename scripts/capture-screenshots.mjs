import { app, BrowserWindow } from 'electron';
import path from 'path';
import fs from 'fs';

const outDir = path.resolve('webpage/screenshots');
fs.mkdirSync(outDir, { recursive: true });

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    show: false,
    backgroundColor: '#020617',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  await win.loadFile(path.resolve('dist/index.html'));
  await new Promise((r) => setTimeout(r, 1400));

  const capture = async (filename) => {
    await new Promise((r) => setTimeout(r, 900));
    const img = await win.webContents.capturePage();
    const target = path.join(outDir, filename);
    fs.writeFileSync(target, img.toPNG());
    console.log('Captured:', filename);
  };

  // 1. Home Hub
  await capture('01-home-hub.png');

  // Helper to click sidebar button by text
  const clickNav = async (label) => {
    await win.webContents.executeJavaScript(`
      (() => {
        const btns = Array.from(document.querySelectorAll('aside nav button'));
        const b = btns.find(el => el.textContent && el.textContent.includes(${JSON.stringify(label)}));
        if (b) b.click();
      })();
    `);
  };

  // 2. Dashboard Designer (Overview)
  await clickNav('Create Dashboard');
  await new Promise((r) => setTimeout(r, 800));
  await capture('02-dashboard-designer.png');

  // 3. Geographic Analytics Page (click Page tab)
  await win.webContents.executeJavaScript(`
    (() => {
      const divs = Array.from(document.querySelectorAll('div'));
      const tab = divs.find(el => el.textContent && el.textContent.trim() === 'Geographic Analytics');
      if (tab) tab.click();
    })();
  `);
  await new Promise((r) => setTimeout(r, 1200));
  await capture('03-offline-geo-map.png');

  // 4. Data Studio
  await clickNav('Data Studio');
  await capture('04-data-studio.png');

  // 5. SQL Studio (run default query too!)
  await clickNav('SQL Studio');
  await new Promise((r) => setTimeout(r, 600));
  await win.webContents.executeJavaScript(`
    (() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const runBtn = btns.find(el => el.textContent && el.textContent.includes('Run Query'));
      if (runBtn) runBtn.click();
    })();
  `);
  await new Promise((r) => setTimeout(r, 900));
  await capture('05-sql-studio.png');

  // 6. Templates & Smart Generator
  await clickNav('Templates');
  await capture('06-templates-smart-gen.png');

  // 7. Export Center
  await clickNav('Export Center');
  await capture('07-export-center.png');

  app.quit();
});
