import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtClock, standings, playerStats, soWinner } from '../public/js/rules.js';
import { pickSegment, pruneSegments, mimes, SEG_MS, STEP_MS, BEFORE_MS, AFTER_MS } from '../public/js/recorder.js';

const teams = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }];

test('časomíra zaokrouhluje nahoru a nejde pod nulu', () => {
  assert.equal(fmtClock(300), '05:00');
  assert.equal(fmtClock(59.2), '01:00');
  assert.equal(fmtClock(-3), '00:00');
});

test('tabulka: body, řazení podle rozdílu skóre a bez play-off', () => {
  const t = standings(teams, [
    { tag: 'Skupina', homeId: 'a', awayId: 'b', sh: 3, sa: 1 },
    { tag: 'Skupina', homeId: 'c', awayId: 'b', sh: 5, sa: 0 },
    { tag: 'Finále', homeId: 'b', awayId: 'a', sh: 9, sa: 0 },
  ]);
  assert.deepEqual(t.map(x => [x.id, x.b, x.gf]), [['c', 2, 5], ['a', 2, 3], ['b', 0, 1]]);
});

test('statistiky přičtou i góly rozehraného zápasu', () => {
  const s = playerStats(teams, [{ homeId: 'a', awayId: 'b', sh: 2, sa: 1 }], { homeId: 'b', awayId: 'c', sh: 4, sa: 0 });
  assert.deepEqual(s.map(x => [x.name, x.g, x.v]), [['B', 5, 0], ['A', 2, 1], ['C', 0, 0]]);
});

test('nájezdy rozhodne až stejný počet pokusů, nejméně tři', () => {
  assert.equal(soWinner({ h: [true, true], a: [false, false] }), null);
  assert.equal(soWinner({ h: [true, true, true], a: [false, false] }), null);
  assert.equal(soWinner({ h: [true, false, false], a: [true, false, false] }), null);
  assert.equal(soWinner({ h: [false, false, true], a: [false, false, false] }), 'h');
  assert.equal(soWinner({ h: [false, false, false], a: [false, true, false] }), 'a');
});

const seg = (s, e) => ({ startedAt: s, endedAt: e });

test('15s replay je kdykoli celý v jednom úseku', () => {
  for (let now = 60000; now < 200000; now += 700) {
    const segs = [];
    for (let s = 0; s <= now; s += STEP_MS) segs.push(seg(s, s + SEG_MS <= now ? s + SEG_MS : null));
    const p = pickSegment(segs, now - 15000, now, now);
    assert.ok(p.startedAt <= now - 15000 && !p.endedAt, 'now=' + now);
  }
});

test('celý záběr i s oslavou se vejde do jednoho úseku', () => {
  assert.equal(AFTER_MS, 10000);
  for (let t = 60000; t < 60000 + STEP_MS; t += 500) {
    const now = t + AFTER_MS, segs = [];
    for (let s = 0; s <= now; s += STEP_MS) segs.push(seg(s, s + SEG_MS <= now ? s + SEG_MS : null));
    const p = pickSegment(segs, t - BEFORE_MS, now, now);
    assert.ok(p.startedAt <= t - BEFORE_MS && (p.endedAt || now) >= now, 't=' + t);
  }
});

test('typ záznamu obsahuje zvukový kodek jen se zvukem', () => {
  assert.deepEqual(mimes(true), ['video/webm;codecs=h264,opus', 'video/webm;codecs=vp8,opus', 'video/webm']);
  assert.ok(!mimes(false).join().includes('opus'));
});

test('úklid nechá poslední minutu, běžící úsek a úseky s událostí', () => {
  const old = seg(0, 40000), goal = seg(20000, 60000), recent = seg(280000, 320000), live = seg(300000, null);
  const kept = pruneSegments([old, goal, recent, live], [{ from: 45000, to: 55000 }], 330000);
  assert.deepEqual(kept, [goal, recent, live]);
});
