// Refrény do přerušení hry: video na YouTube a sekunda, od které hrát.
// Časy jsou odhad podle nejpřehrávanější části videa, v Médiích jdou upravit.
export const HITS = [
  ['tknsoxpQ-Kw', 50, 'Kabát – Pohoda'], ['7yXbT9W20-8', 42, 'Kabát – Colorado'], ['vaEERbPpIX0', 35, 'Lucie – Černí andělé'],
  ['_eJ5zPWNvcU', 68, 'Michal David – Decibely lásky'], ['g3peTPD7aZI', 47, 'Michal David – Nonstop'], ['Amj7SzpU4UU', 40, 'Maxim Turbulenc – Jede jede mašinka'],
  ['jtrn_bcRm7Y', 31, 'Chinaski – Každý ráno'], ['qCmRga2fIy0', 110, 'Ivan Mládek – Jožin z bažin'],
  ['-tJYN-eG1zk', 20, 'Queen – We Will Rock You'], ['v2AC41dglnM', 30, 'AC/DC – Thunderstruck'], ['0J2QdDbelmY', 21, 'The White Stripes – Seven Nation Army'],
  ['btPJPFnesV4', 75, 'Survivor – Eye of the Tiger'], ['z5LW07FTJbI', 133, 'Zombie Nation – Kernkraft 400'], ['CS9OO0S5w2k', 33, 'Village People – Y.M.C.A.'],
  ['4F_RCWVoL4s', 52, 'Neil Diamond – Sweet Caroline'], ['CmhNw9ohGq8', 149, 'DJ Ötzi – Hey Baby'], ['mOYZaiDZ7BM', 20, 'Rednex – Cotton Eye Joe'],
  ['SSbBvKaM6sk', 20, 'Blur – Song 2'], ['SwYN7mTi6HM', 135, 'Van Halen – Jump'], ['9jK-NcRmVcw', 102, 'Europe – The Final Countdown'],
  ['HAiHEQblKeQ', 26, 'Bellini – Samba de Janeiro'], ['p3l7fgvrEKM', 45, 'Gala – Freed from Desire'], ['zWaymcVmJ-A', 35, 'Los del Río – Macarena'],
  ['LaTGrV58wec', 21, 'C+C Music Factory – Gonna Make You Sweat'], ['pATX-lV0VFk', 46, 'Opus – Live Is Life'], ['vuo8kD5zF5I', 51, 'Reel 2 Real – I Like to Move It'],
  ['KQ6zr6kCPj8', 215, 'LMFAO – Party Rock Anthem'], ['4xmckWVPRaI', 53, 'Twisted Sister – We’re Not Gonna Take It'],
].map(([video, from, name]) => ({ video, from, name }));

const CUT = 25; // délka, kterou dávaly dřívější verze, když ji nikdo neurčil

// První verze sady začínala o 4 s dřív. Posune jen začátky, které nikdo neměnil.
// Písně, ze kterých si tým vybírá gólovou. tracks je hudba z databáze, builtin vestavěné skladby.
export function songGroups(tracks, cuts, builtin) {
  const yt = (video, name, cut) => ({ video, name, cut });
  const mine = tracks.map(t => t.yt ? yt(t.yt, t.name, cuts[t.yt]) : { track: t.id, name: t.name });
  return [
    { id: 'hity', label: 'Stadionové hity', songs: HITS.map(h => yt(h.video, h.name, cuts[h.video] || { from: h.from })) },
    { id: 'moje', label: 'Moje hudba', songs: mine.filter(s => !HITS.some(h => h.video === s.video)) },
    { id: 'vestavene', label: 'Vestavěné', songs: builtin.map(t => ({ track: t.id, name: t.name })) },
  ].filter(g => g.songs.length);
}
export const HITS_VERSION = 4;
// Dřív se refrén po 25 s utnul. Teď hraje do konce písničky, jen vlastní délka zůstává.
export const toEnd = (cut) => cut && cut.len === CUT ? { from: cut.from } : cut;
export function moveCuts(cuts) {
  const out = { ...cuts };
  for (const { video, from } of HITS) { const c = out[video]; if (c && c.from === from - 4 && c.len === CUT) out[video] = { from, len: CUT }; }
  return out;
}

// Smazání turnaje dřív vzalo i časy refrénů, písničky ale zůstaly a hrály od začátku.
// Doplní je jen tehdy, když chybí všechny. Jednu písničku mohla nechat celou režie schválně.
export function fillCuts(cuts, videos) {
  const mine = HITS.filter(h => videos.includes(h.video));
  if (mine.some(h => cuts[h.video])) return cuts;
  return { ...cuts, ...Object.fromEntries(mine.map(h => [h.video, { from: h.from }])) };
}

// "1:05" nebo "65" → 65, jinak null
export function seconds(text) {
  const m = /^(?:(\d{1,3}):)?(\d{1,4})$/.exec(String(text).trim());
  return m && !(m[1] && m[2] > 59) ? (m[1] || 0) * 60 + +m[2] : null;
}
export const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
