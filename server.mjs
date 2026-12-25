// Malý statický server jen pro tento počítač. Prohlížeč pustí ke kameře
// jen stránky z https nebo localhostu, proto nestačí otevřít soubor.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const PORT = Number(process.env.PORT) || 4173;
const URL_ = `http://localhost:${PORT}/`;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

const server = http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, URL_).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = path.join(ROOT, p);
    if (!file.startsWith(ROOT + path.sep)) throw new Error('mimo složku');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(body);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Nenalezeno');
  }
});

function openBrowser() {
  const env = process.env;
  const exe = [
    [env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'],
    [env['ProgramFiles(x86)'], 'Google/Chrome/Application/chrome.exe'],
    [env.LOCALAPPDATA, 'Google/Chrome/Application/chrome.exe'],
    [env['ProgramFiles(x86)'], 'Microsoft/Edge/Application/msedge.exe'],
    [env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'],
  ].filter(([d]) => d).map(([d, f]) => path.join(d, f)).find(f => existsSync(f));
  if (!exe) { console.log('Chrome ani Edge jsem nenašel. Otevři ručně: ' + URL_); return; }
  // Vlastní profil: přepínače platí jen pro nově spuštěný prohlížeč. Bez nich
  // by Chrome brzdil časomíru, když režii něco překryje.
  spawn(exe, [
    `--app=${URL_}`,
    `--user-data-dir=${path.join(env.LOCALAPPDATA || ROOT, 'WillowCup', 'browser')}`,
    '--no-first-run', '--no-default-browser-check', '--start-maximized',
    '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
  ], { detached: true, stdio: 'ignore' }).unref();
}

const open = process.argv.includes('--open');
server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`Port ${PORT} už je obsazený, nejspíš ChristmasCup už běží.`);
  if (open) openBrowser();
});
server.listen(PORT, '127.0.0.1', () => {
  console.log(`ChristmasCup běží na ${URL_}\nToto okno nech otevřené. Ukončíš ho klávesami Ctrl+C.`);
  if (open) openBrowser();
});
