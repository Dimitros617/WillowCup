// Pravidla sázení: kurzy, vyhodnocení a zúčtování. Nic se neukládá, všechno se
// dopočítá ze sázek a událostí zápasu. Vrácený gól tak sám opraví i výplaty.
export const START = 1000, LOAN = 1000, MIN = 10, DELAY = 3000;
const MARGIN = 1.04;      // kousek pro banku, ať se nedá vydělat sázkou na obě strany
const DECIDES = new Set(['goal', 'out', 'soGoal', 'soMiss', 'soWin', 'end']);

const goals = (m) => (m.events || []).filter(e => e.type === 'goal');
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// ---------- kurzy ----------
function poisson(l) {
  const out = [Math.exp(-l)], n = Math.ceil(l + 7 * Math.sqrt(l) + 8);
  for (let k = 1; k <= n; k++) out.push(out[k - 1] * l / k);
  return out;
}
// Kolik gólů za minutu tým čeká podle dřívějších zápasů. Bez nich platí průměr.
export function rates(m, history) {
  const PRIOR = 0.45, K = 12, t = {};
  const get = (id) => t[id] || (t[id] = { min: K, f: PRIOR * K, a: PRIOR * K });
  let min = K, sum = PRIOR * K * 2;
  for (const h of history) {
    const len = (h.periods || 1) * (h.periodMin || 5), sh = goals(h).filter(e => e.side === 'h').length, sa = goals(h).length - sh;
    const H = get(h.homeId), A = get(h.awayId);
    H.min += len; H.f += sh; H.a += sa; A.min += len; A.f += sa; A.a += sh;
    min += len; sum += sh + sa;
  }
  const avg = sum / min / 2, H = get(m.homeId), A = get(m.awayId);
  const rate = (x, y) => clamp((x.f / x.min) * (y.a / y.min) / avg, avg / 5, avg * 5);
  return { h: rate(H, A), a: rate(A, H) };
}
export const minutesLeft = (m, clock = m.clock) => m.over ? 0 : Math.max(0, (m.breakAfter ? 0 : clock) / 60) + (m.periods - m.period) * m.periodMin;

// Hranice počtu gólů se drží celý zápas, proto vychází z celé hrací doby.
export function totalLine(m, history) {
  const r = rates(m, history);
  return Math.max(1, Math.round((r.h + r.a) * m.periods * m.periodMin)) - 0.5;
}
function chances(m, history, clock) {
  const r = rates(m, history), left = minutesLeft(m, clock);
  const H = poisson(r.h * left), A = poisson(r.a * left), lead = m.sh - m.sa, line = totalLine(m, history), now = goals(m).length;
  let home = 0, tie = 0, over = 0;
  H.forEach((x, i) => A.forEach((y, j) => {
    const p = x * y, d = lead + i - j;
    if (d > 0) home += p; else if (d === 0) tie += p;
    if (now + i + j > line) over += p;
  }));
  const outs = [...history, m].flatMap(x => (x.events || []).filter(e => e.type === 'out' && e.side).map(e => e.side === 'h' ? x.homeId : x.awayId));
  const oh = outs.filter(id => id === m.homeId).length + 3, oa = outs.filter(id => id === m.awayId).length + 3;
  return { win: home + tie / 2, goal: r.h / (r.h + r.a), out: oh / (oh + oa), total: over, line };
}
// Peníze posouvají kurz, ale jen omezeně: jistou věc sázkami nikdo nepřevrátí.
function price(p, mine, other) {
  p = clamp(p, 0.004, 0.996);
  const x = Math.log(p / (1 - p)) + 0.9 * (mine - other) / (5000 + mine + other), q = 1 / (1 + Math.exp(-x));
  return clamp(Math.floor(100 / (q * MARGIN)) / 100, 1.01, 50);
}

// Na co se dá právě sázet. bets jsou sázky na tento zápas.
export function markets(m, history, bets, clock = m.clock) {
  if (!m || m.over) return [];
  const c = chances(m, history, clock), n = goals(m).length;
  const make = (id, title, picks, p) => {
    const on = (pick) => bets.filter(b => b.market === id && b.pick === pick && settle(b, m).state === 'open').reduce((s, b) => s + b.stake, 0);
    const [x, y] = picks.map(k => on(k[0]));
    return { id, title, picks: [{ id: picks[0][0], label: picks[0][1], odds: price(p, x, y) }, { id: picks[1][0], label: picks[1][1], odds: price(1 - p, y, x) }] };
  };
  const sides = [['h', null], ['a', null]], line = String(c.line).replace('.', ',');
  const out = [make('win', 'Kdo vyhraje', sides, c.win)];
  if (minutesLeft(m, clock) > 0) {
    out.push(make('goal', n ? 'Kdo dá další gól' : 'Kdo dá první gól', sides, c.goal), make('out', 'Komu příště vyletí puk', sides, c.out));
    if (m.period === 1 && !m.breakAfter && n < c.line) out.push(make('total', 'Kolik padne gólů', [['o' + c.line, 'Víc než ' + line], ['u' + c.line, 'Míň než ' + line]], c.total));
  }
  return out;
}

// ---------- vyhodnocení ----------
// Poslední událost, kterou server znal při sázce. Co se stalo po ní a do konce
// čekání, viděl sázející dřív než appka, proto se vklad vrací.
export const lastSeen = (m) => Math.max(0, ...(m.events || []).filter(e => DECIDES.has(e.type)).map(e => e.t));

export function settle(b, m) {
  if (!m) return { state: 'void', why: 'Zápas se zrušil' };
  const events = m.events || [], from = b.at + DELAY;
  if (events.some(e => DECIDES.has(e.type) && e.t > b.seen && e.t <= from)) return { state: 'void', why: 'Něco se stalo hned po sázce' };
  const done = m.over || m.saved, is = (won) => ({ state: won ? 'won' : 'lost' }), none = { state: 'void', why: 'V zápase už se to nestalo' };
  if (b.market === 'win') {
    if (!done) return { state: 'open' };
    if (m.sh !== m.sa) return is((m.sh > m.sa ? 'h' : 'a') === b.pick);
    return m.saved ? { state: 'void', why: 'Zápas skončil remízou' } : { state: 'open' };
  }
  if (b.market === 'total') {
    const line = Number(b.pick.slice(1)), over = goals(m).length > line;
    return over || done ? is(over === (b.pick[0] === 'o')) : { state: 'open' };
  }
  const e = events.find(x => x.type === b.market && x.side && x.t > from);
  return e ? is(e.side === b.pick) : done ? none : { state: 'open' };
}

// ---------- zúčtování ----------
// match(id) vrátí zápas, nebo nic, když se zahodil.
export function accounts(players, bets, match) {
  const rows = players.map(p => ({ id: p.id, name: p.name, loans: p.loans, won: 0, lost: 0, open: 0, count: 0, bets: [] }));
  const by = new Map(rows.map(r => [r.id, r]));
  for (const b of bets) {
    const r = by.get(b.player); if (!r) continue;
    const s = settle(b, match(b.match)), win = Math.round(b.stake * b.odds) - b.stake;
    if (s.state === 'won') r.won += win; else if (s.state === 'lost') r.lost += b.stake; else if (s.state === 'open') r.open += b.stake;
    if (s.state !== 'void') r.count++;
    r.bets.push({ id: b.id, label: b.label, stake: b.stake, odds: b.odds, win: b.stake + win, at: b.at, ...s });
  }
  // Půjčka se do výsledku nepočítá: přijde na účet a na konci se zase odečte.
  for (const r of rows) { r.net = r.won - r.lost; r.balance = START + r.loans * LOAN + r.net - r.open; }
  return rows.sort((a, b) => b.net - a.net || b.count - a.count || a.name.localeCompare(b.name, 'cs'));
}
