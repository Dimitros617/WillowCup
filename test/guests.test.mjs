import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { openStore } from '../db.mjs';
import { createGuests } from '../guests.mjs';

const PORT = 4391, teams = [{ id: 't1', name: 'Vlci', color: '#111111' }, { id: 't2', name: 'Lišky', color: '#222222' }];
const live = (o = {}) => ({ id: 'm1', homeId: 't1', awayId: 't2', sh: 0, sa: 0, tag: 'Skupina', periods: 1, periodMin: 5, period: 1, clock: 300, running: false, events: [], ...o });
function call(method, url, { token, body, headers = {} } = {}) {
  return new Promise((ok, no) => {
    const q = http.request({ host: '127.0.0.1', port: PORT, path: url, method, headers: { Host: 'localhost:' + PORT, ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers } }, r => {
      let t = ''; r.on('data', c => t += c); r.on('end', () => { let json = null; try { json = JSON.parse(t); } catch (e) {} ok({ code: r.statusCode, json, text: t }); });
    });
    q.on('error', no); q.end(body && JSON.stringify(body));
  });
}

test('host se přihlásí, vsadí, zkrachuje a půjčí si; do režie se nedostane', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cup-')), store = openStore(dir), g = createGuests(store);
  const page = (res, p) => { res.writeHead(200); res.end(p); }, notFound = (res) => { res.writeHead(404); res.end(); };
  const srv = await g.listen(PORT, '127.0.0.1', { page, notFound, media: (q, res) => page(res, 'logo') });
  const put = (m, extra = {}) => { store.saveState({ teams, prefs: {}, live: { match: m }, ...extra }); g.touched(true); };
  try {
    put(live());
    for (const p of ['/api/all', '/api/state', '/files/e123', '/index.html', '/js/app.js', '/..%2fserver.mjs', '/constructor']) assert.equal((await call('GET', p)).code, 404, p);
    assert.equal((await call('DELETE', '/api/tournament')).code, 404);
    assert.equal((await call('GET', '/api/view', { headers: { Host: 'evil.com' } })).code, 403);
    assert.equal((await call('POST', '/api/join', { body: { name: 'Zlý' }, headers: { Origin: 'http://evil.com' } })).code, 403);
    assert.equal((await call('GET', '/')).text, '/sazky.html');

    assert.equal((await call('POST', '/api/join', { body: { name: ' ' } })).code, 400);
    const a = (await call('POST', '/api/join', { body: { name: ' Děda ' } })).json, token = a.token;
    assert.equal(a.me.name, 'Děda'); assert.equal(a.me.balance, 1000);
    assert.match((await call('POST', '/api/join', { body: { name: 'DĚDA' } })).json.error, /už někdo má/);
    assert.equal((await call('GET', '/api/view', { token: 'x' })).code, 401);
    assert.ok(!JSON.stringify((await call('GET', '/api/view')).json).includes(token)); // cizí kód nejde zjistit

    const bet = (o) => call('POST', '/api/bet', { token, body: { market: 'win', pick: 'h', stake: 100, odds: a.markets[0].picks[0].odds, ...o } });
    for (const o of [{ stake: 1001 }, { stake: 5 }, { stake: -50 }, { stake: 10.5 }, { stake: '100' }, { market: 'x' }, { pick: 'z' }, { odds: 9 }, { odds: undefined }]) assert.equal((await bet(o)).code, 400, JSON.stringify(o));
    assert.equal((await call('POST', '/api/loan', { token })).code, 400);
    const b = (await bet({ stake: 1000 })).json;
    assert.deepEqual([b.me.balance, b.me.open, b.me.broke, b.me.waits, b.me.bets[0].label], [0, 1000, false, true, 'Kdo vyhraje: Vlci']);
    assert.match((await call('POST', '/api/loan', { token })).json.error, /vsazené/);
    // Vlastní sázka svůj kurz nemění, ostatním ano.
    const win = (v) => v.markets.find(k => k.id === 'win').picks.map(p => p.odds);
    assert.deepEqual(win(b), [2, 2]); assert.ok(win((await call('GET', '/api/view')).json)[1] > 2);

    put(live({ sh: 1, events: [{ id: 'e1', t: 5, type: 'goal', side: 'h', label: 'Gól', clock: '04:10', period: 1, sh: 1, sa: 0, tajne: 'x' }] }));
    const cup = (await call('GET', '/api/cup')).json;
    assert.deepEqual([cup.detail.live, cup.detail.home.name, cup.tables[0].rows.length, cup.matches.length, cup.bracket.length], [true, 'Vlci', 2, 0, 4]);
    assert.deepEqual(cup.detail.events, [{ id: 'e1', type: 'goal', label: 'Gól', clock: '04:10', period: 1, side: 'h', sh: 1, sa: 0 }]);
    assert.equal((await call('GET', '/api/cup?match=nic')).json.detail, null);
    assert.deepEqual(cup.program.map(g => [g.n, g.tag, g.live, g.homeHint || null]), [[1, 'Skupina', true, null], [2, 'Finále', false, '1. ze skupiny']]);

    // Mezi zápasy host vidí, kdo hraje další. Ruční výběr režie má přednost.
    const next = async () => (await call('GET', '/api/view')).json.next?.home.name;
    put(null); assert.equal(await next(), 'Vlci');
    put(null, { setup: { own: true, homeId: teams[1].id, awayId: teams[0].id, tag: 'Skupina' } }); assert.equal(await next(), teams[1].name);

    put(live({ over: true, sa: 1 }));
    const end = (await call('GET', '/api/view', { token })).json;
    assert.deepEqual([end.me.net, end.me.balance, end.me.broke, end.markets.length], [-1000, 0, true, 0]);
    assert.equal((await call('POST', '/api/loan', { token })).json.me.balance, 1000);
    // Odmlčená režie, vypnuté sázky a zahozený zápas.
    put(live(), { prefs: { bets: false } }); assert.equal((await call('GET', '/api/view')).json.markets.length, 0);
    store.saveState({ teams, live: { match: live({ running: true }) } }); const g2 = createGuests(store); assert.equal(g2.board().markets.length, 0);
    put(null); assert.deepEqual([(await call('GET', '/api/view', { token })).json.me.balance], [2000]);
    // Vlastní sázka bez zápasu: vypsat, vsadit, uzavřít, rozhodnout a vzít zpět.
    for (const c of [{ title: 'x', picks: ['a', 'b'] }, { title: 'Kdo usne', picks: ['a'] }, { title: 'Kdo usne', picks: ['a', 'A'] }, { title: 'Kdo usne' }]) assert.throws(() => g.addCustom(c));
    g.addCustom({ title: ' Kdo usne první ', picks: ['Děda', 'Strejda', ''] });
    const k = (await call('GET', '/api/view', { token })).json.markets[0]; assert.deepEqual([k.title, k.picks.map(p => p.odds)], ['Kdo usne první', [2, 2]]);
    const own = { market: k.id, pick: 'p0', odds: 2 }, bal = async () => (await call('GET', '/api/view', { token })).json.me.balance;
    assert.equal((await bet(own)).code, 200); assert.equal(await bal(), 1900);
    const [w] = g.board().pending; assert.deepEqual([w.count, w.stake], [1, 100]);
    const last = async () => (await call('GET', '/api/view', { token })).json.me.bets[0], cancel = (bet, t = token) => call('POST', '/api/cancel', { token: t, body: { bet } });
    const other = (await call('POST', '/api/join', { body: { name: 'Eva' } })).json.token;
    const first = await last(); assert.ok(first.undo > 50); assert.equal((await cancel(first.id, other)).code, 400); assert.equal((await cancel('x')).code, 400);
    assert.equal((await cancel(first.id)).json.me.balance, 2000); assert.equal((await cancel(first.id)).code, 400);
    // Všechno na vlastní sázce: další VrbCoiny až ve chvíli, kdy ji nejde zrušit a vklad dostat zpátky.
    await bet({ ...own, stake: 2000 }); const all = await last(); assert.match((await call('POST', '/api/loan', { token })).json.error, /vsazené/);
    const real = Date.now; Date.now = () => real() + 61000;
    try { const me = (await call('GET', '/api/view', { token })).json.me; assert.deepEqual([me.balance, me.broke, me.waits, me.bets[0].undo], [0, true, false, 0]); } finally { Date.now = real; }
    assert.equal((await cancel(all.id)).json.me.balance, 2000);
    await bet(own); g.closeCustom(w.custom, true); assert.equal((await cancel((await last()).id)).code, 400); assert.equal((await bet(own)).code, 400);
    assert.throws(() => g.decide({ match: '', market: w.market, pick: 'p9' }));
    const now = Date.now; Date.now = () => now() + 5000;
    try { g.decide({ match: '', market: w.market, pick: 'p0' }); } finally { Date.now = now; }
    assert.equal(await bal(), 2100); assert.deepEqual(g.board().decided[0].winners, [{ name: 'Děda', won: 100 }]); assert.equal(g.board().pending.length, 0);
    g.undecide(g.board().decided[0].id); assert.equal(await bal(), 1900);
    assert.equal((await call('POST', '/api/verdicts', { token, body: {} })).code, 404); // host rozhodovat nesmí
    assert.ok(!JSON.stringify(g.board()).includes(token)); g.remove('Eva'); assert.equal((await call('GET', '/api/view', { token: other })).code, 401); assert.throws(() => g.remove('Eva'));
    g.clear(); assert.equal(g.board().pending.length, 1); assert.equal((await call('GET', '/api/view', { token })).code, 401);
  } finally { srv.close(); srv.closeAllConnections(); store.close(); rmSync(dir, { recursive: true, force: true }); }
});
