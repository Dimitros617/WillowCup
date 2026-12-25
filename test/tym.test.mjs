import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { openStore } from '../db.mjs';
import { createGuests } from '../guests.mjs';
import { withCodes, newCode, CATALOG } from '../public/js/teams.js';
globalThis.window ??= { addEventListener() {} }; // store.js je pro prohlížeč
const { aboutTeams, prepared } = await import('../public/js/commentary.js');

const PORT = 4397, U = `http://127.0.0.1:${PORT}/`;
const call = async (method, p, { code, body } = {}) => { const r = await fetch(U + p, { method, headers: code ? { 'X-Tym': code } : {}, body: Buffer.isBuffer(body) ? body : body && JSON.stringify(body) }); return { code: r.status, json: await r.json().catch(() => null) }; };
const png = (n) => Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), Buffer.from([n])]);

test('každý tým má svůj kód a starý si nechá', () => {
  const t = withCodes([{ id: 'a', code: '1234' }, { id: 'b' }, { id: 'c', code: 'x' }]);
  assert.equal(t[0].code, '1234'); assert.ok(t.every(x => /^[1-9]\d{3}$/.test(x.code))); assert.equal(new Set(t.map(x => x.code)).size, 3);
  assert.notEqual(newCode(t), '1234');
});

test('tým se kódem přihlásí a upraví jen sebe, přes režii', async () => {
  const store = openStore(mkdtempSync(path.join(tmpdir(), 'tym-'))), g = createGuests(store);
  let teams = [{ id: 'a', name: 'Vlci', color: '#E5484D', code: '1234' }, { id: 'b', name: 'Medvědi', color: '#3E7BFA', code: '5678' }], open = true;
  const save = () => { store.saveState({ teams, prefs: {}, live: {} }); g.touched(true); };
  const team = ({ id, patch }) => { if (open) setTimeout(() => { teams = teams.map(t => t.id === id ? { ...t, ...JSON.parse(JSON.stringify(patch)) } : t); save(); }, 10); return open; };
  const srv = await g.listen(PORT, '127.0.0.1', { team, logo: async () => ({ id: 'logo-abc' }), song: async () => ({ video: 'abcdefghijk', name: 'Hit', from: 40 }), page: (r) => r.end(), notFound: (r) => { r.writeHead(404); r.end(); }, media: (q, r, id) => r.end(JSON.stringify(id)) });
  const edit = (body, code = '1234') => call('POST', 'api/tym', { code, body });
  try {
    save();
    const me = await call('GET', 'api/tym', { code: '1234' });
    assert.deepEqual([me.code, me.json.name, 'code' in me.json], [200, 'Vlci', false]);
    for (const p of ['api/view', 'api/cup']) assert.ok(!/1234|5678/.test(JSON.stringify((await call('GET', p)).json)), p); // kódy hosté nevidí
    assert.deepEqual((({ name, color, players, info }) => [name, color, players, info])((await edit({ name: ' Vlčáci ', color: '#112233', players: 'Děda\nPetr', info: 'x'.repeat(900) })).json), ['Vlčáci', '#112233', 'Děda Petr', 'x'.repeat(400)]);
    for (const bad of [{ name: 'x' }, { name: 'medvědi' }, { color: 'red' }, { logo: 'http://192.168.1.1/x.png' }, { song: 'nic' }, { photo: 'foto-1' }, { code: '9999' }, { id: 'b' }, {}]) assert.equal((await edit(bad)).code, 400, JSON.stringify(bad));
    assert.equal((await edit({ logo: CATALOG[0].teams[0].logo })).json.logo, 'logo-abc');
    const groups = (await call('GET', 'api/pisne', { code: '1234' })).json, pick = groups[0].songs[0];
    assert.deepEqual((await edit({ song: pick.key })).json.song, pick);
    assert.ok(teams[0].song.cut.from > 0);
    assert.equal((await edit({ songUrl: 'https://youtu.be/abcdefghijk?t=40' })).json.song.name, 'Hit'); assert.deepEqual(teams[0].song.cut, { from: 40 });
    // Fotka: nová nahradí starou i na disku, jiné soubory neprojdou.
    const photo = (b) => call('POST', 'api/tym/obrazek?co=foto', { code: '1234', body: b });
    const one = (await photo(png(1))).json.photo, two = (await photo(png(2))).json.photo;
    assert.match(two, /^foto-[0-9a-f]{24}$/); assert.notEqual(one, two); assert.deepEqual([existsSync(store.file(one)), existsSync(store.file(two))], [false, true]);
    assert.equal((await photo(png(2))).json.photo, two); assert.ok(existsSync(store.file(two)));
    for (const b of ['<svg onload=alert(1)>', '<html>']) assert.equal((await photo(Buffer.from(b))).code, 400);
    assert.equal((await fetch(U + 'files/' + two)).status, 200);
    assert.equal((await edit({ photo: null })).json.photo, null); assert.ok(!existsSync(store.file(two)));
    // Vlastní logo se po výměně smaže, jen dokud ho nedrží odehraný zápas.
    const logo = async (n) => (await call('POST', 'api/tym/obrazek?co=logo', { code: '1234', body: png(n) })).json.logo;
    const l1 = await logo(3), l2 = await logo(4); assert.deepEqual([existsSync(store.file(l1)), existsSync(store.file(l2))], [false, true]);
    store.saveMatch('z1', { id: 'z1', homeId: 'x', awayId: 'b', homeName: 'X', awayName: 'B', homeLogo: l2, sh: 1, sa: 0 }); g.touched();
    await logo(5); assert.ok(existsSync(store.file(l2)));
    // Kód zrušený během nahrávání už nic nezmění.
    const r = http.request(U + 'api/tym/obrazek?co=foto', { method: 'POST', headers: { 'X-Tym': '1234' } }), answer = new Promise((ok, no) => { r.on('response', ok); r.on('error', no); });
    r.write(png(6).subarray(0, 5)); await new Promise(ok => setTimeout(ok, 60)); teams[0].code = '4444'; save(); r.end(png(6).subarray(5));
    const res = await answer; res.resume(); assert.equal(res.statusCode, 403); assert.equal(teams[0].photo, null);
    teams[0].code = '1234'; save();
    assert.equal(teams[1].name, 'Medvědi'); assert.equal(teams[0].code, '1234');
    open = false; assert.match((await edit({ name: 'Nikdo' })).json.error, /režie/);
    // Hádání kódu se po deseti pokusech zastaví, i kdyby pak padl správný.
    for (let i = 0; i < 10; i++) assert.equal((await call('GET', 'api/tym', { code: '00' + (10 + i) })).code, 403);
    assert.deepEqual([(await call('GET', 'api/tym', { code: '1234' })).code], [400]);
  } finally { srv.close(); srv.closeAllConnections(); store.close(); }
});

test('komentátor zná sestavy a popis týmů', () => {
  const teams = [{ name: 'Vlci', players: 'Děda, Petr', info: 'Trénují v garáži' }, { name: 'Medvědi' }];
  assert.equal(aboutTeams(teams), 'Vlci: hrají Děda, Petr. Trénují v garáži'); assert.equal(aboutTeams([{ name: 'X' }]), '');
  assert.match(prepared({ type: 'start' }, { home: 'Vlci', away: 'Medvědi', sc: '0:0', teams }), /Děda, Petr/);
  assert.ok(prepared({ type: 'start' }, { home: 'Vlci', away: 'Medvědi', sc: '0:0' }));
});
