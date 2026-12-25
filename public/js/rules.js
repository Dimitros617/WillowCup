// Pravidla turnaje bez závislosti na prohlížeči – testuje je test/rules.test.mjs.

export function fmtClock(s) {
  s = Math.max(0, Math.ceil(s));
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}

// Tabulka skupiny: výhra 2 body, remíza 1. Play-off zápasy se nepočítají.
export function standings(teams, history) {
  const t = {};
  teams.forEach(x => { t[x.id] = { id: x.id, name: x.name, color: x.color, logo: x.logo, z: 0, v: 0, r: 0, p: 0, gf: 0, ga: 0, b: 0 }; });
  history.filter(h => h.tag === 'Skupina').forEach(h => {
    const A = t[h.homeId], B = t[h.awayId]; if (!A || !B) return;
    A.z++; B.z++; A.gf += h.sh; A.ga += h.sa; B.gf += h.sa; B.ga += h.sh;
    if (h.sh > h.sa) { A.v++; A.b += 2; B.p++; }
    else if (h.sh < h.sa) { B.v++; B.b += 2; A.p++; }
    else { A.r++; B.r++; A.b++; B.b++; }
  });
  return Object.values(t).sort((a, b) => b.b - a.b || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
}

// Stupně vítězů, id týmů od prvního. Rozhoduje finále, bez něj tabulka skupiny.
export function podium(teams, history) {
  const last = (tag) => { const h = [...history].reverse().find(x => x.tag === tag); return h && h.sh !== h.sa ? (h.sh > h.sa ? [h.homeId, h.awayId] : [h.awayId, h.homeId]) : null; };
  const table = standings(teams, history).filter(t => t.z).map(t => t.id), final = last('Finále');
  if (!final) return table.slice(0, 3);
  const bronze = last('O 3. místo'), third = bronze ? bronze[0] : table.find(id => !final.includes(id));
  return [...final, ...(third && !final.includes(third) ? [third] : [])];
}

// Pavouk play-off. Do finále a o 3. místo se týmy doplní podle semifinále.
export function bracket(history, live) {
  const find = (tag) => {
    const m = live && live.tag === tag ? live : [...history].reverse().find(x => x.tag === tag);
    if (!m) return { tag, state: 'wait', homeId: null, awayId: null, win: null };
    return { tag, state: m === live ? 'live' : 'done', match: m, homeId: m.homeId, awayId: m.awayId, win: m === live || m.sh === m.sa ? null : m.sh > m.sa ? 'h' : 'a' };
  };
  const [s1, s2, bronze, final] = ['Semifinále 1', 'Semifinále 2', 'O 3. místo', 'Finále'].map(find);
  const side = (s, won) => s.win ? ((s.win === 'h') === won ? s.homeId : s.awayId) : null;
  for (const [g, won] of [[final, true], [bronze, false]]) if (g.state === 'wait') { g.homeId = side(s1, won); g.awayId = side(s2, won); }
  return [s1, s2, bronze, final];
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
