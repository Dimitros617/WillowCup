import test from 'node:test';
import assert from 'node:assert/strict';
import { planSummary, goalStory, clipText, frameTexts } from '../public/js/summary.js';

const ev = (type, s, x = {}) => ({ id: type + s, type, t: s * 1000, ...x });
const all = () => true;

test('souhrn dá přednost gólům, drží časové pořadí a limit', () => {
  const evs = [ev('scrum', 10), ev('goal', 30), ev('save', 50), ev('out', 60), ev('goal', 80), ev('post', 100), ev('timeout', 110)];
  assert.deepEqual(planSummary(evs, all, 3).map(p => p.ev.id), ['goal30', 'goal80', 'post100']);
});

test('dvě události těsně po sobě se ukážou jen jednou, tou důležitější', () => {
  assert.deepEqual(planSummary([ev('post', 10), ev('goal', 13)], all).map(p => p.ev.type), ['goal']);
});

test('událost bez uloženého záběru se vynechá', () => {
  assert.deepEqual(planSummary([ev('goal', 10), ev('goal', 40)], e => e.t === 40000).map(p => p.ev.id), ['goal40']);
});

test('při mnoha gólech se zpomalí jen poslední', () => {
  const p = planSummary([10, 30, 50, 70].map(s => ev('goal', s)), all);
  assert.deepEqual(p.map(x => x.slow), [false, false, false, true]);
});

test('příběh gólu podle skóre', () => {
  const g = (side, sh, sa) => goalStory({ side, sh, sa });
  assert.equal(g('h', 1, 0), 'otevírá skóre');
  assert.equal(g('a', 1, 1), 'srovnává');
  assert.equal(g('a', 1, 2), 'jde do vedení');
  assert.equal(g('h', 4, 2), 'zvyšuje náskok');
  assert.equal(g('h', 2, 4), 'snižuje');
  assert.match(clipText(ev('goal', 1, { side: 'h', sh: 1, sa: 0, teamName: 'Máma' }), () => 0), /Máma otevírá skóre! .*1:0/);
});

test('závěr pojmenuje vítěze i při výhře hostů', () => {
  assert.match(frameTexts({ scope: 'match', home: 'A', away: 'B', sh: 1, sa: 3 }).outro, /Vítězem je B, konečný stav 3:1/);
});
