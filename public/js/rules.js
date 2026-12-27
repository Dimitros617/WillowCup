// Pravidla turnaje bez závislosti na prohlížeči – testuje je test/rules.test.mjs.

export function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// Ruční zásahy režie do turnaje:
//   fix   { idTýmu: { z, v, r, p, gf, ga, b } } – o kolik se liší od výsledků zápasů,
//   order [idTýmu, …] – ruční pořadí tabulky, bez něj se řadí podle bodů,
//   slots { fáze: { homeId, awayId } } – ruční nasazení do pavouka,
//   groups { idTýmu: 'A' | 'B' } – rozdělení do dvou skupin, bez něj hraje každý s každým.
export const COLS = ['z', 'v', 'r', 'p', 'gf', 'ga', 'b'];
// Přičte opravu k dřívějším, nuly zahodí.
export function addFix(fix = {}, id, diff) {
  const row = { ...fix[id] }, out = { ...fix };
  for (const k of COLS) { const n = Math.trunc(Number(diff && diff[k]) || 0); if (n) row[k] = Math.max(-999, Math.min(999, (row[k] || 0) + n)); if (!row[k]) delete row[k]; }
  if (Object.keys(row).length) out[id] = row; else delete out[id];
  return out;
}

// Rozdělení týmů do skupin: [ids] nebo [idsA, idsB]. Tým přidaný až po losu jde do menší skupiny.
export function split(teams, { groups } = {}) {
  const ids = teams.map(t => t.id); if (!groups) return [ids];
  const out = [ids.filter(id => groups[id] === 'A'), ids.filter(id => groups[id] === 'B')];
  for (const id of ids) if (groups[id] !== 'A' && groups[id] !== 'B') out[out[1].length < out[0].length ? 1 : 0].push(id);
  return out[0].length && out[1].length ? out : [ids];
}
// Ve které skupině se zápas hraje, null mimo skupiny nebo mezi nimi.
export function groupOf(parts, g) {
  const i = parts.length > 1 && g.tag === 'Skupina' ? parts.findIndex(p => p.includes(g.homeId) && p.includes(g.awayId)) : -1;
  return i < 0 ? null : 'AB'[i];
}
// Los: zamíchané týmy jdou střídavě do A a B.
export function draw(teams, random = Math.random) {
  const ids = teams.map(t => t.id);
  for (let i = ids.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [ids[i], ids[k]] = [ids[k], ids[i]]; }
  return ids.map((id, i) => ({ id, group: 'AB'[i % 2] }));
}
// Tabulky po skupinách, bez rozdělení jedna. Zápas mezi skupinami se do nich nepočítá.
export function tables(teams, history, manual = {}) {
  const parts = split(teams, manual);
  return parts.map((ids, i) => {
    const own = teams.filter(t => ids.includes(t.id));
    return { name: parts.length > 1 ? 'AB'[i] : null, rows: oneTable(own, history, manual) };
  });
}
// Společné pořadí. U dvou skupin nejdřív oba první, pak oba druzí a tak dál.
export function standings(teams, history, manual = {}) {
  const all = tables(teams, history, manual); if (all.length === 1) return all[0].rows;
  return all.flatMap(t => t.rows.map((r, i) => ({ r, i }))).sort((x, y) => x.i - y.i || better(x.r, y.r)).map(x => x.r);
}
const better = (a, b) => b.b - a.b || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf;

// Tabulka skupiny: výhra 2 body, remíza 1. Play-off zápasy se nepočítají.
function oneTable(teams, history, { fix = {}, order } = {}) {
  const t = {};
  teams.forEach(x => { t[x.id] = { id: x.id, name: x.name, color: x.color, logo: x.logo, z: 0, v: 0, r: 0, p: 0, gf: 0, ga: 0, b: 0 }; });
  history.filter(h => h.tag === 'Skupina').forEach(h => {
    const A = t[h.homeId], B = t[h.awayId]; if (!A || !B) return;
    A.z++; B.z++; A.gf += h.sh; A.ga += h.sa; B.gf += h.sa; B.ga += h.sh;
    if (h.sh > h.sa) { A.v++; A.b += 2; B.p++; }
    else if (h.sh < h.sa) { B.v++; B.b += 2; A.p++; }
    else { A.r++; B.r++; A.b++; B.b++; }
  });
  const rows = Object.values(t);
  for (const r of rows) if (fix[r.id]) for (const k of COLS) r[k] += fix[r.id][k] || 0;
  rows.sort(better);
  if (!order) return rows;
  // Tým přidaný až po ručním seřazení jde na konec.
  const at = (r) => { const i = order.indexOf(r.id); return i < 0 ? order.length : i; };
  return rows.sort((a, b) => at(a) - at(b));
}

// Stupně vítězů, id týmů od prvního. Rozhoduje finále, bez něj tabulka skupiny.
export function podium(teams, history, manual = {}) {
  const last = (tag) => { const h = [...history].reverse().find(x => x.tag === tag); return h && h.sh !== h.sa ? (h.sh > h.sa ? [h.homeId, h.awayId] : [h.awayId, h.homeId]) : null; };
  const table = standings(teams, history, manual).filter(t => t.z || t.b || manual.order).map(t => t.id), final = last('Finále');
  if (!final) return table.slice(0, 3);
  const bronze = last('O 3. místo'), third = bronze ? bronze[0] : table.find(id => !final.includes(id));
  return [...final, ...(third && !final.includes(third) ? [third] : [])];
}

// Pavouk play-off. Do finále a o 3. místo se týmy doplní podle semifinále, ruční nasazení má přednost.
export function bracket(history, live, slots = {}) {
  const find = (tag) => {
    const m = live && live.tag === tag ? live : [...history].reverse().find(x => x.tag === tag);
    if (!m) return { tag, state: 'wait', homeId: null, awayId: null, win: null };
    return { tag, state: m === live ? 'live' : 'done', match: m, homeId: m.homeId, awayId: m.awayId, win: m === live || m.sh === m.sa ? null : m.sh > m.sa ? 'h' : 'a' };
  };
  const [s1, s2, bronze, final] = ['Semifinále 1', 'Semifinále 2', 'O 3. místo', 'Finále'].map(find);
  const side = (s, won) => s.win ? ((s.win === 'h') === won ? s.homeId : s.awayId) : null;
  for (const [g, won] of [[final, true], [bronze, false]]) if (g.state === 'wait') { g.homeId = side(s1, won); g.awayId = side(s2, won); }
  for (const g of [s1, s2, bronze, final]) if (g.state === 'wait' && slots[g.tag]) { g.homeId = slots[g.tag].homeId || g.homeId; g.awayId = slots[g.tag].awayId || g.awayId; }
  return [s1, s2, bronze, final];
}

// Pořadí zbývajících zápasů, ve skupině každý s každým jednou. Přednost má dvojice, která nehrála
// v minulém zápase, pak ta s nejmíň zápasy a nejdelší pauzou. Domácí je ten, kdo jím byl míň.
// Zápas v menší skupině váží víc, aby obě skupiny skončily zhruba zároveň.
function groupOrder(parts, played) {
  const n = {}, left = [];
  parts.forEach((ids, i) => ids.forEach(id => { n[id] = { games: 0, home: 0, last: -1, w: parts.length > 1 ? Math.max(1, parts[1 - i].length - 1) : 1 }; }));
  let at = 0;
  const play = (h, a) => { for (const t of [n[h], n[a]]) if (t) { t.games += t.w; t.last = at; } if (n[h]) n[h].home++; at++; };
  const same = (g, a, b) => (g.homeId === a && g.awayId === b) || (g.homeId === b && g.awayId === a);
  for (const g of played) play(g.homeId, g.awayId);
  for (const ids of parts) ids.forEach((a, i) => ids.slice(i + 1).forEach(b => { if (!played.some(g => same(g, a, b))) left.push([a, b]); }));
  const out = [];
  while (left.length) {
    const rank = ([a, b]) => { const A = n[a], B = n[b], last = Math.max(A.last, B.last); return [at > 0 && last === at - 1 ? 1 : 0, A.games + B.games, last, A.last + B.last]; };
    let best = 0, r = rank(left[0]);
    for (let i = 1; i < left.length; i++) { const x = rank(left[i]), d = x.findIndex((v, k) => v !== r[k]); if (d >= 0 && x[d] < r[d]) { best = i; r = x; } }
    const [a, b] = left.splice(best, 1)[0], [homeId, awayId] = n[b].home < n[a].home ? [b, a] : [a, b];
    play(homeId, awayId); out.push({ tag: 'Skupina', homeId, awayId });
  }
  return out;
}

// Kdo hraje semifinále: [domácí 1, hosté 1, domácí 2, hosté 2]. Z jedné skupiny 1. se 4. a 2. s 3.,
// ze dvou skupin vítěz jedné s druhým z té druhé.
export function semifinalists(teams, history, manual) {
  const [a, b] = tables(teams, history, manual).map(t => t.rows.map(r => r.id));
  return b ? [a[0], b[1], b[0], a[1]] : [a[0], a[3], a[1], a[2]];
}

// Kolik času zabere jeden zápas i s výměnou týmů, v ms. Podle posledních zápasů, dlouhé přestávky
// medián nezkreslí. Dokud se nehrálo, délka zápasu a pět minut k tomu.
export function matchPace(history, min) {
  const h = history.filter(x => !x.manual && x.date), gaps = h.slice(1).map((x, i) => x.date - h[i].date).filter(d => d > 60000 && d < 3600000).slice(-9).sort((a, b) => a - b);
  return gaps.length >= 3 ? gaps[Math.floor(gaps.length / 2)] : ((Number(min) || 5) + 5) * 60000;
}
// Počet zápasů celého turnaje s play-off.
export const gameCount = (sizes) => { const n = sizes.reduce((s, x) => s + x, 0); return sizes.reduce((s, x) => s + x * (x - 1) / 2, 0) + (n > 3 ? 4 : n > 1 ? 1 : 0); };

// Rozpis turnaje. Nikde se neukládá, vždy se spočítá z týmů a odehraných zápasů.
// Po skupině: od čtyř týmů semifinále, o 3. místo a finále, jinak rovnou finále prvních dvou.
export function schedule(teams, history, live, manual = {}) {
  const ids = teams.map(t => t.id), all = live ? [...history, live] : history, parts = split(teams, manual), two = parts.length > 1;
  const count = parts.reduce((s, p) => s + p.length * (p.length - 1) / 2, 0);
  const semi = ['Semifinále 1', 'Semifinále 2'], played = (tag) => all.some(g => g.tag === tag), own = manual.slots || {};
  const started = [...semi, 'O 3. místo', 'Finále'].some(played);
  const group = started ? [] : groupOrder(parts, all.filter(g => g.tag === 'Skupina'));
  const groupDone = started || (ids.length > 1 && !group.length && !live);
  const four = ids.length > 3 || semi.some(played), table = standings(teams, history, manual).map(t => t.id), slots = { ...own };
  if (groupDone && four) {
    // Kdo už v semifinále je (odehrál ho, nebo ho nasadila režie), nesmí se nasadit podruhé.
    const now = semi.map(tag => { const g = live && live.tag === tag ? live : history.findLast(x => x.tag === tag); return { homeId: null, awayId: null, ...(g ? { homeId: g.homeId, awayId: g.awayId } : own[tag]) }; });
    const used = new Set(now.flatMap(g => [g.homeId, g.awayId]).filter(Boolean));
    const best = semifinalists(teams, history, manual);
    [[0, 'homeId'], [0, 'awayId'], [1, 'homeId'], [1, 'awayId']].forEach(([s, side], place) => {
      if (now[s][side]) return;
      const id = best[place] && !used.has(best[place]) ? best[place] : table.find(x => !used.has(x));
      if (id) { now[s][side] = id; used.add(id); }
    });
    semi.forEach((tag, i) => { slots[tag] = now[i]; });
  } else if (groupDone) {
    const f = own['Finále'] || {}, pick = (not) => table.find(id => id !== not) || null, homeId = f.homeId || pick(f.awayId);
    slots['Finále'] = { homeId, awayId: f.awayId || pick(homeId) };
  }
  const from = two ? ['1. ze skupiny A', '2. ze skupiny B', '1. ze skupiny B', '2. ze skupiny A'] : ['1. ze skupiny', '4. ze skupiny', '2. ze skupiny', '3. ze skupiny'];
  const hints = four ? { 'Semifinále 1': from.slice(0, 2), 'Semifinále 2': from.slice(2), 'O 3. místo': ['Poražený ze semifinále 1', 'Poražený ze semifinále 2'], 'Finále': ['Vítěz semifinále 1', 'Vítěz semifinále 2'] } : { 'Finále': ['1. ze skupiny', '2. ze skupiny'] };
  const over = history.some(g => g.tag === 'Finále');
  const cup = over || ids.length < 2 ? [] : bracket(history, live, slots).filter(g => g.state === 'wait' && hints[g.tag]).map(({ tag, homeId, awayId }) => ({ tag, homeId, awayId, homeHint: hints[tag][0], awayHint: hints[tag][1] }));
  const games = [...group, ...cup];
  // Celý program i s odehranými zápasy, jak šly za sebou.
  const program = [...all.filter(g => g.tag === 'Skupina' || hints[g.tag]).map(g => ({ tag: g.tag, homeId: g.homeId, awayId: g.awayId, match: g, live: g === live })), ...games].map((g, i) => ({ ...g, group: groupOf(parts, g), n: i + 1 }));
  return { games, program, next: games.find(g => g.homeId && g.awayId && g.homeId !== g.awayId) || null, slots, over, total: count, left: group.length };
}

// Opravený zápas: po výměně týmů patří góly a další zápisy těm novým. name(id) vrací jméno týmu.
export function correct(m, patch, name) {
  const out = { ...m, ...patch };
  out.events = (m.events || []).map(e => {
    const k = e.side === 'h' ? 'homeId' : e.side === 'a' ? 'awayId' : null;
    if (!k || m[k] === out[k]) return e;
    const old = e.teamName || name(m[k]), now = name(out[k]);
    return { ...e, teamId: out[k], teamName: now, label: String(e.label).replace(old, () => now) };
  });
  return out;
}

export function playerStats(teams, history, match) {
  const s = {};
  teams.forEach(x => { s[x.id] = { name: x.name, color: x.color, logo: x.logo, z: 0, v: 0, g: 0 }; });
  history.forEach(h => {
    if (s[h.homeId]) { s[h.homeId].z++; s[h.homeId].g += h.sh; if (h.sh > h.sa) s[h.homeId].v++; }
    if (s[h.awayId]) { s[h.awayId].z++; s[h.awayId].g += h.sa; if (h.sa > h.sh) s[h.awayId].v++; }
  });
  if (match) {
    if (s[match.homeId]) s[match.homeId].g += match.sh;
    if (s[match.awayId]) s[match.awayId].g += match.sa;
  }
  return Object.values(s).sort((a, b) => b.g - a.g);
}

// Nájezdy: nejdřív po stejném počtu pokusů, minimálně třech.
export function soWinner(so) {
  if (!so || so.h.length !== so.a.length || so.h.length < 3) return null;
  const hs = so.h.filter(Boolean).length, as = so.a.filter(Boolean).length;
  if (hs === as) return null;
  return hs > as ? 'h' : 'a';
}
