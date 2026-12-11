import esbuild from 'esbuild';
import fs from 'fs';
import path from 'path';

const outDir = path.resolve('dist-electron');
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: ['electron/main.ts', 'electron/preload.ts'],
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  outdir: outDir,
  outExtension: { '.js': '.cjs' },
  external: ['electron'],
});

fs.copyFileSync(path.resolve('electron/splash.html'), path.join(outDir, 'splash.html'));

// Copy sql.js wasm & local world-atlas topojson into public/ for 100% offline bundling
const publicDir = path.resolve('public');
fs.mkdirSync(publicDir, { recursive: true });
const sqlWasmSrc = path.resolve('node_modules/sql.js/dist/sql-wasm.wasm');
if (fs.existsSync(sqlWasmSrc)) {
  fs.copyFileSync(sqlWasmSrc, path.join(publicDir, 'sql-wasm.wasm'));
}

const mapsDir = path.join(publicDir, 'maps');
fs.mkdirSync(mapsDir, { recursive: true });
const worldAtlasSrc = path.resolve('node_modules/world-atlas/countries-110m.json');
if (fs.existsSync(worldAtlasSrc)) {
  fs.copyFileSync(worldAtlasSrc, path.join(mapsDir, 'countries-110m.json'));
}

console.log('Electron main, preload, splash, and offline assets built successfully.');
