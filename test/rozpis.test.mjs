import test from 'node:test';
import assert from 'node:assert/strict';
import { schedule, podium, tables, standings, draw, split, semifinalists, matchPace, gameCount } from '../public/js/rules.js';

const team = (n) => Array.from({ length: n }, (_, i) => ({ id: 't' + (i + 1), name: 'Tým ' + (i + 1) }));
const pair = (g) => [g.homeId, g.awayId].sort().join('-');
// Odehraje celý turnaj podle rozpisu, vyhrává tým s nižším číslem.
function play(teams, manual) {
  const history = [];
  for (let i = 0; i < 200; i++) {
    const { next } = schedule(teams, history, null, manual); if (!next) break;
    const home = Number(next.homeId.slice(1)) < Number(next.awayId.slice(1));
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

const halves = (t) => Object.fromEntries(t.map((x, i) => [x.id, 'AB'[i % 2]]));
test('dvě skupiny: hraje se jen uvnitř, s pauzami, a celý turnaj dojde do finále', () => {
  for (let n = 6; n <= 12; n++) {
    const t = team(n), manual = { groups: halves(t) }, first = schedule(t, [], null, manual), group = first.games.filter(g => g.tag === 'Skupina'), [a, b] = split(t, manual);
    assert.equal(first.total, group.length); assert.equal(new Set(group.map(pair)).size, group.length); assert.equal(group.length + 4, gameCount([a.length, b.length]));
    assert.ok(group.every(g => manual.groups[g.homeId] === manual.groups[g.awayId]));
    const twice = group.filter((g, i) => i && [g.homeId, g.awayId].some(id => [group[i - 1].homeId, group[i - 1].awayId].includes(id))).length;
    assert.ok(twice <= 1, n + ' týmů, dvakrát po sobě: ' + twice);
    const ends = ['A', 'B'].map(x => first.program.findLastIndex(g => g.group === x)); assert.ok(Math.abs(ends[0] - ends[1]) <= 3, n + ' týmů, konec skupin: ' + ends);
    const h = play(t, manual), names = (p) => p.filter(g => g.tag === 'Skupina').map(g => g.homeId + g.awayId).join(' ');
    for (let i = 1; i <= h.length; i++) assert.equal(names(schedule(t, h.slice(0, i), null, manual).program), names(first.program));
    assert.deepEqual(h.slice(-4).map(g => [g.tag, pair(g)]), [['Semifinále 1', 't1-t4'], ['Semifinále 2', 't2-t3'], ['O 3. místo', 't3-t4'], ['Finále', 't1-t2']]);
    assert.deepEqual(podium(t, h, manual), ['t1', 't2', 't3']);
  }
});

test('dvě skupiny: tabulky, pozdní tým a zápas mezi skupinami', () => {
  const t = team(6), manual = { groups: halves(t) }, win = (homeId, awayId) => ({ tag: 'Skupina', homeId, awayId, sh: 3, sa: 0 });
  const h = [win('t5', 't1'), win('t2', 't4'), win('t1', 't2')], [a, b] = tables(t, h, manual);
  assert.deepEqual([a.name, a.rows[0].id, a.rows[0].b, b.name, b.rows[0].id, b.rows[0].b, b.rows[0].z], ['A', 't5', 2, 'B', 't2', 2, 1]);
  assert.deepEqual(standings(t, h, manual).slice(0, 2).map(r => r.id).sort(), ['t2', 't5']);
  assert.deepEqual(split(team(8), manual).map(x => x.length), [4, 4]);
  assert.equal(split(t, { groups: Object.fromEntries(t.map(x => [x.id, 'A'])) }).length, 1); // prázdná skupina rozdělení ruší
  assert.deepEqual(tables(t, h, { ...manual, order: ['t3', 't1'] })[0].rows.map(r => r.id).slice(0, 2), ['t3', 't1']);
  assert.equal(schedule(t, [], null, manual).games.find(g => g.tag === 'Semifinále 1').awayHint, '2. ze skupiny B');
  // Skupina, kde po smazání týmů zbyl jeden: semifinále doplní nejlepší z ostatních.
  const lone = [...team(4), { id: 't9', name: 'X' }], m2 = { groups: { t1: 'A', t2: 'A', t3: 'A', t4: 'A', t9: 'B' } }, s = play(lone, m2);
  assert.equal(new Set(s.slice(-4, -2).flatMap(g => [g.homeId, g.awayId])).size, 4); assert.equal(semifinalists(lone, [], m2).length, 4);
});

test('los a odhad času', () => {
  const t = team(9), d = draw(t);
  assert.deepEqual([new Set(d.map(x => x.id)).size, d.filter(x => x.group === 'A').length, d.filter(x => x.group === 'B').length], [9, 5, 4]);
  assert.notDeepEqual(draw(t, () => 0).map(x => x.id), t.map(x => x.id));
  const min = 60000, at = [0, 8, 15, 23, 90, 98].map(x => ({ date: 1e12 + x * min }));
  assert.equal(matchPace(at, 3), 8 * min); assert.equal(matchPace([], '3'), 8 * min); assert.deepEqual([gameCount([9]), gameCount([5, 4]), gameCount([3])], [40, 20, 4]);
});

test('ruční nasazení má přednost a nikdo nehraje dvě semifinále', () => {
  const t = team(5), group = play(t).slice(0, 10), pairs = (slots, h = group) => schedule(t, h, null, { slots }).games.slice(0, 2).map(g => [g.homeId, g.awayId]);
  assert.deepEqual(pairs({}), [['t1', 't4'], ['t2', 't3']]);
  assert.deepEqual(pairs({ 'Semifinále 1': { homeId: 't1', awayId: 't2' } }), [['t1', 't2'], ['t3', 't4']]);
  assert.deepEqual(pairs({ 'Semifinále 2': { homeId: 't5', awayId: null } }), [['t1', 't4'], ['t5', 't3']]);
  const s2 = schedule(t, [...group, { tag: 'Semifinále 2', homeId: 't1', awayId: 't3', sh: 2, sa: 1 }], null).next;
  assert.deepEqual([s2.tag, pair(s2)], ['Semifinále 1', 't2-t4']);
});
