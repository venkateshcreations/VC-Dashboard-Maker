import http from 'http';
import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';

const distDir = path.resolve('dist');
const outDir = path.resolve('webpage/screenshots');
fs.mkdirSync(outDir, { recursive: true });

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  let filePath = path.join(distDir, urlPath === '/' ? 'index.html' : urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }
  const ext = path.extname(filePath);
  res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}/`;

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.resolve('.tmp-chrome-profile');
fs.mkdirSync(userDataDir, { recursive: true });

const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--remote-debugging-port=9229',
    `--user-data-dir=${userDataDir}`,
    '--window-size=1440,900',
    baseUrl,
  ],
  { stdio: 'ignore' }
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let wsUrl = null;
for (let i = 0; i < 30; i++) {
  try {
    const res = await fetch('http://127.0.0.1:9229/json');
    const targets = await res.json();
    const page = targets.find((t) => t.type === 'page');
    if (page?.webSocketDebuggerUrl) {
      wsUrl = page.webSocketDebuggerUrl;
      break;
    }
  } catch {
    // wait
  }
  await sleep(300);
}

if (!wsUrl) {
  console.error('Failed to connect to Chrome CDP');
  chrome.kill();
  server.close();
  process.exit(1);
}

const ws = new WebSocket(wsUrl);
await new Promise((resolve) => ws.addEventListener('open', resolve));

let msgId = 1;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const data = JSON.parse(ev.data);
  if (data.id && pending.has(data.id)) {
    pending.get(data.id)(data);
    pending.delete(data.id);
  }
});

const cdp = (method, params = {}) =>
  new Promise((resolve) => {
    const id = msgId++;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });

await cdp('Emulation.setDeviceMetricsOverride', {
  width: 1440,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});

await sleep(1600);

const capture = async (name) => {
  await sleep(900);
  const res = await cdp('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(outDir, name), Buffer.from(res.result.data, 'base64'));
  console.log('Captured:', name);
};

const evalJs = (expr) => cdp('Runtime.evaluate', { expression: expr });

await capture('01-home-hub.png');

const clickNav = async (label) => {
  await evalJs(`(() => {
    const btns = Array.from(document.querySelectorAll('aside nav button'));
    const b = btns.find(el => el.textContent && el.textContent.includes(${JSON.stringify(label)}));
    if (b) b.click();
  })()`);
};

await clickNav('Create Dashboard');
await sleep(800);
await capture('02-dashboard-designer.png');

// Capture 00-hero-showcase.png in Focus Canvas + Fit Zoom for a stunning, spacious hero shot
await evalJs(`(() => {
  const focusBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Focus Canvas'));
  if (focusBtn) focusBtn.click();
})()`);
await sleep(500);
await evalJs(`(() => {
  const fitBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.trim() === 'Fit');
  if (fitBtn) fitBtn.click();
})()`);
await sleep(700);
await capture('00-hero-showcase.png');
// Exit Focus Canvas
await evalJs(`(() => {
  const exitBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Exit Focus'));
  if (exitBtn) exitBtn.click();
})()`);
await sleep(500);

// Capture 08-floating-panels.png with both Widget Library & Control Panel undocked/floating
await evalJs(`(() => {
  const btns = Array.from(document.querySelectorAll('button[title="Undock & Float Panel"]'));
  btns.forEach(b => b.click());
})()`);
await sleep(700);
await capture('08-floating-panels.png');
// Dock them back before continuing
await evalJs(`(() => {
  const btns = Array.from(document.querySelectorAll('button[title="Dock panel back to sidebar"]'));
  btns.forEach(b => b.click());
})()`);
await sleep(500);

await evalJs(`(() => {
  const divs = Array.from(document.querySelectorAll('div'));
  const tab = divs.find(el => el.textContent && el.textContent.trim() === 'Geographic Analytics');
  if (tab) tab.click();
})()`);
await sleep(1100);
await capture('03-offline-geo-map.png');

await clickNav('Data Studio');
await capture('04-data-studio.png');

await clickNav('SQL Studio');
await sleep(500);
await evalJs(`(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const runBtn = btns.find(el => el.textContent && el.textContent.includes('Run Query'));
  if (runBtn) runBtn.click();
})()`);
await sleep(800);
await capture('05-sql-studio.png');

await clickNav('Templates');
await capture('06-templates-smart-gen.png');

await clickNav('Export Center');
await capture('07-export-center.png');

ws.close();
chrome.kill();
server.close();
try {
  fs.rmSync(userDataDir, { recursive: true, force: true });
} catch {
  // ignore locked chrome profile files on Windows
}
console.log('All screenshots captured successfully!');
