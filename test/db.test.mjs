import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { Readable } from 'node:stream';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { openStore } from '../db.mjs';

const bytes = (s) => Readable.from([Buffer.from(s)]);

test('data přežijí zavření a mazání uklidí i soubory', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cup-'));
  try {
    let s = openStore(dir);
    assert.equal(s.all().state, null);
    s.saveState({ teams: [1] }); s.saveState({ teams: [2] });
    s.saveMatch('m1', { id: 'm1', date: 1, sh: 2, sa: 1 }); s.saveMatch('m2', { id: 'm2', date: 2 });
    await s.saveClip('c1', 'm1', 7.5, bytes('video')); await s.saveClip('c2', 'm2', 1, bytes('x'));
    await s.saveMedia('t1', 'music', 'Píseň', 'audio/mpeg', bytes('mp3'));
    s.close();

    s = openStore(dir);
    const a = s.all();
    assert.deepEqual(a.state, { teams: [2] });
    assert.deepEqual(a.matches.map(m => m.id), ['m1', 'm2']);
    assert.deepEqual({ ...a.clips[0] }, { id: 'c1', matchId: 'm1', at: 7.5, size: 5 });
    assert.equal(readFileSync(s.file('c1'), 'utf8'), 'video');
    assert.equal(s.deleteClipsExcept('m2'), 1);
    assert.ok(!existsSync(s.file('c1')) && existsSync(s.file('c2')));
    s.deleteMatch('m2'); assert.ok(!existsSync(s.file('c2')));
    s.saveState({ teams: [3], prefs: { cuts: { x: { from: 5, len: 25 } }, manual: { order: [1] } }, live: { match: {} } });
    s.resetTournament();
    assert.deepEqual(s.all().state, { prefs: { cuts: { x: { from: 5, len: 25 } }, manual: {} } }); assert.equal(s.all().media.length, 1);
    s.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('databáze z dřívější verze dostane čas hry a dva zápisy téhož souboru se nepotkají', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cup-'));
  try {
    let s = openStore(dir); s.close();
    const old = new DatabaseSync(path.join(dir, 'willowcup.db')); old.exec('ALTER TABLE bets DROP COLUMN clock'); old.close();
    s = openStore(dir);
    s.addPlayer({ id: 'p', name: 'Eva', at: 1 }); s.addBet({ id: 'b', player: 'p', match: 'm', market: 'win', pick: 'h', stake: 10, odds: 2, at: 1, seen: 0, label: 'x', clock: 12.5 });
    assert.equal(s.bets()[0].clock, 12.5);
    await Promise.all([1, 2, 3].map(() => s.saveMedia('music1', 'music', 'x', 'audio/mpeg', [Buffer.from('abc')])));
    assert.deepEqual(readdirSync(path.join(dir, 'files')), ['music1']);
    s.deletePlayer('p'); assert.equal(s.bets().length + s.players().length, 0); s.close();
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('přerušený zápis nenechá soubor ani záznam', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'cup-'));
  const s = openStore(dir);
  try {
    const broken = Readable.from((async function* () { yield Buffer.from('půl'); throw new Error('výpadek'); })());
    await assert.rejects(s.saveClip('c1', 'm1', 0, broken));
    assert.equal(s.all().clips.length, 0);
    assert.deepEqual(readdirSync(path.join(dir, 'files')), []);
  } finally { s.close(); rmSync(dir, { recursive: true, force: true }); }
});
