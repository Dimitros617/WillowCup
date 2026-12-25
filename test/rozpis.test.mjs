import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule, podium } from '../public/js/rules.js';

const team = (n) => Array.from({ length: n }, (_, i) => ({ id: 't' + (i + 1), name: 'Tým ' + (i + 1) }));
const pair = (g) => [g.homeId, g.awayId].sort().join('-');
// Odehraje celý turnaj podle rozpisu, vyhrává tým s nižším číslem.
function play(teams, manual) {
  const history = [];
  for (let i = 0; i < 200; i++) {
    const { next } = schedule(teams, history, null, manual); if (!next) break;
    const home = next.homeId < next.awayId;
    history.push({ ...next, sh: home ? 2 : 1, sa: home ? 1 : 2 });
  }
  return history;
}

test('skupina: každý s každým právě jednou a s pauzami', () => {
  for (let n = 2; n <= 9; n++) {
    const teams = team(n), group = schedule(teams, [], null).games.filter(g => g.tag === 'Skupina');
    assert.equal(new Set(group.map(pair)).size, n * (n - 1) / 2); assert.equal(group.length, n * (n - 1) / 2);
    const twice = group.filter((g, i) => i && [g.homeId, g.awayId].some(id => [group[i - 1].homeId, group[i - 1].awayId].includes(id))).length;
    if (n >= 5) assert.ok(twice <= 1, n + ' týmů, dvakrát po sobě: ' + twice);
    const home = teams.map(t => group.filter(g => g.homeId === t.id).length);
    assert.ok(Math.max(...home) - Math.min(...home) <= 2, n + ' týmů, domácí: ' + home);
  }
});

test('celý turnaj dojde sám až do finále', () => {
  const tags = (n) => play(team(n)).map(g => g.tag).filter(t => t !== 'Skupina');
  assert.deepEqual(tags(2), ['Finále']); assert.deepEqual(tags(3), ['Finále']);
  for (const n of [4, 6]) {
    const h = play(team(n));
    assert.deepEqual(h.slice(-4).map(g => [g.tag, pair(g)]), [['Semifinále 1', 't1-t4'], ['Semifinále 2', 't2-t3'], ['O 3. místo', 't3-t4'], ['Finále', 't1-t2']]);
    assert.deepEqual(podium(team(n), h), ['t1', 't2', 't3']);
    assert.deepEqual([schedule(team(n), h, null).over, schedule(team(n), h, null).games], [true, []]);
  }
  assert.deepEqual([schedule(team(1), [], null).next, schedule([], [], null).next], [null, null]);
});

test('rozpis se přizpůsobí: přeházené pořadí, rozehraný zápas, nový tým', () => {
  const t = team(4), first = { tag: 'Skupina', homeId: 't4', awayId: 't2', sh: 1, sa: 0 };
  const s = schedule(t, [first], null);
  assert.deepEqual([s.left, s.total, pair(s.next)], [5, 6, 't1-t3']);
  assert.equal(schedule(t, [first, { ...first, sh: 3 }], null).left, 5); // odveta zápas z rozpisu neubere
  const group = play(t).slice(0, 6), last = group.at(-1);
  // Dokud poslední zápas skupiny běží, semifinále se nenasadí.
  const live = schedule(t, group.slice(0, 5), { ...last, sh: 0, sa: 0 });
  assert.deepEqual([live.left, live.next, live.games[0].homeHint], [0, null, '1. ze skupiny']);
  assert.equal(schedule(t, group, null).next.tag, 'Semifinále 1');
  assert.equal(schedule(team(5), group, null).left, 4);
  // Začaté play-off už nový tým do skupiny nevrátí.
  assert.equal(schedule(team(5), play(t).slice(0, 7), null).next.tag, 'Semifinále 2');
});

test('program vyhlášený na začátku se hraním podle něj nemění', () => {
  for (const n of [6, 7]) {
    const t = team(n), names = (p) => p.filter(g => g.tag === 'Skupina').map(g => g.homeId + g.awayId).join(' '), start = names(schedule(t, [], null).program), h = play(t);
    for (let i = 1; i <= h.length; i++) assert.equal(names(schedule(t, h.slice(0, i), null).program), start);
    assert.equal(schedule(t, h, null).program.length, n * (n - 1) / 2 + 4);
  }
});

test('ruční nasazení má přednost a nikdo nehraje dvě semifinále', () => {
  const t = team(5), group = play(t).slice(0, 10), pairs = (slots, h = group) => schedule(t, h, null, { slots }).games.slice(0, 2).map(g => [g.homeId, g.awayId]);
  assert.deepEqual(pairs({}), [['t1', 't4'], ['t2', 't3']]);
  assert.deepEqual(pairs({ 'Semifinále 1': { homeId: 't1', awayId: 't2' } }), [['t1', 't2'], ['t3', 't4']]);
  assert.deepEqual(pairs({ 'Semifinále 2': { homeId: 't5', awayId: null } }), [['t1', 't4'], ['t5', 't3']]);
  const s2 = schedule(t, [...group, { tag: 'Semifinále 2', homeId: 't1', awayId: 't3', sh: 2, sa: 1 }], null).next;
  assert.deepEqual([s2.tag, pair(s2)], ['Semifinále 1', 't2-t4']);
});
