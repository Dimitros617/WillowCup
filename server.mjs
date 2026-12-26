// Malý server jen pro tento počítač: stránky, databáze a videa. Prohlížeč pustí
// ke kameře jen stránky z https nebo localhostu, proto nestačí otevřít soubor.
import http from 'node:http';
import { readdir, readFile, stat } from 'node:fs/promises';
import { createReadStream, existsSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import path from 'node:path';

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) {
  console.log(`Node.js ${process.versions.node} je moc starý, databáze potřebuje 22.13 nebo novější.\nNainstaluj aktuální verzi z https://nodejs.org a spusť znovu.`);
  process.exit(1);
}
// Dynamicky, aby starý Node stihl vypsat hlášku výše. Upozornění na
// experimentální SQLite by v okně jen mátlo.
process.removeAllListeners('warning');
const { openStore } = await import('./db.mjs');
const { askClaude } = await import('./ai.mjs');
const { fetchLogo } = await import('./logo.mjs');
const { lookup, checkSongs, parseLink } = await import('./youtube.mjs');
const { createGuests, addresses } = await import('./guests.mjs');
const { createRemote } = await import('./dalka.mjs');
const { createBackup } = await import('./zaloha.mjs');

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, 'public');
const PORT = Number(process.env.PORT) || 4173;
// Port pro mobily hostů. Do sítě se otevře jen s --lan, jinak zůstane na tomto počítači.
const GUEST_PORT = PORT + 7, LAN = process.argv.includes('--lan');
const URL_ = `http://localhost:${PORT}/`;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8', '.mp3': 'audio/mpeg',
};

// Zálohy leží mimo složku appky, aby je nesmazalo smazání appky. Jiný disk nastaví WILLOWCUP_BACKUP.
const DATA = process.env.WILLOWCUP_DATA || path.join(HERE, 'data');
const BACKUP = process.env.WILLOWCUP_BACKUP || (process.env.WILLOWCUP_DATA ? DATA + '-zalohy' : path.join(homedir(), 'ChristmasCup-zalohy'));
let backup = null, store = null, guests = null, remote = null, guestErr = null;
const HOSTS = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);

async function readJson(req) {
  let size = 0; const parts = [];
  for await (const c of req) {
    size += c.length; if (size > 5e6) throw new Error('moc velká data');
    parts.push(c);
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

async function saveLogo(link) {
  const { body, type } = await fetchLogo(link);
  // Stejný obrázek se uloží jen jednou.
  const logo = 'logo-' + createHash('sha256').update(body).digest('hex').slice(0, 24);
  return store.saveMedia(logo, 'logo', 'logo', type, [body]);
}
// Gólová píseň týmu, do playlistu se nepřidává.
async function findSong(link) {
  if (!parseLink(link).video) throw new Error('odkaz vede na playlist, vlož odkaz na jednu písničku');
  const { videos: [song], from } = await lookup(link);
  return { ...song, from: from || 0 };
}

// Vrací data pro odpověď, nebo undefined, když cesta neexistuje.
async function api(req, url) {
  const [, , what, id] = url.pathname.split('/');
  const q = url.searchParams;
  if (id && !/^[\w-]{1,64}$/.test(id)) throw new Error('neplatné id');
  switch (`${req.method} ${what}${id ? '/id' : ''}`) {
    case 'GET all': return store.all();
    case 'PUT state': store.saveState(await readJson(req)); guests.touched(true); remote.check(); return {};
    case 'PUT matches/id': store.saveMatch(id, await readJson(req)); guests.touched(); backup.soon(); return {};
    case 'DELETE matches/id': store.deleteMatch(id); guests.touched(); return {};
    case 'GET guests': return { lan: LAN && !guestErr, err: guestErr, urls: await addresses(GUEST_PORT), ...guests.board() };
    case 'DELETE guests': if (q.has('name')) guests.remove(q.get('name')); else guests.clear(); return {};
    case 'POST verdicts': guests.decide(await readJson(req)); return {};
    case 'DELETE verdicts/id': guests.undecide(id); return {};
    case 'POST customs': guests.addCustom(await readJson(req)); return {};
    case 'PUT customs/id': guests.closeCustom(id, !!(await readJson(req)).closed); return {};
    case 'PUT clips/id': return store.saveClip(id, String(q.get('match')), Number(q.get('at')) || 0, req);
    case 'DELETE clips/id': store.deleteClip(id); return {};
    case 'DELETE clips':
      if (q.get('match')) return { deleted: store.deleteClipsOf(q.get('match')) };
      if (q.has('except')) return { deleted: store.deleteClipsExcept(q.get('except')) };
      return undefined;
    case 'PUT media/id': {
      const type = String(q.get('type'));
      if (!/^(audio|video)\/[\w.+-]+$/.test(type)) throw new Error('soubor není hudba ani video');
      return store.saveMedia(id, q.get('kind') === 'ad' ? 'ad' : 'music', String(q.get('name')), type, req);
    }
    case 'DELETE media/id': store.deleteMedia(id); return {};
    case 'POST logos': return saveLogo((await readJson(req)).url);
    case 'POST youtube': {
      const { url: link, kind, songs } = await readJson(req);
      const k = kind === 'ad' ? 'ad' : 'music', { videos, skipped, from } = songs ? await checkSongs(songs) : await lookup(link), added = [];
      for (const v of videos) added.push(await store.saveMedia(`yt-${k}-${v.video}`, k, v.name, 'text/x-youtube', [Buffer.from(v.video)]));
      return { added, skipped, from };
    }
    case 'POST song': return findSong((await readJson(req)).url);
    case 'POST ai': return { text: await askClaude(await readJson(req)) };
    case 'GET backups': return backup.view();
    case 'POST backups': await backup.now('ručně'); return backup.view();
    case 'POST backups/id': { const out = await backup.restore(id); guests.touched(); remote.check(); return out; }
    case 'DELETE tournament': await backup.now('před smazáním'); store.resetTournament(); guests.touched(); return {};
  }
}

// Videa po částech (Range), aby v nich šlo přeskakovat.
async function sendFile(req, res, id) {
  const type = /^[\w-]{1,64}$/.test(id) && (store.mediaType(id) || (store.hasClip(id) && 'video/webm'));
  if (!type) return notFound(res);
  const { size } = await stat(store.file(id));
  const m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
  const start = m ? Number(m[1]) : 0;
  const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${size}` }); res.end(); return; }
  res.writeHead(m ? 206 : 200, {
    'Content-Type': type, 'Content-Length': end - start + 1, 'Accept-Ranges': 'bytes', 'X-Content-Type-Options': 'nosniff',
    // SVG z internetu může obsahovat skript, takhle se nikdy nespustí.
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    ...(m ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}),
  });
  // Přehrávač spojení běžně ukončí dřív, to není chyba.
  await pipeline(createReadStream(store.file(id), { start, end }), res).catch(() => {});
}

function notFound(res) {
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Nenalezeno');
}

async function handle(req, res) {
  // Cizí web nesmí přes prohlížeč číst ani měnit data turnaje.
  const origin = req.headers.origin;
  if (!HOSTS.has(req.headers.host) || (origin && !HOSTS.has(origin.replace('http://', '')))) {
    res.writeHead(403); res.end(); return;
  }
  const url = new URL(req.url, URL_);
  if (url.pathname === '/api/dalka') return remote.panel(req, res);
  if (url.pathname.startsWith('/api/')) {
    let code = 200, out;
    try {
      out = await api(req, url);
      if (out === undefined) { code = 404; out = { error: 'neznámý požadavek' }; }
    } catch (e) { console.error('Chyba:', e.message); code = 500; out = { error: e.message }; }
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(out));
    return;
  }
  if (url.pathname.startsWith('/files/')) return sendFile(req, res, url.pathname.slice(7));
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const file = path.join(ROOT, p);
  if (!file.startsWith(ROOT + path.sep)) return notFound(res);
  return sendPage(res, file);
}
// Stránka pro mobily se načte jednou při startu. Když se soubory změní za běhu,
// mobil by jinak dostal novou stránku ke starému serveru a zůstal bílý.
async function guestPages() {
  const all = (await readdir(ROOT, { recursive: true, withFileTypes: true })).filter(f => f.isFile()).map(f => path.join(f.parentPath, f.name));
  return new Map(await Promise.all(all.map(async f => [f, await readFile(f)])));
}
async function sendPage(res, file, body) {
  body ??= await readFile(file);
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': 'no-cache' });
  res.end(body);
}

const server = http.createServer({ requestTimeout: 3600000 }, (req, res) => {
  handle(req, res).catch(() => { if (res.headersSent) res.destroy(); else notFound(res); });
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
    '--disable-popup-blocking', // TV okno jde otevřít i z tabletu
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    // Dekodér v grafice Intel se u záběrů z kamery zasekával: replay zamrzl, souhrn záběry přeskakoval.
    '--disable-accelerated-video-decode',
  ], { detached: true, stdio: 'ignore' }).unref();
}

const open = process.argv.includes('--open');
server.on('error', (e) => {
  if (e.code !== 'EADDRINUSE') throw e;
  console.log(`Port ${PORT} už je obsazený, nejspíš ChristmasCup už běží.`);
  if (open) openBrowser();
});
server.listen(PORT, '127.0.0.1', async () => {
  // Až po obsazení portu, aby databázi neotevřely dvě kopie najednou.
  try { store = openStore(DATA); } catch (e) {
    console.log(`Databázi turnaje nejde otevřít: ${e.message}\nPřejmenuj složku ${DATA}, spusť appku znovu a v Nastavení obnov poslední zálohu.`);
    process.exit(1);
  }
  backup = createBackup(store, BACKUP);
  guests = createGuests(store);
  remote = createRemote({ enabled: () => guests.tablet(), saveMedia: store.saveMedia });
  try {
    const pages = await guestPages();
    await guests.listen(GUEST_PORT, LAN ? '0.0.0.0' : '127.0.0.1', { media: sendFile, tablet: remote.tablet, team: (t) => remote.toPanel({ team: t }), logo: saveLogo, song: findSong, page: (res, p) => { const f = path.join(ROOT, p); return pages.has(f) ? sendPage(res, f, pages.get(f)) : notFound(res); }, notFound });
  } catch (e) { guestErr = e.code === 'EADDRINUSE' ? `port ${GUEST_PORT} používá jiný program` : e.message; console.log('Sázky z mobilu neběží: ' + guestErr); }
  console.log(`ChristmasCup běží na ${URL_}\nToto okno nech otevřené. Ukončíš ho klávesami Ctrl+C.`);
  backup.start();
  if (open) openBrowser();
});
