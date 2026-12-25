// Pravidla sázení: kurzy, vyhodnocení a zúčtování. Nic se neukládá, všechno se
// dopočítá ze sázek a událostí zápasu. Vrácený gól tak sám opraví i výplaty.
import { FUN } from './public/js/fun.js';

export const START = 1000, LOAN = 1000, MIN = 10, DELAY = 3000, UNDO = 60000;
// Hezké kurzy místo setin. Zaokrouhluje se dolů, takže sázka na všechno nikdy jistě nevydělá.
const STEPS = [1.05, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2, 2.2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
// Kdo dřív: sázka na příští událost, u které se zapisuje tým.
const FIRST = { goal: 1, out: 1, ...Object.fromEntries(FUN.map(f => [f.type, 1])) };
// Stane se to ještě do konce zápasu? per: obvyklý počet za minutu, dokud nejsou vlastní data.
const AGAIN = [
  { type: 'post', per: 0.12, icon: 'zvonek', title: 'Zazvoní ještě tyčka' },
  { type: 'scrum', per: 0.06, icon: 'hokejky', title: 'Strhne se ještě šarvátka' },
  { type: 'injury', per: 0.06, icon: 'kriz', title: 'Zraní se ještě nějaká figurka' },
];
const RACE = [['goal', 'Gól'], ['save', 'Zákrok', 0.25], ['post', 'Tyčka', 0.12], ['scrum', 'Šarvátka', 0.06]];
const MORE = 20; // o kolik gólů víc jde tipnout v přesném výsledku
const SIDES = [{ id: 'h' }, { id: 'a' }], YES = [{ id: 'y', label: 'Ano' }, { id: 'n', label: 'Ne' }];
// Zábavné sázky. Kromě zápisu z hry je může režie rozhodnout i ručně.
export const FUNNY = [
  ...FUN.map(f => ({ id: f.type, icon: f.icon, title: f.title, picks: SIDES })),
  { id: 'out', icon: 'vystrel', title: 'Komu příště vyletí puk', picks: SIDES },
  { id: 'race', icon: 'vlajka', title: 'Co se stane dřív', picks: RACE.map(([id, label]) => ({ id, label })) },
  ...AGAIN.map(x => ({ id: 'again:' + x.type, icon: x.icon, title: x.title, picks: YES, type: x.type, per: x.per })),
];
export const CUSTOM = 'vlastni:'; // sázka, kterou vypsala režie
const WHOLE = new Set(['goal', 'soGoal', 'soMiss', 'soWin', 'end']); // mění kurz na celý zápas

// Góly ve hře podle skóre, aby platila i ruční oprava. Vítězný nájezd se nepočítá.
export function tally(m) {
  let h = m.sh || 0, a = m.sa || 0;
  if (h !== a && (m.so || (m.events || []).some(e => e.type === 'soWin'))) { if (h > a) h--; else a--; }
  return { h, a };
}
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
    if (h.manual) continue; // ručně dopsaný výsledek nemá zapsané góly
    const len = (h.periods || 1) * (h.periodMin || 5), { h: sh, a: sa } = tally(h);
    const H = get(h.homeId), A = get(h.awayId);
    H.min += len; H.f += sh; H.a += sa; A.min += len; A.f += sa; A.a += sh;
    min += len; sum += sh + sa;
  }
  const avg = sum / min / 2, H = get(m.homeId), A = get(m.awayId);
  const rate = (x, y) => clamp((x.f / x.min) * (y.a / y.min) / avg, avg / 5, avg * 5);
  return { h: rate(H, A), a: rate(A, H) };
}
export const minutesLeft = (m, clock = m.clock) => m.over ? 0 : Math.max(0, clock / 60);

// Hranice počtu gólů se drží celý zápas, proto vychází z celé hrací doby.
export function totalLine(m, history) {
  const r = rates(m, history);
  return Math.max(1, Math.round((r.h + r.a) * m.periodMin)) - 0.5;
}
// Jak často se něco zapisuje za minutu.
function pace(type, per, m, history) {
  const K = 15, all = [...history.filter(h => !h.manual), m];
  const min = all.reduce((s, x) => s + (x === m ? Math.max(0, x.periodMin - minutesLeft(m)) : (x.periods || 1) * (x.periodMin || 5)), 0);
  return (all.reduce((s, x) => s + (x.events || []).filter(e => e.type === type).length, 0) + per * K) / (min + K);
}
// Komu se to stává častěji.
function share(type, m, history) {
  const ids = [...history, m].flatMap(x => (x.events || []).filter(e => e.type === type && e.side).map(e => e.side === 'h' ? x.homeId : x.awayId));
  const h = ids.filter(id => id === m.homeId).length + 3, a = ids.filter(id => id === m.awayId).length + 3;
  return h / (h + a);
}
// Pravděpodobnosti stavů po čase left (v minutách).
function outcomes(r, left, each) {
  const H = poisson(r.h * left), A = poisson(r.a * left);
  H.forEach((x, i) => A.forEach((y, j) => each(x * y, i, j)));
}
// Peníze posouvají kurz, ale jen omezeně: jistou věc sázkami nikdo nepřevrátí.
function price(ps, stakes) {
  const sum = ps.reduce((a, b) => a + b, 0), all = stakes.reduce((a, b) => a + b, 0), avg = all / ps.length;
  const w = ps.map((p, i) => Math.max(p, 0.002) * Math.exp(1.8 * (stakes[i] - avg) / (5000 + all))), ws = w.reduce((a, b) => a + b, 0);
  return w.map(x => { const fair = ws / (x * Math.max(sum, 0.012)); return STEPS.findLast(s => s <= fair + 1e-9) || 0; });
}

// Na co se dá právě sázet. bets jsou sázky na tento zápas.
export function markets(m, history, bets, clock = m.clock, verdicts = []) {
  if (!m || m.over) return [];
  const r = rates(m, history), left = minutesLeft(m, clock), out = [];
  const { h, a } = tally(m), n = h + a, lead = m.sh - m.sa;
  const add = (group, icon, id, title, picks) => {
    const on = picks.map(k => bets.filter(b => b.market === id && b.pick === k[0] && settle(b, m, verdicts).state === 'open').reduce((s, b) => s + b.stake, 0));
    const odds = price(picks.map(k => k[2]), on);
    if (odds.some(o => !o)) return; // skoro jisté, nemá smysl vypisovat
    out.push({ id, group, icon, title, picks: picks.map((k, i) => ({ id: k[0], label: k[1], odds: odds[i] })) });
  };
  const sides = (p) => [['h', null, p], ['a', null, 1 - p]], yes = (p) => [['y', 'Ano', p], ['n', 'Ne', 1 - p]];

  let home = 0, tie = 0, far = 0, both = 0, over = 0; const line = totalLine(m, history);
  const score = Array.from({ length: MORE + 1 }, () => Array(MORE + 1).fill(0));
  outcomes(r, left, (p, i, j) => {
    const d = lead + i - j;
    if (d > 0) home += p; else if (d === 0) tie += p;
    if (Math.abs(d) >= 2) far += p;
    if (h + i > 0 && a + j > 0) both += p;
    if (n + i + j > line) over += p;
    if (i <= MORE && j <= MORE) score[i][j] += p;
  });
  add('zapas', 'pohar', 'win', 'Kdo vyhraje', sides(tie < 1 ? home / (1 - tie) : 0.5)); // při remíze se vklad vrací
  if (left <= 0) return out;
  const g = r.h / (r.h + r.a);
  add('goly', 'branka', 'goal', n ? 'Kdo dá další gól' : 'Kdo dá první gól', sides(g));
  add('goly', 'presypky', 'gp:' + m.period, 'Padne ještě gól', yes(1 - Math.exp(-(r.h + r.a) * left)));
  add('zapas', 'naskok', 'far', 'Vyhraje někdo o dva a víc', yes(far));
  if (n < line) { const l = String(line).replace('.', ','); add('goly', 'pocet', 'total', 'Kolik padne gólů', [['o' + line, 'Víc než ' + l, over], ['u' + line, 'Míň než ' + l, 1 - over]]); }
  if (!h || !a) add('goly', 'oba', 'both', 'Dají gól oba týmy', yes(both));
  // Přesný výsledek si host zadá sám, proto se posílají kurzy na všechny dosažitelné.
  const tips = new Map(); for (const b of bets) if (b.market === 'score' && settle(b, m, verdicts).state === 'open') tips.set(b.pick, (tips.get(b.pick) || 0) + b.stake);
  const grid = score.map((row, i) => row.map((p, j) => price([p, Math.max(0, 1 - p)], [tips.get((m.sh + i) + '-' + (m.sa + j)) || 0, 0])[0]));
  if (grid.every(row => row.every(o => o))) out.push({ id: 'score', group: 'goly', icon: 'terc', title: 'Jak to skončí', picks: [], from: [m.sh, m.sa], odds: grid });

  const race = RACE.map(([type, , per]) => type === 'goal' ? r.h + r.a : pace(type, per, m, history)), sum = race.reduce((x, y) => x + y, 0);
  for (const k of FUNNY) {
    const p = k.id === 'race' ? race.map(x => x / sum) : (x => [x, 1 - x])(k.type ? 1 - Math.exp(-pace(k.type, k.per, m, history) * left) : share(k.id, m, history));
    add('sranda', k.icon, k.id, k.title, k.picks.map((x, i) => [x.id, x.label, p[i]]));
  }
  return out;
}

// Vlastní sázka začíná s kurzem podle počtu možností, dál ho posouvají peníze.
export function customMarket(c, bets) {
  const odds = price(c.picks.map(() => 1 / c.picks.length), c.picks.map(p => bets.filter(b => b.market === CUSTOM + c.id && b.pick === p.id).reduce((s, b) => s + b.stake, 0)));
  return { id: CUSTOM + c.id, group: 'sranda', icon: 'hvezda', title: c.title, picks: c.picks.map((p, i) => ({ ...p, odds: odds[i] || 1.05 })) };
}

// ---------- vyhodnocení ----------
// Poslední událost, kterou server znal při sázce. Co se stalo po ní a do konce
// čekání, viděl sázející dřív než appka, proto se vklad vrací.
export const lastSeen = (m) => Math.max(0, ...(m.events || []).map(e => e.t));

// Ruční rozhodnutí platí pro sázky podané před ním, které do té doby nerozhodla sama hra.
export function settle(b, m, verdicts = []) {
  const v = verdicts.find(x => x.match === b.match && x.market === b.market && x.at > b.at), custom = b.market.startsWith(CUSTOM);
  if (!v) return custom ? { state: 'open' } : auto(b, m);
  if (!custom) {
    if (!m) return auto(b, m);
    const before = auto(b, { ...m, over: false, saved: false, events: (m.events || []).filter(e => e.t <= v.at) });
    if (before.state !== 'open') return before;
  }
  if (!v.pick) return { state: 'void', why: 'vklady vrátila režie', by: v.id };
  if (v.at <= b.at + DELAY) return { state: 'void', why: 'rozhodlo se hned po sázce', by: v.id };
  return { state: v.pick === b.pick ? 'won' : 'lost', by: v.id };
}
// Mění tahle událost šance sázky?
function touches(market) {
  const [kind, arg] = market.split(':'), own = kind === 'race' ? RACE.map(r => r[0]) : kind === 'again' ? [arg] : [kind], third = kind === 'pw' || kind === 'gp';
  return (e) => WHOLE.has(e.type) || own.includes(e.type) || (third && e.type === 'period');
}
// Kolik ms ještě jde nechtěnou sázku zrušit. Jen dokud se nic nezměnilo, jinak by šlo utéct z prohrávané.
// Hodiny smí mezitím ujít jen tolik, kolik trvá pojistka: do té doby se vklad vrací tak jako tak.
export function undoLeft(b, m, verdicts, now, clock = m && m.clock) {
  if (settle(b, m, verdicts).state !== 'open') return 0;
  if (m && (b.clock == null || !(b.clock - clock <= DELAY / 1000))) return 0;
  if (m && (m.events || []).some(e => e.t > b.seen && touches(b.market)(e))) return 0;
  return Math.max(0, b.at + UNDO - now);
}
function auto(b, m) {
  if (!m) return { state: 'void', why: 'zápas se zrušil' };
  const [kind, arg] = b.market.split(':'), events = m.events || [], from = b.at + DELAY;
  const matters = touches(b.market);
  if (events.some(e => matters(e) && e.t > b.seen && e.t <= from)) return { state: 'void', why: 'něco se stalo hned po sázce' };
  const open = { state: 'open' }, is = (won) => ({ state: won ? 'won' : 'lost' }), none = { state: 'void', why: 'v zápase už se to nestalo', undecided: true };
  // Remíza v play-off se ještě prodlužuje, konec hrací doby tam nic nerozhodne.
  const tied = m.sh === m.sa, done = m.saved || (m.over && !(tied && m.tag && m.tag !== 'Skupina')), yes = b.pick === 'y', next = (f) => events.find(e => e.t > from && f(e));
  // Výsledek platí, až když je zápas rozhodnutý. Remíza platí po uložení, sázku na vítěze vrací.
  const known = done && (!tied || m.saved);
  const final = (f) => !known ? open : tied ? { state: 'void', why: 'zápas skončil remízou' } : is(f());
  if (FIRST[kind]) { const e = next(x => x.type === kind && x.side); return e ? is(e.side === b.pick) : done ? none : open; }
  switch (kind) {
    case 'win': return final(() => (m.sh > m.sa ? 'h' : 'a') === b.pick);
    case 'far': return known ? is((Math.abs(m.sh - m.sa) >= 2) === yes) : open;
    case 'score': return known ? is(`${m.sh}-${m.sa}` === b.pick) : open;
    case 'so': /* už se nevypisuje, platí pro dřívější sázky */ return events.some(e => e.type === 'soStart') ? is(yes) : final(() => !yes);
    case 'total': { const t = tally(m), over = t.h + t.a > Number(b.pick.slice(1)); return over || done ? is(over === (b.pick[0] === 'o')) : open; }
    case 'both': { const t = tally(m), all = t.h > 0 && t.a > 0; return all || done ? is(all === yes) : open; }
    case 'race': { const e = next(x => RACE.some(r => r[0] === x.type)); return e ? is(e.type === b.pick) : done ? none : open; }
    case 'again': { const e = next(x => x.type === arg); return e || done ? is(!!e === yes) : open; }
    case 'gp': case 'pw': { // pw už se nevypisuje, platí pro zápasy hrané na třetiny
      const p = Number(arg), ended = done || m.period > p || (m.period === p && m.breakAfter);
      if (kind === 'gp') { const e = next(x => x.type === 'goal' && x.period === p); return e || ended ? is(!!e === yes) : open; }
      if (!ended) return open;
      const d = events.filter(e => e.type === 'goal' && e.period === p).reduce((s, e) => s + (e.side === 'h' ? 1 : -1), 0);
      return is((d > 0 ? 'h' : d < 0 ? 'a' : 'x') === b.pick);
    }
  }
  return none;
}

// ---------- zúčtování ----------
// match(id) vrátí zápas, nebo nic, když se zahodil.
export function accounts(players, bets, match, verdicts = []) {
  const rows = players.map(p => ({ id: p.id, name: p.name, loans: p.loans, won: 0, lost: 0, open: 0, count: 0, bets: [] }));
  const by = new Map(rows.map(r => [r.id, r]));
  for (const b of bets) {
    const r = by.get(b.player); if (!r) continue;
    const s = settle(b, match(b.match), verdicts), win = Math.round(b.stake * b.odds) - b.stake;
    if (s.state === 'won') r.won += win; else if (s.state === 'lost') r.lost += b.stake; else if (s.state === 'open') r.open += b.stake;
    if (s.state !== 'void') r.count++;
    r.bets.push({ id: b.id, match: b.match, market: b.market, label: b.label, stake: b.stake, odds: b.odds, win: b.stake + win, at: b.at, ...s });
  }
  // Půjčka se do výsledku nepočítá: přijde na účet a na konci se zase odečte.
  for (const r of rows) {
    r.net = r.won - r.lost; r.balance = START + r.loans * LOAN + r.net - r.open;
    // Další VrbCoiny jsou pro toho, komu došly, ne pro toho, kdo je má vsazené na tenhle zápas.
    // Vlastní sázka režie může viset celý večer, na tu se nečeká.
    r.waits = r.balance < MIN && r.bets.some(b => b.state === 'open' && b.match);
    r.broke = r.balance < MIN && !r.waits;
  }
  return rows.sort((a, b) => b.net - a.net || b.count - a.count || a.name.localeCompare(b.name, 'cs'));
}
