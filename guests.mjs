// Sázky hostů z mobilu. Běží na vlastním portu a umí jen to, co je v tomto
// souboru: režie, záběry ani nastavení se přes něj nedají otevřít.
import http from 'node:http';
import dgram from 'node:dgram';
import { networkInterfaces } from 'node:os';
import { randomUUID, createHash } from 'node:crypto';
import * as rules from './bets.mjs';
import { pickOf } from './public/js/fun.js';
import { tables, bracket, schedule } from './public/js/rules.js';
import { CATALOG, MAX } from './public/js/teams.js';
import { songGroups } from './public/js/hity.js';
import { TRACKS } from './public/js/music.js';
import { imageType } from './logo.mjs';

const PAGES = { '/': '/sazky.html', '/sazky.css': '/sazky.css', '/style.css': '/style.css', '/js/sazky.js': '/js/sazky.js', '/js/lib.js': '/js/lib.js', '/js/ikony.js': '/js/ikony.js', '/js/hokejista.js': '/js/hokejista.js', '/js/turnaj.js': '/js/turnaj.js', '/js/tym.js': '/js/tym.js' };
// Režie na tabletu. Ovládat jde, jen když je to v nastavení zapnuté, viz dalka.mjs.
for (const f of ['administrace', 'panel', 'upravy', 'stage', 'teams', 'fun', 'scenes', 'qr', 'youtube']) PAGES[`/js/${f}.js`] = `/js/${f}.js`;
PAGES['/administrace'] = '/administrace.html';
const ASSETS = /^\/(fonts\/[\w-]+\.woff2|js\/reklamy\/\w+\.js|vendor\/[\w.-]+\.js)$/;
const MAX_PLAYERS = 100, MAX_PER_DEVICE = 5;
const MAX_PHOTO = 8e6, PHOTO_TIME = 60000, MAX_WRONG = 10, WRONG_FOR = 300000;
const LONG_UPLOAD = 3600000; // velké video z tabletu jde přes Wi-Fi i desítky minut
const clean = (x) => String(x ?? '').normalize('NFC').replace(/[\p{C}\s]+/gu, ' ').trim();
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
  const devices = new Map(); // adresa → sázkaři, které založila
  const wrong = new Map(); // adresa → špatné kódy týmu
  // Zápasy, sázky a účty pohromadě. Počítá se znovu jen po změně.
  function data() {
    if (snap) return snap;
    const all = store.all(), s = all.state || {}, live = s.live?.match || null, teams = new Map((s.teams || []).map(t => [t.id, t]));
    const matches = new Map(all.matches.map(m => [m.id, { ...m, saved: true }]));
    if (live && !matches.has(live.id)) matches.set(live.id, live);
    const bets = store.bets(), verdicts = store.verdicts(), decided = new Set(verdicts.map(v => v.market));
    const m = live && !matches.get(live.id).saved ? live : null;
    // Zápas vybraný ručně v režii má přednost před rozpisem.
    const plan = schedule([...teams.values()], all.matches, m, s.prefs?.manual), su = s.setup;
    return snap = {
      m, plan, next: m ? null : su?.own && teams.has(su.homeId) && teams.has(su.awayId) ? su : plan.next, so: s.live?.so, on: s.prefs?.bets !== false, tablet: s.prefs?.tablet === true, manual: s.prefs?.manual || {}, teams, bets, verdicts, customs: store.customs().filter(c => !decided.has(rules.CUSTOM + c.id)), matches,
      history: all.matches, rows: rules.accounts(store.players(), bets, (id) => matches.get(id), verdicts),
    };
  }
  const team = (d, id) => { const t = d.teams.get(id) || {}; return { name: t.name || '?', color: t.color || '#94A3B8', logo: t.logo || null }; };
  // Režie posílá čas jednou za 3 sekundy, mezi tím se dopočítá. Když se odmlčí, sázky stojí.
  const silent = (m) => m.running && Date.now() - liveAt > 10000;
  const clock = (m) => m.running && !silent(m) ? Math.max(0, m.clock - (Date.now() - liveAt) / 1000) : m.clock;
  // Vlastní vklady host v kurzu nevidí, jinak by si jimi zvedl kurz druhé strany.
  function open(d, id) {
    if (!d.on) return [];
    const bets = id ? d.bets.filter(b => b.player !== id) : d.bets;
    const own = d.customs.filter(c => !c.closed).map(c => rules.customMarket(c, bets));
    if (!d.m || silent(d.m) || d.so) return own;
    const all = rules.markets(d.m, d.history, bets.filter(b => b.match === d.m.id), clock(d.m), d.verdicts)
      .map(k => ({ ...k, picks: k.picks.map(p => p.label ? p : { ...p, ...(t => ({ label: t.name, color: t.color }))(team(d, p.id === 'h' ? d.m.homeId : d.m.awayId)) }) }));
    return [...own, ...all];
  }
  // Co může režie rozhodnout: vlastní sázky a zábavné sázky z tohoto a posledního zápasu, na které někdo čeká.
  function pending(d) {
    const waiting = d.rows.flatMap(r => r.bets).filter(b => b.state === 'open' || b.undecided), out = [];
    const add = (match, market, k, picks, rest) => {
      const bs = waiting.filter(b => b.match === match && b.market === market);
      out.push({ match, market, icon: k.icon, title: k.title, picks, count: bs.length, stake: bs.reduce((s, b) => s + b.stake, 0), ...rest });
    };
    for (const c of d.customs) add('', rules.CUSTOM + c.id, { icon: 'hvezda', title: c.title }, c.picks, { custom: c.id, closed: c.closed });
    for (const m of new Set([d.m, d.history.findLast(h => !h.manual)].filter(Boolean))) for (const k of rules.FUNNY) {
      if (!waiting.some(b => b.match === m.id && b.market === k.id)) continue;
      add(m.id, k.id, k, k.picks.map(p => { if (p.label) return p; const t = team(d, p.id === 'h' ? m.homeId : m.awayId); return { id: p.id, label: t.name, color: t.color }; }), { past: m !== d.m });
    }
    return out;
  }
  function decided(d) {
    const bets = d.rows.flatMap(r => r.bets.map(b => ({ ...b, name: r.name })));
    return d.verdicts.slice(-8).reverse().map(v => ({ id: v.id, label: v.label, void: !v.pick, count: bets.filter(b => b.by === v.id).length, winners: bets.filter(b => b.by === v.id && b.state === 'won').map(b => ({ name: b.name, won: b.win - b.stake })) }));
  }
  const table = (d) => d.rows.map(({ name, won, lost, loans, net, balance, open, count }) => ({ name, won, lost, loans, net, balance, open, count }));
  const mine = (d, id) => { const r = d.rows.find(x => x.id === id); if (!r) throw Object.assign(oops('Zadej znovu svoji přezdívku.'), { code: 401 });
    // Dokud jde sázku zrušit, vklad se může vrátit. Další VrbCoiny by pak byly zadarmo.
    return r.broke && r.bets.some(b => b.state === 'open' && undoSeconds(d, b.id)) ? { ...r, broke: false, waits: true } : r;
  };

  // Sekundy, po které jde sázku ještě zrušit. Uzavřená vlastní sázka už platí.
  function undoSeconds(d, id) {
    const b = d.bets.find(x => x.id === id);
    if (!b || d.customs.some(c => c.closed && rules.CUSTOM + c.id === b.market)) return 0;
    const m = d.matches.get(b.match);
    return Math.ceil(rules.undoLeft(b, m, d.verdicts, Date.now(), m && clock(m)) / 1000);
  }
  function view(id) {
    const d = data(), m = d.m, me = id ? mine(d, id) : null;
    return {
      match: m && { id: m.id, home: team(d, m.homeId), away: team(d, m.awayId), sh: m.sh, sa: m.sa, clock: Math.ceil(clock(m)), tag: m.tag, running: !!m.running && !silent(m), over: !!m.over, so: !!d.so && !d.so.done },
      next: d.next && { home: team(d, d.next.homeId), away: team(d, d.next.awayId), tag: d.next.tag },
      on: d.on, markets: open(d, id), table: table(d), min: rules.MIN, delay: rules.DELAY,
      me: me && { name: me.name, balance: me.balance, loans: me.loans, won: me.won, lost: me.lost, net: me.net, open: me.open, broke: me.broke, waits: me.waits, bets: me.bets.slice(-30).reverse().map(({ match, market, by, ...b }) => ({ ...b, undo: b.state === 'open' ? undoSeconds(d, b.id) : 0 })) },
    };
  }
  // Průběh a výsledky turnaje. Bez id zápasu platí ten, co se hraje, jinak poslední odehraný.
  function cup(id) {
    const d = data(), history = d.history;
    const side = (m, s) => d.teams.has(m[s + 'Id']) ? team(d, m[s + 'Id']) : { name: m[s + 'Name'] || '?', color: m[s + 'Color'] || '#94A3B8', logo: null };
    const brief = (m) => ({ id: m.id, tag: m.tag || 'Zápas', home: side(m, 'home'), away: side(m, 'away'), sh: m.sh, sa: m.sa, so: !!m.so, date: m.date || m.startedAt || 0, live: m === d.m });
    const m = id ? d.matches.get(id) : d.m || history.findLast(h => !h.manual) || history.at(-1);
    return {
      byHand: !!(d.manual.order || Object.keys(d.manual.fix || {}).length),
      tables: tables([...d.teams.values()], history, d.manual).map(t => ({ name: t.name, rows: t.rows.map(({ id, logo, ...r }) => r) })),
      program: d.plan.program.map(({ match, homeId, awayId, tag, n, live, group, homeHint, awayHint }) => ({ n, tag, group, id: match?.id, sh: match?.sh, sa: match?.sa, live: !!live, homeHint, awayHint, home: match ? side(match, 'home') : homeId && team(d, homeId), away: match ? side(match, 'away') : awayId && team(d, awayId), next: !match && !!d.next && d.next.tag === tag && d.next.homeId === homeId && d.next.awayId === awayId })),
      bracket: bracket(history, d.m, d.plan.slots).map(({ match, homeId, awayId, ...g }) => ({ ...g, id: match?.id, sh: match?.sh, sa: match?.sa, home: match ? side(match, 'home') : homeId && team(d, homeId), away: match ? side(match, 'away') : awayId && team(d, awayId) })),
      matches: [...history].reverse().map(brief),
      detail: m ? { ...brief(m), events: (m.events || []).map(e => ({ id: e.id, type: e.type, label: String(e.label || ''), clock: e.clock, period: e.period, side: e.side || null, sh: e.sh, sa: e.sa })) } : null,
    };
  }
  function join({ name }, from) {
    name = clean(name);
    if (name.length < 2 || name.length > 16) throw oops('Přezdívka musí mít 2 až 16 znaků.');
    const rows = data().rows;
    if (rows.some(r => r.name.toLocaleLowerCase('cs') === name.toLocaleLowerCase('cs'))) throw oops('Tuhle přezdívku už někdo má, zkus jinou.');
    if (rows.length >= MAX_PLAYERS) throw oops('Sázkařů už je plno.');
    // Jeden mobil nesmí obsadit všechna místa. Na počítači s režií limit neplatí.
    const mine = (devices.get(from) || []).filter(id => rows.some(r => r.id === id));
    if (mine.length >= MAX_PER_DEVICE && !/^(::1|(::ffff:)?127\..*)$/.test(from)) throw oops('Z tohohle zařízení už je sázkařů dost.');
    const id = randomUUID();
    devices.set(from, [...mine, id]);
    store.addPlayer({ id, name, at: Date.now() }); snap = null;
    return { token: id, ...view(id) };
  }
  function bet(id, { market, pick, stake, odds }) {
    const d = data(), me = mine(d, id), k = open(d, id).find(x => x.id === market), p = k && pickOf(k, String(pick));
    if (!p) throw oops('Tahle sázka už je zavřená.');
    if (!Number.isInteger(stake) || stake < rules.MIN) throw oops(`Nejmenší sázka je ${rules.MIN} VrbCoinů.`);
    if (stake > me.balance) throw oops('Tolik VrbCoinů nemáš.');
    if (!(p.odds >= Number(odds) * 0.95)) throw oops(`Kurz se mezitím změnil na 1 : ${String(p.odds).replace('.', ',')}. Potvrď sázku znovu.`);
    store.addBet({ id: randomUUID(), player: id, match: market.startsWith(rules.CUSTOM) ? '' : d.m.id, market, pick: p.id, stake, odds: p.odds, at: Date.now(), seen: d.m ? rules.lastSeen(d.m) : 0, label: `${k.title}: ${p.label}`, clock: d.m ? clock(d.m) : null });
    snap = null;
    return view(id);
  }
  function cancel(id, { bet }) {
    const d = data(), b = mine(d, id).bets.find(x => x.id === bet);
    if (!b || !undoSeconds(d, b.id)) throw oops('Tahle sázka už zrušit nejde.');
    store.deleteBet(b.id); snap = null;
    return view(id);
  }
  function loan(id) {
    const me = mine(data(), id);
    if (me.waits) throw oops('Všechno máš vsazené. Další VrbCoiny dostaneš, až se sázky rozhodnou nebo už nepůjdou zrušit.');
    if (!me.broke) throw oops('Další VrbCoiny dostaneš, až ti dojdou.');
    store.addLoan(id); snap = null;
    return view(id);
  }

  // ---------- tým na mobilu ----------
  // Kód má jen čtyři číslice, zkoušet je popořadě proto nejde.
  function teamBy(code, from) {
    const w = wrong.get(from), now = Date.now(), fresh = w && now < w.until;
    if (fresh && w.n >= MAX_WRONG) throw oops('Moc špatných pokusů. Zkus to za pět minut.');
    const t = /^\d{4}$/.test(code) && [...data().teams.values()].find(t => t.code === code);
    if (t) return t;
    wrong.set(from, { n: fresh ? w.n + 1 : 1, until: now + WRONG_FOR });
    throw Object.assign(oops('Tenhle kód žádný tým nemá.'), { code: 403 });
  }
  const myTeam = (t) => ({ id: t.id, name: t.name, color: t.color, logo: t.logo || null, photo: t.photo || null, players: t.players || '', info: t.info || '', song: t.song ? { key: t.song.video || t.song.track, name: t.song.name } : null });
  function songs() {
    const all = store.all(), tracks = all.media.filter(m => m.kind === 'music').map(m => m.type === 'text/x-youtube' ? { id: m.id, name: m.name, yt: m.id.slice(-11) } : { id: m.id, name: m.name });
    return songGroups(tracks, all.state?.prefs?.cuts || {}, TRACKS);
  }
  // Týmy patří režii, sem se úprava jen předá. Hotovo je, až se vrátí uložená.
  // Kód mohla režie zrušit, zatímco se nahrávala fotka nebo hledala píseň.
  function still(t) { if (data().teams.get(t.id)?.code !== t.code) throw Object.assign(oops('Kód týmu už neplatí.'), { code: 403 }); }
  async function change(team, patch, files) {
    still(team);
    const { id } = team;
    if (!files.team({ id, patch })) throw oops('Na počítači není otevřená režie, zkus to za chvíli.');
    const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    for (let i = 0; i < 50; i++) {
      await new Promise(r => setTimeout(r, 80));
      const t = data().teams.get(id);
      if (t && Object.entries(patch).every(([k, v]) => same(t[k], v))) return myTeam(t);
    }
    throw oops('Režie změnu nepotvrdila, zkus to znovu.');
  }
  async function editTeam(t, b, files) {
    const patch = {};
    if ('name' in b) {
      patch.name = clean(b.name).slice(0, MAX.name);
      if (patch.name.length < 2) throw oops('Jméno týmu musí mít aspoň 2 znaky.');
      if ([...data().teams.values()].some(x => x.id !== t.id && x.name.toLocaleLowerCase('cs') === patch.name.toLocaleLowerCase('cs'))) throw oops('Takhle už se jmenuje jiný tým.');
    }
    if ('color' in b) { if (!/^#[0-9a-f]{6}$/i.test(b.color)) throw oops('Tuhle barvu neznám.'); patch.color = b.color; }
    for (const k of ['players', 'info']) if (k in b) patch[k] = clean(b[k]).slice(0, MAX[k]);
    if (b.photo === null) patch.photo = null;
    if (b.logo === null) patch.logo = null;
    else if ('logo' in b) {
      if (!CATALOG.some(g => g.teams.some(x => x.logo === b.logo))) throw oops('Tohle logo v katalogu není.');
      try { patch.logo = (await files.logo(b.logo)).id; } catch (e) { throw oops('Logo se nepodařilo stáhnout: ' + e.message + '.'); }
    }
    if (b.song === null) patch.song = null;
    else if ('song' in b) {
      patch.song = songs().flatMap(g => g.songs).find(s => (s.video || s.track) === b.song);
      if (!patch.song) throw oops('Tahle písnička už v seznamu není.');
    } else if (b.songUrl) {
      try { const { video, name, from } = await files.song(String(b.songUrl)); patch.song = { video, name, ...(from ? { cut: { from } } : {}) }; }
      catch (e) { throw oops('Píseň se nepodařilo nastavit: ' + e.message + '.'); }
    }
    if (!Object.keys(patch).length) throw oops('Není co uložit.');
    try { return await change(t, patch, files); }
    finally { if ('photo' in patch) tidy(t.photo); if ('logo' in patch) { tidy(patch.logo); tidy(t.logo); } }
  }
  // Obrázek, který už nikdo nemá, na disku zbytečně nezůstane. Logo smazaného týmu drží ještě jeho zápasy.
  function tidy(id) {
    const d = data(), used = (m) => m && (m.homeLogo === id || m.awayLogo === id);
    if (id && ![...d.teams.values()].some(t => t.photo === id || t.logo === id) && !used(d.m) && !d.history.some(used)) store.deleteMedia(id);
  }
  async function upload(t, req, what, files) {
    const parts = []; let size = 0;
    const late = setTimeout(() => req.destroy(), PHOTO_TIME);
    try { for await (const c of req) { size += c.length; if (size > MAX_PHOTO) throw oops('Obrázek je moc velký.'); parts.push(c); } } finally { clearTimeout(late); }
    const file = Buffer.concat(parts), type = imageType(file), logo = what === 'logo';
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(type)) throw oops('Tohle není fotka, zkus jinou.');
    const id = (logo ? 'logo-' : 'foto-') + createHash('sha256').update(file).digest('hex').slice(0, 24);
    still(t);
    await store.saveMedia(id, logo ? 'logo' : 'foto', logo ? 'logo' : 'foto', type, [file]);
    try { return await change(t, { [logo ? 'logo' : 'photo']: id }, files); } finally { tidy(id); tidy(logo ? t.logo : t.photo); }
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
    const url = new URL(req.url, 'http://x'), path = url.pathname;
    if (path.startsWith('/administrace/api/')) return files.tablet(req, res, url);
    if (path === '/administrace/') { res.writeHead(302, { Location: '/administrace' }); res.end(); return; }
    if (path.startsWith('/api/')) {
      let code = 200, out;
      try {
        const id = req.headers.authorization?.replace(/^Bearer /, '') || null, tym = () => teamBy(String(req.headers['x-tym'] || ''), req.socket.remoteAddress || '');
        const act = { 'GET /api/view': () => view(id), 'GET /api/cup': () => cup(url.searchParams.get('match')), 'POST /api/join': async () => join(await body(req), req.socket.remoteAddress || ''), 'POST /api/bet': async () => bet(id, await body(req)), 'POST /api/cancel': async () => cancel(id, await body(req)), 'POST /api/loan': () => loan(id),
          'GET /api/tym': () => myTeam(tym()), 'POST /api/tym': async () => editTeam(tym(), await body(req), files), 'POST /api/tym/obrazek': () => upload(tym(), req, url.searchParams.get('co'), files),
          'GET /api/pisne': () => { tym(); return songs().map(g => ({ ...g, songs: g.songs.map(s => ({ key: s.video || s.track, name: s.name })) })); } }[`${req.method} ${path}`];
        if (act) out = await act(); else { code = 404; out = { error: 'neznámý požadavek' }; }
      } catch (e) {
        code = e.code === 401 || e.code === 403 ? e.code : e.user ? 400 : 500; out = { error: e.user ? e.message : 'Něco se pokazilo, zkus to znovu.' };
        if (!e.user) console.error('Chyba sázek:', e.message);
      }
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(out)); return;
    }
    if (req.method !== 'GET') { res.writeHead(405); res.end(); return; }
    if (/^\/files\/(logo|foto)-[0-9a-f]+$/.test(path)) return files.media(req, res, path.slice(7));
    const page = Object.hasOwn(PAGES, path) ? PAGES[path] : ASSETS.test(path) ? path : null;
    return page ? files.page(res, page) : files.notFound(res);
  }

  return {
    tablet: () => data().tablet,
    touched(state) { snap = null; if (state) liveAt = Date.now(); },
    // Co potřebuje režie a TV.
    board() { const d = data(); return { markets: open(d), table: table(d), pending: pending(d), decided: decided(d) }; },
    decide({ match, market, pick }) {
      const k = pending(data()).find(x => x.match === match && x.market === market), p = k && k.picks.find(x => x.id === pick);
      if (!k || (pick !== null && !p)) throw oops('Tahle sázka už je rozhodnutá.');
      store.addVerdict({ id: randomUUID(), match, market, pick, at: Date.now(), label: `${k.title}: ${p ? p.label : 'vklady vráceny'}` }); snap = null;
    },
    undecide(id) { store.deleteVerdict(id); snap = null; },
    addCustom({ title, picks }) {
      title = clean(title); picks = (Array.isArray(picks) ? picks : []).map(clean).filter(Boolean);
      if (title.length < 3 || title.length > 60) throw oops('Otázka musí mít 3 až 60 znaků.');
      if (picks.length < 2 || picks.length > 6) throw oops('Zadej 2 až 6 možností.');
      if (picks.some(p => p.length > 24)) throw oops('Možnost může mít nejvýš 24 znaků.');
      if (new Set(picks.map(p => p.toLocaleLowerCase('cs'))).size < picks.length) throw oops('Každá možnost musí být jiná.');
      store.addCustom({ id: randomUUID(), title, picks: picks.map((label, i) => ({ id: 'p' + i, label })), at: Date.now() }); snap = null;
    },
    closeCustom(id, closed) { store.closeCustom(id, closed); snap = null; },
    clear() { store.clearGuests(); snap = null; },
    // Podle přezdívky: id sázkaře je zároveň jeho klíč a ze serveru nesmí.
    remove(name) {
      const r = data().rows.find(x => x.name === name); if (!r) throw oops('Tenhle sázkař už tu není.');
      store.deletePlayer(r.id); snap = null;
    },
    listen(port, host, files) {
      const s = http.createServer({ requestTimeout: LONG_UPLOAD }, (req, res) => { handle(req, res, port, files).catch(() => { if (res.headersSent) res.destroy(); else files.notFound(res); }); });
      return new Promise((ok, no) => { s.once('error', no); s.listen(port, host, () => ok(s)); });
    },
  };
}
