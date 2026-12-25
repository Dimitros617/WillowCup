import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLink, checkSongs } from '../youtube.mjs';
import { HITS, moveCuts, fillCuts, toEnd, seconds, clock } from '../public/js/hity.js';

test('odkazy na YouTube', () => {
  const v = { video: 'f5hEBU725ec' };
  for (const u of ['https://www.youtube.com/watch?v=f5hEBU725ec&list=PLabcdefghijk&index=2', 'https://youtu.be/f5hEBU725ec?si=x', 'https://m.youtube.com/shorts/f5hEBU725ec', 'https://music.youtube.com/watch?v=f5hEBU725ec']) assert.deepEqual(parseLink(u), v, u);
  assert.deepEqual(parseLink('https://www.youtube.com/playlist?list=PL755A8BBF30CBACE8'), { list: 'PL755A8BBF30CBACE8' });
  assert.throws(() => parseLink('https://youtube.com.evil.cz/watch?v=f5hEBU725ec'), /nevede na YouTube/);
  assert.throws(() => parseLink('https://www.youtube.com/@kanal'), /video ani na playlist/);
  for (const [t, from] of [['65', 65], ['65s', 65], ['1m5s', 65], ['2m', 120]]) assert.deepEqual(parseLink('https://youtu.be/f5hEBU725ec?t=' + t), { ...v, from }, t);
  for (const t of ['0', 'abc', '-5', '']) assert.deepEqual(parseLink('https://youtu.be/f5hEBU725ec?t=' + t), v, t);
  assert.throws(() => parseLink('Kabát'), /není odkaz/);
});

test('refrény na přerušení', async () => {
  assert.deepEqual(['1:05', '65', ' 0:07 ', '1:75', 'abc', '', '-3'].map(seconds), [65, 65, 7, null, null, null, null]);
  assert.equal(clock(65), '1:05');
  const [a, b, c] = HITS, old = { [a.video]: { from: a.from - 4, len: 25 }, [b.video]: { from: b.from - 4, len: 12 }, [c.video]: { from: 7, len: 25 }, jine: { from: 1, len: 25 } };
  assert.deepEqual(moveCuts(old), { ...old, [a.video]: { from: a.from, len: 25 } });
  assert.deepEqual(fillCuts({ jine: { from: 1, len: 9 } }, [a.video, 'jine']), { jine: { from: 1, len: 9 }, [a.video]: { from: a.from } });
  assert.deepEqual([toEnd({ from: 5, len: 25 }), toEnd({ from: 5, len: 40 }), toEnd(undefined)], [{ from: 5 }, { from: 5, len: 40 }, undefined]);
  const some = { [a.video]: { from: 7, len: 25 } }; assert.equal(fillCuts(some, [a.video, b.video]), some); // b má hrát celá schválně
  assert.equal(new Set(HITS.map(h => h.video)).size, HITS.length);
  for (const h of HITS) assert.ok(/^[\w-]{11}$/.test(h.video) && h.from > 0 && h.name, h.name);
  for (const bad of [null, [], [{ video: '../x' }], Array(61).fill(HITS[0])]) await assert.rejects(checkSongs(bad), /neplatný/);
});
