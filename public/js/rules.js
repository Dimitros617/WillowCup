// Pravidla turnaje bez závislosti na prohlížeči – testuje je test/rules.test.mjs.

export function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// Ruční zásahy režie do turnaje:
//   fix   { idTýmu: { z, v, r, p, gf, ga, b } } – o kolik se liší od výsledků zápasů,
//   order [idTýmu, …] – ruční pořadí tabulky, bez něj se řadí podle bodů,
//   slots { fáze: { homeId, awayId } } – ruční nasazení do pavouka.
export const COLS = ['z', 'v', 'r', 'p', 'gf', 'ga', 'b'];
// Přičte opravu k dřívějším, nuly zahodí.
export function addFix(fix = {}, id, diff) {
  const row = { ...fix[id] }, out = { ...fix };
  for (const k of COLS) { const n = Math.trunc(Number(diff && diff[k]) || 0); if (n) row[k] = Math.max(-999, Math.min(999, (row[k] || 0) + n)); if (!row[k]) delete row[k]; }
  if (Object.keys(row).length) out[id] = row; else delete out[id];
  return out;
}

// Tabulka skupiny: výhra 2 body, remíza 1. Play-off zápasy se nepočítají.
export function standings(teams, history, { fix = {}, order } = {}) {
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
  rows.sort((a, b) => b.b - a.b || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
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
