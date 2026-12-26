import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { openStore } from '../db.mjs';
import { createBackup, keep } from '../zaloha.mjs';

const fresh = () => mkdtempSync(path.join(tmpdir(), 'zal-'));
const team = (name, photo) => ({ teams: [{ id: 'a', name, photo }], prefs: { ai: true }, live: {} });

test('záloha vrátí zápasy, sázkaře, nastavení i soubory', async () => {
  const d = fresh(), dir = path.join(d, 'zalohy'), s = openStore(path.join(d, 'data')), b = createBackup(s, dir);
  assert.equal(await b.now('ručně'), null); // prázdný turnaj nemá co zálohovat
  s.saveState(team('Vlci', 'foto-1')); s.saveMatch('m1', { id: 'm1', sh: 2, sa: 1 }); s.addPlayer({ id: 'p', name: 'Petr', at: 1 });
  s.addBet({ id: 'b', player: 'p', match: 'm1', market: 'x', pick: '1', stake: 5, odds: 2, at: 1, seen: 0, label: 'L', clock: 12.5 });
  await s.saveMedia('foto-1', 'foto', 'foto', 'image/png', [Buffer.from('ab')]); await s.saveClip('c1', 'm1', 3, [Buffer.from('video')]);
  const one = await b.now('ručně'); assert.deepEqual([one.teams, one.matches, one.guests, one.clips, one.missing], [1, 1, 1, 1, 0]);
  const was = JSON.stringify([s.all(), s.players(), s.bets()]);
  await b.now('před smazáním'); s.resetTournament(); s.saveState(team('Noví', 'foto-2')); await s.saveMedia('foto-2', 'foto', 'foto', 'image/png', [Buffer.from('x')]);
  assert.ok(!existsSync(s.file('foto-1')));
  assert.deepEqual(await b.restore(one.id), { missing: 0 });
  assert.equal(JSON.stringify([s.all(), s.players(), s.bets()]), was);
  assert.equal(readFileSync(s.file('c1'), 'utf8'), 'video'); assert.ok(!existsSync(s.file('foto-2')));
  // I omylem obnovená záloha jde vrátit.
  const { list } = await b.view(); assert.equal(list[0].why, 'před obnovou'); assert.ok(!('files' in list[0]));
  await b.restore(list[0].id); assert.equal(s.all().state.teams[0].name, 'Noví'); assert.equal(readFileSync(s.file('foto-2'), 'utf8'), 'x');
  assert.ok(![...readdirSync(dir), ...readdirSync(path.join(dir, 'soubory')), ...readdirSync(path.join(d, 'data', 'files'))].some(f => f.endsWith('.tmp')));
  await assert.rejects(b.restore('2020-01-01_00-00-00'), /neexistuje/); s.close();
});

test('bez změny se nezálohuje, poškozená záloha nic nepřepíše', async () => {
  const d = fresh(), dir = path.join(d, 'z'), s = openStore(path.join(d, 'data')), b = createBackup(s, dir, { every: 40 }), count = async () => (await b.view()).list.length;
  s.saveState(team('Vlci')); b.start(); await new Promise(r => setTimeout(r, 300)); assert.equal(await count(), 1);
  s.saveState(team('Medvědi')); await new Promise(r => setTimeout(r, 200)); await b.stop(); assert.equal(await count(), 2);
  const { id } = (await b.view()).list[1]; writeFileSync(path.join(dir, id + '.db'), Buffer.alloc(9000, 7));
  await assert.rejects(b.restore(id)); assert.equal(s.all().state.teams[0].name, 'Medvědi');
  s.saveState(team('Sršni')); assert.equal(s.all().state.teams[0].name, 'Sršni'); s.close();
});

test('obnova nevrátí zrušený přístup z tabletu ani staré kódy týmů', async () => {
  const d = fresh(), s = openStore(path.join(d, 'data')), b = createBackup(s, path.join(d, 'z'));
  const state = (tablet, ...teams) => s.saveState({ teams: teams.map(([id, code]) => ({ id, name: id, code })), prefs: { tablet, ai: true }, live: {} });
  state(true, ['a', '1111'], ['b', '2222']); const { id } = await b.now('ručně');
  state(false, ['a', '3333']); await b.restore(id);
  const { teams, prefs } = s.all().state; assert.deepEqual(prefs, { tablet: false, ai: true });
  assert.deepEqual(teams, [{ id: 'a', name: 'a', code: '3333' }, { id: 'b', name: 'b' }]);
  s.close();
  // Nový počítač nebo smazaná složka data: kódy ze zálohy platí dál, tablet se musí zapnout znovu.
  const e = openStore(path.join(d, 'nova')); await createBackup(e, path.join(d, 'z')).restore(id);
  assert.deepEqual([e.all().state.teams.map(t => t.code), e.all().state.prefs.tablet], [['1111', '2222'], false]); e.close();
});

test('nedostupná složka se ohlásí a appka běží dál', async () => {
  const d = fresh(), s = openStore(path.join(d, 'data')); writeFileSync(path.join(d, 'soubor'), '');
  const b = createBackup(s, path.join(d, 'soubor')), log = console.error; s.saveState(team('Vlci')); console.error = () => {};
  try { await assert.rejects(b.now('ručně'), /záloha se nepovedla/); } finally { console.error = log; }
  assert.ok((await b.view()).err); s.close();
});

test('nechá poslední, hodinové, denní a vyžádané zálohy', () => {
  const now = new Date(2026, 11, 24, 20, 58).getTime(), list = Array.from({ length: 600 }, (_, i) => ({ id: 'z' + i, at: now - i * 300000, why: i === 50 ? 'ručně' : '' })), k = keep(list);
  assert.ok([0, 11, 50].every(i => k.has('z' + i))); assert.ok(!k.has('z13')); assert.ok(k.size < 45, String(k.size));
  assert.equal(new Set(list.filter(b => k.has(b.id)).map(b => new Date(b.at).getDate())).size, 3);
});
