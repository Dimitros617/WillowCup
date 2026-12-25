// Sázky hostů z mobilu. Běží na vlastním portu a umí jen to, co je v tomto
// souboru: režie, záběry ani nastavení se přes něj nedají otevřít.
import http from 'node:http';
import dgram from 'node:dgram';
import { networkInterfaces } from 'node:os';
import { randomUUID } from 'node:crypto';
import * as rules from './bets.mjs';

const PAGES = { '/': '/sazky.html', '/sazky.css': '/sazky.css', '/style.css': '/style.css', '/js/sazky.js': '/js/sazky.js', '/js/lib.js': '/js/lib.js' };
const ASSETS = /^\/(fonts\/[\w-]+\.woff2|vendor\/[\w.-]+\.js)$/;
const MAX_PLAYERS = 100;
const oops = (text) => Object.assign(new Error(text), { user: true });

// Adresa, přes kterou počítač chodí do sítě. Nic se neodesílá, jen se zjistí cesta.
const mainIp = () => new Promise(done => {
  const s = dgram.createSocket('udp4'), end = (ip) => { try { s.close(); } catch (e) {} done(ip); };
  s.on('error', () => end(null));
  s.connect(9, '192.0.2.1', () => end(s.address().address));
});
export async function addresses(port) {
  const main = await mainIp();
  const all = Object.values(networkInterfaces()).flat().filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.')).map(a => a.address);
  return all.sort((a, b) => (b === main) - (a === main)).map(a => `http://${a}:${port}/`);
}

export function createGuests(store) {
  let snap = null, liveAt = 0;
  // Zápasy, sázky a účty pohromadě. Počítá se znovu jen po změně.
  function data() {
    if (snap) return snap;
    const all = store.all(), s = all.state || {}, live = s.live?.match || null, teams = new Map((s.teams || []).map(t => [t.id, t]));
    const matches = new Map(all.matches.map(m => [m.id, { ...m, saved: true }]));
    if (live && !matches.has(live.id)) matches.set(live.id, live);
    const bets = store.bets();
    return snap = {
      m: live && !matches.get(live.id).saved ? live : null, so: s.live?.so, on: s.prefs?.bets !== false, teams, bets,
      history: all.matches, rows: rules.accounts(store.players(), bets, (id) => matches.get(id)),
    };
  }
  const team = (d, id) => { const t = d.teams.get(id) || {}; return { name: t.name || '?', color: t.color || '#94A3B8', logo: t.logo || null }; };
  // Režie posílá čas jednou za 3 sekundy, mezi tím se dopočítá. Když se odmlčí, sázky stojí.
  const silent = (m) => m.running && Date.now() - liveAt > 10000;
  const clock = (m) => m.running && !silent(m) ? Math.max(0, m.clock - (Date.now() - liveAt) / 1000) : m.clock;
  function open(d) {
    if (!d.m || !d.on || silent(d.m) || d.so) return [];
    return rules.markets(d.m, d.history, d.bets.filter(b => b.match === d.m.id), clock(d.m))
      .map(k => ({ ...k, picks: k.picks.map(p => p.label ? p : { ...p, ...(t => ({ label: t.name, color: t.color }))(team(d, p.id === 'h' ? d.m.homeId : d.m.awayId)) }) }));
  }
  const table = (d) => d.rows.map(({ name, won, lost, loans, net, balance, open, count }) => ({ name, won, lost, loans, net, balance, open, count }));
  const mine = (d, id) => { const r = d.rows.find(x => x.id === id); if (!r) throw Object.assign(oops('Zadej znovu svoji přezdívku.'), { code: 401 }); return r; };

  function view(id) {
    const d = data(), m = d.m, me = id ? mine(d, id) : null;
    return {
      match: m && { home: team(d, m.homeId), away: team(d, m.awayId), sh: m.sh, sa: m.sa, clock: Math.ceil(clock(m)), period: m.period, periods: m.periods, tag: m.tag, running: !!m.running && !silent(m), over: !!m.over, pause: !!m.breakAfter, so: !!d.so },
      on: d.on, markets: open(d), table: table(d), min: rules.MIN, delay: rules.DELAY,
      me: me && { name: me.name, balance: me.balance, loans: me.loans, won: me.won, lost: me.lost, net: me.net, open: me.open, broke: me.balance < rules.MIN, bets: me.bets.slice(-30).reverse() },
    };
  }
  function join({ name }) {
    name = String(name ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim();
    if (name.length < 2 || name.length > 16) throw oops('Přezdívka musí mít 2 až 16 znaků.');
    const rows = data().rows;
    if (rows.some(r => r.name.toLocaleLowerCase('cs') === name.toLocaleLowerCase('cs'))) throw oops('Tuhle přezdívku už někdo má, zkus jinou.');
    if (rows.length >= MAX_PLAYERS) throw oops('Sázkařů už je plno.');
    const id = randomUUID();
    store.addPlayer({ id, name, at: Date.now() }); snap = null;
    return { token: id, ...view(id) };
  }
  function bet(id, { market, pick, stake, odds }) {
    const d = data(), me = mine(d, id), k = open(d).find(x => x.id === market), p = k && k.picks.find(x => x.id === pick);
    if (!p) throw oops('Tahle sázka už je zavřená.');
    if (!Number.isInteger(stake) || stake < rules.MIN) throw oops(`Nejmenší sázka je ${rules.MIN} VrbCoinů.`);
    if (stake > me.balance) throw oops('Tolik VrbCoinů nemáš.');
    if (!(p.odds >= Number(odds) * 0.95)) throw oops(`Kurz se mezitím změnil na 1 : ${String(p.odds).replace('.', ',')}. Potvrď sázku znovu.`);
    store.addBet({ id: randomUUID(), player: id, match: d.m.id, market, pick, stake, odds: p.odds, at: Date.now(), seen: rules.lastSeen(d.m), label: `${k.title}: ${p.label}` });
    snap = null;
    return view(id);
  }
  function loan(id) {
    if (mine(data(), id).balance >= rules.MIN) throw oops('Půjčka je jen pro ty, komu došly VrbCoiny.');
    store.addLoan(id); snap = null;
    return view(id);
  }

  async function body(req) {
    let text = '';
    for await (const c of req) { text += c; if (text.length > 2000) throw oops('Moc dlouhý požadavek.'); }
    const o = JSON.parse(text || '{}');
    return o && typeof o === 'object' ? o : {};
  }
  async function handle(req, res, port, files) {
    const host = req.headers.host || '', origin = req.headers.origin;
    if (!new RegExp(`^(localhost|[\\d.]+):${port}$`).test(host) || (origin && origin !== 'http://' + host)) { res.writeHead(403); res.end(); return; }
    const path = new URL(req.url, 'http://x').pathname;
    if (path.startsWith('/api/')) {
      let code = 200, out;
      try {
        const id = req.headers.authorization?.replace(/^Bearer /, '') || null;
        const act = { 'GET /api/view': () => view(id), 'POST /api/join': async () => join(await body(req)), 'POST /api/bet': async () => bet(id, await body(req)), 'POST /api/loan': () => loan(id) }[`${req.method} ${path}`];
        if (act) out = await act(); else { code = 404; out = { error: 'neznámý požadavek' }; }
      } catch (e) {
        code = e.code === 401 ? 401 : e.user ? 400 : 500; out = { error: e.user ? e.message : 'Něco se pokazilo, zkus to znovu.' };
        if (!e.user) console.error('Chyba sázek:', e.message);
      }
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(out)); return;
    }
    if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
    if (/^\/files\/logo-[0-9a-f]+$/.test(path)) return files.media(req, res, path.slice(7));
    const page = Object.hasOwn(PAGES, path) ? PAGES[path] : ASSETS.test(path) ? path : null;
    return page ? files.page(res, page) : files.notFound(res);
  }

  return {
    touched(state) { snap = null; if (state) liveAt = Date.now(); },
    // Co potřebuje režie a TV.
    board() { const d = data(); return { markets: open(d), table: table(d) }; },
    clear() { store.clearGuests(); snap = null; },
    listen(port, host, files) {
      const s = http.createServer((req, res) => { handle(req, res, port, files).catch(() => { if (res.headersSent) res.destroy(); else files.notFound(res); }); });
      return new Promise((ok, no) => { s.once('error', no); s.listen(port, host, () => ok(s)); });
    },
  };
}
