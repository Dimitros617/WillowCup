import test from 'node:test';
import assert from 'node:assert/strict';
import { markets, settle, accounts, minutesLeft } from '../bets.mjs';

const match = (o = {}) => ({ id: 'm1', homeId: 't1', awayId: 't2', sh: 0, sa: 0, periods: 3, periodMin: 5, period: 1, clock: 300, events: [], ...o });
const bet = (o = {}) => ({ id: 'b1', player: 'p1', match: 'm1', market: 'win', pick: 'h', stake: 100, odds: 2.5, at: 10000, seen: 0, label: 'x', ...o });
const goal = (t, side) => ({ type: 'goal', t, side });
const odds = (m, id = 'win', h = [], b = []) => markets(m, h, b).find(x => x.id === id).picks.map(p => p.odds);

test('vyrovnaný začátek má stejné kurzy a banka si nechá kousek', () => {
  const [h, a] = odds(match());
  assert.equal(h, a); assert.ok(h > 1.85 && h < 2, String(h));
});
test('kurz sleduje skóre a zbývající čas', () => {
  const early = odds(match({ sh: 1 })), late = odds(match({ sh: 1, period: 3, clock: 30 }));
  assert.ok(early[0] < early[1] && late[0] < early[0] && late[1] > early[1], JSON.stringify([early, late]));
  assert.ok(late[0] >= 1.01 && late[1] <= 50);
});
test('kurz sleduje dřívější výsledky i sázky lidí', () => {
  const past = { ...match({ id: 'm0' }), saved: true, events: Array.from({ length: 12 }, (x, i) => goal(i, 'h')) };
  const [h, a] = odds(match(), 'win', [past]); assert.ok(h < a);
  const [h2, a2] = odds(match(), 'win', [], [bet({ stake: 3000 })]); assert.ok(h2 < a2);
});
test('sázky na obě strany nikdy nevydělají jistě', () => {
  for (const m of [match(), match({ sh: 3 }), match({ period: 3, clock: 5, sa: 1 })]) for (const k of markets(m, [], [])) {
    const [x, y] = k.picks.map(p => 1 / p.odds); assert.ok(x + y > 1, k.id + JSON.stringify(k.picks));
  }
});
test('co je kdy otevřené', () => {
  const ids = (m) => markets(m, [], []).map(x => x.id).join();
  assert.equal(ids(match()), 'win,goal,out,total');
  assert.equal(ids(match({ period: 2 })), 'win,goal,out');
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
