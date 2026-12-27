import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createRemote } from '../dalka.mjs';
globalThis.window = { addEventListener() {} }; // store.js počítá s prohlížečem
const { pack, find } = await import('../public/js/dalka.js');

test('na tablet nejdou klíče a povel trefí jen skutečnou funkci', () => {
  const hit = [], v = { elKey: 'tajne', oaiKey: 'tajne', stream: {}, onElKey() {}, onMicPick() {}, micOpts: [], micId: '', rows: [{ name: 'a', onDel: () => hit.push('a') }], n: 1 };
  const out = pack(v);
  assert.deepEqual(Object.keys(out), ['rows', 'n']); assert.equal(out.rows, '[{"name":"a","onDel":{"$f":1}}]');
  find(v, ['rows', 0, 'onDel'])(); assert.deepEqual(hit, ['a']);
  for (const p of [['onElKey'], ['onMicPick'], ['rows', 1, 'onDel'], ['rows', 'map'], ['constructor'], ['n'], [], null, 'rows']) assert.equal(find(v, p), null);
  assert.equal(find(undefined, ['n']), null);
});

test('vypnuté ovládání tablet nepustí, zapnuté předává povely', async () => {
  let on = false; const r = createRemote({ enabled: () => on, maxFile: 50, saveMedia: async (id, kind, name, type, body) => { for await (const c of body); return { id, kind, name }; } });
  const srv = http.createServer((q, s) => { const u = new URL(q.url, 'http://x'); (u.pathname === '/panel' ? r.panel(q, s) : r.tablet(q, s, u)).catch(() => s.destroy()); });
  await new Promise(ok => srv.listen(0, '127.0.0.1', ok)); const base = 'http://127.0.0.1:' + srv.address().port, A = base + '/administrace/api/';
  const listen = async (u) => { const c = new AbortController(), b = (await fetch(u, { signal: c.signal })).body.pipeThrough(new TextDecoderStream()).getReader(); let buf = ''; return { stop: () => c.abort(), next: async () => { for (;;) { const i = buf.indexOf('\n\n'); if (i >= 0) { const m = JSON.parse(buf.slice(6, i)); buf = buf.slice(i + 2); return m; } const { value, done } = await b.read(); if (done) return null; buf += value; } } }; };
  const post = (id, body, u = A + 'povel') => fetch(u, { method: u.includes('soubor') ? 'PUT' : 'POST', headers: { 'X-Tablet': id }, body: JSON.stringify(body) }).then(x => x.status);
  try {
    const no = await listen(A + 'spojeni'); assert.deepEqual([await no.next(), await no.next()], [{ off: 1 }, null]);
    assert.equal(await post('x', {}), 403);
    on = true; const t = await listen(A + 'spojeni'), { id, panel } = await t.next();
    assert.equal(panel, false); assert.equal(await post('x', {}), 409); assert.equal(await post(id, {}), 503);
    const p = await listen(base + '/panel'); assert.deepEqual([await p.next(), await t.next()], [{ tablets: 1 }, { panel: true }]);
    assert.equal(await post(id, { path: ['a'], ver: 1, no: 2, args: [], navic: 1 }), 200);
    assert.deepEqual(await p.next(), { from: id, path: ['a'], ver: 1, no: 2, args: [] });
    await post('', { to: id, re: 2, value: true }, base + '/panel'); assert.deepEqual(await t.next(), { re: 2, value: true });
    assert.equal(await post(id, {}, A + 'soubor?type=text/html&kind=ad'), 400);
    assert.equal(await post(id, {}, A + 'soubor?type=audio/mpeg&name=a'), 200); assert.equal((await p.next()).media.kind, 'music');
    assert.equal(await post(id, 'x'.repeat(99), A + 'soubor?type=audio/mpeg&name=a'), 400);
    assert.equal((await fetch(base + '/panel', { headers: { 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
    // Vypnutí uprostřed nahrávání i povelu: nic z toho už neprojde.
    const slow = (u, method, type) => { let go; const q = http.request(u, { method, headers: { 'X-Tablet': id } }); const code = new Promise((ok, no) => { q.on('response', x => { x.resume(); ok(x.statusCode); }); q.on('error', no); }); q.write('{'); go = () => q.end('}'); return { code, go }; };
    const up = slow(A + 'soubor?type=audio/mpeg&name=a', 'PUT'), cmd = slow(A + 'povel', 'POST'); await new Promise(ok => setTimeout(ok, 80));
    on = false; r.check(); r.check(); up.go(); cmd.go(); assert.deepEqual([await up.code, await cmd.code], [400, 403]);
    assert.deepEqual([await t.next(), await t.next()], [{ off: 1 }, null]); p.stop();
  } finally { srv.closeAllConnections(); srv.close(); }
});
