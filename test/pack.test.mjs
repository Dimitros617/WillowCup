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
test('každá reklama má vlastní animovanou scénu a její styly nezasahují jinam', async () => {
  globalThis.window = { React: { createElement: () => null, Component: class {} }, ReactDOM: {} };
  const { REKLAMY } = await import('../public/js/reklamy/index.js');
  assert.deepEqual(Object.keys(REKLAMY).sort(), SPOTS.map(s => s.id).sort());
  for (const [id, film] of Object.entries(REKLAMY)) {
    const n = id.slice(2), rules = film.css.replace(/@keyframes ([\w-]+)\s*\{(?:[^{}]*\{[^{}]*\})*\s*\}/g, (_, k) => { assert.ok(k.startsWith(n + '-'), k); return ''; });
    for (const [, sel] of rules.matchAll(/([^{}]+)\{/g)) for (const s of sel.replace(/\/\*[^]*?\*\//g, '').split(/,(?![^()]*\))/)) assert.ok(s.trim().startsWith('.r-' + n), id + ': ' + s.trim());
  }
});
