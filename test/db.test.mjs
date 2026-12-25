import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { Readable } from 'node:stream';
import { tmpdir } from 'node:os';
import path from 'node:path';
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
    s.resetTournament();
    assert.equal(s.all().state, null); assert.equal(s.all().media.length, 1);
    s.close();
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
