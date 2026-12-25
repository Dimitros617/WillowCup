import test from 'node:test';
import assert from 'node:assert/strict';
import { podium, bracket, standings, addFix, correct } from '../public/js/rules.js';
import { bestGoals } from '../public/js/summary.js';

const teams = ['a', 'b', 'c', 'd'].map(id => ({ id, name: id, color: '#000000' }));
const h = (tag, homeId, awayId, sh, sa) => ({ tag, homeId, awayId, sh, sa });

test('stupně vítězů: finále, bronz, nebo tabulka', () => {
  const group = [h('Skupina', 'a', 'b', 3, 0), h('Skupina', 'c', 'd', 1, 0), h('Skupina', 'a', 'c', 2, 0)];
  assert.deepEqual(podium(teams, []), []);
  assert.deepEqual(podium(teams, group).slice(0, 2), ['a', 'c']);
  const final = [...group, h('Finále', 'a', 'd', 1, 2)];
  assert.deepEqual(podium(teams, final), ['d', 'a', 'c']);
  assert.deepEqual(podium(teams, [...final, h('O 3. místo', 'b', 'c', 5, 1)]), ['d', 'a', 'b']);
  assert.deepEqual(podium(teams, [h('Finále', 'a', 'd', 1, 2)]), ['d', 'a']);
});
test('nejlepší góly dávají přednost finále a vítězi, hrají popořadě', () => {
  const g = (id, t, teamId, type = 'goal') => ({ id, t, teamId, type });
  const history = [{ tag: 'Skupina', events: [g('1', 1, 'b'), g('2', 2, 'a')] }, { tag: 'Finále', events: [g('3', 3, 'b'), g('4', 4, 'a'), g('5', 5, 'a', 'save'), g('6', 6, 'a')] }];
  assert.deepEqual(bestGoals(history, 'a', e => e.id !== '6', 3).map(p => p.ev.id), ['2', '3', '4']);
});
test('pavouk doplní finále a bronz podle semifinále', () => {
  const ids = (g) => [g.state, g.homeId, g.awayId, g.win];
  const s1 = h('Semifinále 1', 'a', 'b', 3, 1), s2 = h('Semifinále 2', 'c', 'd', 0, 2);
  assert.deepEqual(bracket([], null).map(ids), Array(4).fill(['wait', null, null, null]));
  assert.deepEqual(bracket([s1], s2).map(ids), [['done', 'a', 'b', 'h'], ['live', 'c', 'd', null], ['wait', 'b', null, null], ['wait', 'a', null, null]]);
  assert.deepEqual(bracket([s1, s2], null).slice(2).map(ids), [['wait', 'b', 'c', null], ['wait', 'a', 'd', null]]);
  assert.deepEqual(ids(bracket([s1, s2, h('Finále', 'd', 'a', 2, 1)], null)[3]), ['done', 'd', 'a', 'h']);
});
test('ruční opravy tabulky se přičítají k dalším výsledkům, pořadí drží', () => {
  const g = [h('Skupina', 'a', 'b', 3, 1)], fix = addFix(addFix({}, 'c', { b: 3, z: 1 }), 'c', { z: -1 });
  assert.deepEqual(fix, { c: { b: 3 } });
  assert.deepEqual(addFix(fix, 'c', { b: -3, x: 9, z: 'nesmysl' }), {});
  assert.deepEqual(standings(teams, g, { fix }).map(t => [t.id, t.b]).slice(0, 2), [['c', 3], ['a', 2]]);
  assert.deepEqual(standings(teams, [...g, h('Skupina', 'a', 'c', 4, 0)], { fix }).map(t => t.b).slice(0, 2), [4, 3]);
  assert.deepEqual(standings(teams, g, { order: ['d', 'b', 'a'] }).map(t => t.id), ['d', 'b', 'a', 'c']);
  assert.deepEqual(podium(teams, [], { order: ['d', 'b', 'a'] }), ['d', 'b', 'a']);
});
test('ruční nasazení do pavouka má přednost, odehraný zápas nezmění', () => {
  const s1 = h('Semifinále 1', 'a', 'b', 3, 1), slots = { 'Semifinále 1': { homeId: 'd' }, 'Finále': { homeId: null, awayId: 'c' } };
  const [x, , , f] = bracket([s1], null, slots);
  assert.deepEqual([x.homeId, x.awayId, f.homeId, f.awayId], ['a', 'b', 'a', 'c']);
});
test('po výměně týmů patří góly novým', () => {
  const m = { homeId: 'a', awayId: 'b', sh: 1, events: [{ side: 'h', teamId: 'a', teamName: 'Vlci', label: 'Gól – Vlci (1:0)' }, { type: 'end', label: 'Konec' }] };
  const out = correct(m, { homeId: 'c', sh: 2 }, () => 'Sob $& spol.');
  assert.deepEqual([out.sh, out.events[0].teamId, out.events[0].label, out.events[1]], [2, 'c', 'Gól – Sob $& spol. (1:0)', m.events[1]]);
  assert.equal(m.events[0].teamId, 'a');
});
