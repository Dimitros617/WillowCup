import test from 'node:test';
import assert from 'node:assert/strict';
import { pick, played, GAP } from '../public/js/fronta.js';

const run = (n, rounds) => {
  const tracks = Array.from({ length: n }, (_, i) => ({ id: 't' + i })), out = [];
  let recent = [];
  for (let i = 0; i < rounds; i++) { const t = pick(tracks, recent); out.push(t.id); recent = played(recent, t.id); }
  return out;
};
const gaps = (list) => list.flatMap((id, i) => { const p = list.lastIndexOf(id, i - 1); return i && p >= 0 ? [i - p - 1] : []; });

test('mezi stejnou skladbou je aspoň pět jiných', () => {
  const list = run(12, 2000);
  assert.ok(Math.min(...gaps(list)) >= GAP);
  assert.equal(new Set(list).size, 12);
});
test('málo skladeb: rozestup se zkrátí, ale hraje se dál', () => {
  assert.ok(gaps(run(3, 50)).every(g => g === 2));
  assert.deepEqual(run(1, 3), ['t0', 't0', 't0']);
  assert.equal(pick([], ['x']), null);
});
test('smazané skladby frontu nezablokují', () => {
  assert.equal(pick([{ id: 'a' }, { id: 'b' }], ['x', 'y', 'a', 'b']).id, 'b');
});
