import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { fetchLogo, imageType, isPublic } from '../logo.mjs';
import { CATALOG, findTeams, abbrOf, canRename } from '../public/js/teams.js';

test('typ obrázku se pozná z obsahu', () => {
  assert.equal(imageType(Buffer.from('\x89PNG\r\n', 'latin1')), 'image/png');
  assert.equal(imageType(Buffer.from('<?xml version="1.0"?>\n<svg xmlns="x"/>')), 'image/svg+xml');
  assert.equal(imageType(Buffer.from('<!doctype html><html><svg></svg></html>')), null);
});

test('stažení: obrázek ano, stránka, chyba a cizí protokol ne', async () => {
  const s = http.createServer((q, r) => {
    if (q.url === '/ok') r.end('<svg xmlns="x"/>');
    else if (q.url === '/velky') r.end(Buffer.alloc(9e6));
    else if (q.url === '/web') { r.setHeader('Content-Type', 'image/png'); r.end('<html></html>'); }
    else if (q.url === '/jinam') { r.writeHead(302, { Location: '/ok' }); r.end(); }
    else { r.statusCode = 404; r.end(); }
  });
  await new Promise(r => s.listen(0, '127.0.0.1', r));
  const u = `http://127.0.0.1:${s.address().port}`;
  try {
    assert.equal((await fetchLogo(u + '/ok', { anywhere: true })).type, 'image/svg+xml');
    await assert.rejects(fetchLogo(u + '/web', { anywhere: true }), /nevede na obrázek/);
    await assert.rejects(fetchLogo(u + '/nic', { anywhere: true }), /404/);
    await assert.rejects(fetchLogo(u + '/velky', { anywhere: true }), /moc velký/);
    assert.equal((await fetchLogo(u + '/jinam', { anywhere: true })).type, 'image/svg+xml');
    for (const a of [u, u.replace('127.0.0.1', 'localhost'), 'http://2130706433/', 'http://[::1]/', 'http://[::ffff:192.168.1.1]/', 'http://169.254.169.254/']) await assert.rejects(fetchLogo(a), /místní sítě/, a);
    await assert.rejects(fetchLogo('file:///C:/x.png'), /https/);
    await assert.rejects(fetchLogo('obrazek'), /platná adresa/);
    assert.equal((await fetchLogo('data:image/svg+xml,%3Csvg%20xmlns=%22x%22/%3E')).type, 'image/svg+xml');
  } finally { s.closeAllConnections(); s.close(); }
});

test('místní a veřejné adresy', () => {
  for (const a of ['10.1.2.3', '172.31.0.1', '192.168.0.1', '100.64.0.1', '::1', 'fd00::1', 'fe80::1', '::ffff:127.0.0.1']) assert.ok(!isPublic(a), a);
  for (const a of ['8.8.8.8', '172.32.0.1', '2606:4700::1111']) assert.ok(isPublic(a), a);
});

test('katalog týmů', () => {
  assert.deepEqual(CATALOG.map(g => g.teams.length), [32, 14, 20]);
  assert.equal(findTeams('elh', 'plzen')[0].name, 'Škoda Plzeň');
  assert.equal(findTeams('nhl', 'njd')[0].name, 'New Jersey Devils');
  assert.equal(abbrOf('New York Rangers'), 'NYR');
  assert.equal(abbrOf('Děda Karel'), 'DĚD');
  assert.ok(canRename('Tým 3') && canRename('Boston Bruins') && !canRename('Máma'));
});
