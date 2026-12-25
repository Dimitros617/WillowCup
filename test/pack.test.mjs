import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, bars, midi } from '../public/js/music.js';
import { SPOTS } from '../public/js/spots.js';

test('každý takt má správnou délku a akord', () => {
  for (const t of TRACKS) {
    const b = bars(t);
    assert.equal(b.length, t.chords.split(' ').length, t.name);
    b.forEach((bar, i) => {
      assert.ok(Math.abs(bar.reduce((n, x) => n + x.d, 0) - t.bar) < 0.01, `${t.name}, takt ${i + 1}`);
      bar.forEach(x => assert.match(x.n, /^([a-g][3-5]|x|-)$/));
    });
  }
  assert.equal(midi('a4'), 69); assert.equal(midi('c4'), 60);
});
test('reklamy mají text a různá id', () => {
  assert.equal(new Set([...SPOTS, ...TRACKS].map(x => x.id)).size, SPOTS.length + TRACKS.length);
  for (const s of SPOTS) assert.ok(s.lines.length === 3 && s.slogan && s.icon && s.color);
});
