import test from 'node:test';
import assert from 'node:assert/strict';
import { undoLeft, markets, settle, accounts, minutesLeft } from '../bets.mjs';

const match = (o = {}) => ({ id: 'm1', homeId: 't1', awayId: 't2', sh: 0, sa: 0, periods: 3, periodMin: 5, period: 1, clock: 300, events: [], ...o });
const bet = (o = {}) => ({ id: 'b1', player: 'p1', match: 'm1', market: 'win', pick: 'h', stake: 100, odds: 2.5, at: 10000, seen: 0, label: 'x', ...o });
const goal = (t, side) => ({ type: 'goal', t, side });
const odds = (m, id = 'win', h = [], b = []) => markets(m, h, b).find(x => x.id === id).picks.map(p => p.odds);

test('vyrovnaný začátek má kurz přesně 1 : 2', () => {
  const [h, a] = odds(match());
  assert.deepEqual([h, a], [2, 2]);
});
test('kurz sleduje skóre a zbývající čas', () => {
  const early = odds(match({ sh: 1 })), late = odds(match({ sh: 1, period: 3, clock: 60 }));
  assert.ok(early[0] < early[1] && late[0] < early[0] && late[1] > early[1], JSON.stringify([early, late]));
  assert.ok(late[0] >= 1.01 && late[1] <= 50);
});
test('kurz sleduje dřívější výsledky i sázky lidí', () => {
  const past = { ...match({ id: 'm0' }), saved: true, events: [...Array.from({ length: 8 }, (x, i) => goal(i, 'h')), ...Array.from({ length: 5 }, (x, i) => goal(i, 'a'))] };
  const [h, a] = odds(match(), 'win', [past]); assert.ok(h < a);
  const [h2, a2] = odds(match(), 'win', [], [bet({ stake: 3000 })]); assert.ok(h2 < a2);
});
test('sázky na všechny možnosti nikdy nevydělají jistě', () => {
  const crowd = ['h', 'n', 'x', 'goal'].flatMap(pick => ['win', 'goal', 'so', 'far', 'pw:1', 'race', 'both'].map(market => bet({ market, pick, stake: 7000 })));
  for (const m of [match(), match({ sh: 3 }), match({ period: 3, clock: 5, sa: 1 }), match({ clock: 20 })]) for (const c of [[], crowd]) for (const k of markets(m, [], c)) {
    if (k.id === 'score') continue; // nenabízí všechny výsledky
    assert.ok(k.picks.reduce((s, p) => s + 1 / p.odds, 0) >= 1 - 1e-9, k.id + JSON.stringify(k.picks));
  }
});
test('co je kdy otevřené', () => {
  const ids = (m) => markets(m, [], []).map(x => x.id).join();
  const all = [...new Set([...ids(match()).split(','), ...ids(match({ clock: 40, periods: 1 })).split(',')])];
  for (const id of ['win', 'goal', 'out', 'total', 'pw:1', 'gp:1', 'so', 'far', 'both', 'score', 'race', 'excuse', 'crawl', 'again:post']) assert.ok(all.includes(id), id);
  assert.ok(!ids(match({ period: 2 })).includes('total')); assert.ok(!ids(match({ breakAfter: true, clock: 0 })).includes('pw:'));
  assert.ok(!ids(match({ sh: 9, period: 3, clock: 20 })).split(',').includes('win')); // rozhodnutý zápas
  assert.equal(ids(match({ over: true })), '');
  assert.equal(minutesLeft(match({ breakAfter: true, clock: 0 })), 10);
});
test('gól do 3 sekund po sázce, nebo ještě neviděný, vrací vklad', () => {
  const b = bet({ market: 'goal' });
  assert.equal(settle(b, match({ events: [goal(12000, 'h')] })).state, 'void');
  assert.equal(settle(b, match({ events: [goal(9900, 'h')] })).state, 'void');
  assert.equal(settle({ ...b, seen: 9900 }, match({ events: [goal(9900, 'h')] })).state, 'open');
  assert.equal(settle(b, match({ events: [goal(13001, 'h')] })).state, 'won');
  assert.equal(settle(b, match({ events: [goal(13001, 'a'), goal(20000, 'h')] })).state, 'lost');
});
test('puk mimo, počet gólů a vítěz', () => {
  const out = bet({ market: 'out' });
  assert.equal(settle(out, match({ events: [{ type: 'out', t: 20000 }] })).state, 'open'); // bez týmu se nepočítá
  assert.equal(settle(out, match({ events: [{ type: 'out', t: 20000, side: 'h' }] })).state, 'won');
  assert.equal(settle(out, match({ over: true })).state, 'void');
  const two = [goal(20000, 'h'), goal(30000, 'a')];
  assert.equal(settle(bet({ market: 'total', pick: 'o1.5' }), match({ events: two })).state, 'won');
  assert.equal(settle(bet({ market: 'total', pick: 'u2.5' }), match({ events: two })).state, 'open');
  assert.equal(settle(bet({ market: 'total', pick: 'u2.5' }), match({ events: two, over: true })).state, 'won');
  assert.equal(settle(bet(), match({ over: true, sh: 1, sa: 1 })).state, 'open'); // čeká na nájezdy
  assert.equal(settle(bet(), match({ saved: true, sh: 1, sa: 1 })).state, 'void');
  assert.equal(settle(bet(), match({ over: true, sh: 2, sa: 1 })).state, 'won');
  assert.equal(settle(bet(), null).state, 'void');
});
test('zúčtování: půjčka se odečte a vrácený gól vrátí i výplatu', () => {
  const players = [{ id: 'p1', name: 'Děda', loans: 1 }, { id: 'p2', name: 'Eva', loans: 0 }];
  const bets = [bet({ market: 'goal' }), bet({ id: 'b2', player: 'p2', market: 'goal', pick: 'a', stake: 400 }), bet({ id: 'b3', stake: 50 })];
  let r = accounts(players, bets, () => match({ sh: 1, events: [goal(20000, 'h')] }));
  assert.deepEqual(r.map(x => [x.name, x.won, x.lost, x.open, x.net, x.balance]), [['Děda', 150, 0, 50, 150, 2100], ['Eva', 0, 400, 0, -400, 600]]);
  r = accounts(players, bets, () => match());
  assert.deepEqual(r.map(x => [x.net, x.open]), [[0, 150], [0, 400]]);
});
test('nové kategorie se vyhodnotí správně', () => {
  const s = (market, pick, o, b = {}) => settle(bet({ market, pick, ...b }), match(o)).state;
  const g = (t, side, period = 1) => ({ ...goal(t, side), period }), ev = (type, t, side) => ({ type, t, side });
  assert.equal(s('excuse', 'a', { events: [ev('excuse', 20000, 'a')] }), 'won');
  assert.equal(s('excuse', 'a', { over: true }), 'void');
  assert.equal(s('excuse', 'a', { events: [ev('excuse', 11000, 'a')] }), 'void');
  assert.equal(s('excuse', 'a', { events: [ev('post', 11000)] }), 'open'); // cizí událost nevadí
  assert.equal(s('pw:1', 'h', { events: [g(20000, 'h')] }), 'open');
  assert.equal(s('pw:1', 'h', { events: [g(20000, 'h')], breakAfter: true }), 'won');
  assert.equal(s('pw:1', 'x', { events: [g(20000, 'h'), g(30000, 'a'), g(40000, 'a', 2)], period: 2 }), 'won');
  assert.equal(s('gp:1', 'n', { events: [g(40000, 'a', 2)], period: 2 }), 'won');
  assert.equal(s('gp:1', 'y', { events: [g(20000, 'a')] }), 'won');
  assert.equal(s('so', 'y', { over: true, events: [ev('soStart', 50000)] }), 'won');
  assert.equal(s('so', 'n', { over: true }), 'open');
  assert.equal(s('so', 'n', { over: true, sh: 1 }), 'won');
  assert.equal(s('far', 'y', { over: true, sh: 1 }), 'lost');
  assert.equal(s('both', 'y', { events: [g(5000, 'h'), g(20000, 'a')] }, { seen: 5000 }), 'won');
  assert.equal(s('score', '3-2', { saved: true, sh: 3, sa: 2 }), 'won');
  assert.equal(s('race', 'post', { events: [ev('post', 20000), g(30000, 'h')] }), 'won');
  assert.equal(s('again:post', 'n', { over: true, sh: 1 }), 'won');
  assert.equal(s('again:post', 'y', { events: [ev('post', 9000)], over: true }, { seen: 9000 }), 'lost');
});
test('ruční rozhodnutí', () => {
  const v = (o) => [{ id: 'v', match: 'm', market: 'crawl', pick: 'a', at: 60000, ...o }];
  const s = (b, m, x) => settle(bet({ match: 'm', market: 'crawl', pick: 'a', ...b }), match(m), v(x));
  assert.equal(s().state, 'won'); assert.equal(s({ pick: 'h' }).state, 'lost'); assert.equal(s({}, {}, { pick: null }).state, 'void');
  assert.equal(s({}, { over: true }).state, 'won'); // i po zápase
  assert.equal(s({ at: 70000 }).state, 'open'); // sázka po rozhodnutí čeká na další
  assert.equal(s({ at: 58000 }).state, 'void');
  assert.equal(s({}, { events: [{ type: 'crawl', side: 'h', t: 30000 }] }).state, 'lost'); // hra rozhodla dřív
  assert.equal(s({}, { events: [{ type: 'crawl', side: 'h', t: 90000 }] }).state, 'won');
  assert.equal(s({}, {}, { match: 'jiný' }).state, 'open');
  assert.equal(settle(bet({ match: '', market: 'vlastni:x', pick: 'p1' }), null).state, 'open');
  assert.equal(settle(bet({ match: '', market: 'vlastni:x', pick: 'p1' }), null, v({ match: '', market: 'vlastni:x', pick: 'p1' })).state, 'won');
});
test('nechtěnou sázku jde zrušit jen chvíli a dokud se nic nezměnilo', () => {
  const left = (b, m, now = 30000) => undoLeft(bet({ market: 'win', at: 10000, seen: 0, ...b }), match(m), [], now);
  assert.equal(left(), 40000); assert.equal(left({}, {}, 70000), 0);
  assert.equal(left({}, { events: [goal(20000, 'h')] }), 0); assert.equal(left({}, { events: [{ type: 'post', t: 20000 }] }), 40000);
  assert.equal(left({ market: 'crawl' }, { events: [{ type: 'crawl', side: 'a', t: 20000 }] }), 0);
  assert.equal(left({}, { over: true, sh: 1 }), 0);
});
