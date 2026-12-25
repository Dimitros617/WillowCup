// Refrény do přerušení hry: video na YouTube a sekunda, od které hrát.
// Časy jsou odhad podle nejpřehrávanější části videa, v Médiích jdou upravit.
export const HITS = [
  ['tknsoxpQ-Kw', 46, 'Kabát – Pohoda'], ['7yXbT9W20-8', 38, 'Kabát – Colorado'], ['vaEERbPpIX0', 31, 'Lucie – Černí andělé'],
  ['_eJ5zPWNvcU', 64, 'Michal David – Decibely lásky'], ['g3peTPD7aZI', 43, 'Michal David – Nonstop'], ['Amj7SzpU4UU', 36, 'Maxim Turbulenc – Jede jede mašinka'],
  ['jtrn_bcRm7Y', 27, 'Chinaski – Každý ráno'], ['qCmRga2fIy0', 106, 'Ivan Mládek – Jožin z bažin'],
  ['-tJYN-eG1zk', 16, 'Queen – We Will Rock You'], ['v2AC41dglnM', 26, 'AC/DC – Thunderstruck'], ['0J2QdDbelmY', 17, 'The White Stripes – Seven Nation Army'],
  ['btPJPFnesV4', 71, 'Survivor – Eye of the Tiger'], ['z5LW07FTJbI', 129, 'Zombie Nation – Kernkraft 400'], ['CS9OO0S5w2k', 29, 'Village People – Y.M.C.A.'],
  ['4F_RCWVoL4s', 48, 'Neil Diamond – Sweet Caroline'], ['CmhNw9ohGq8', 145, 'DJ Ötzi – Hey Baby'], ['mOYZaiDZ7BM', 16, 'Rednex – Cotton Eye Joe'],
  ['SSbBvKaM6sk', 16, 'Blur – Song 2'], ['SwYN7mTi6HM', 131, 'Van Halen – Jump'], ['9jK-NcRmVcw', 98, 'Europe – The Final Countdown'],
  ['HAiHEQblKeQ', 22, 'Bellini – Samba de Janeiro'], ['p3l7fgvrEKM', 41, 'Gala – Freed from Desire'], ['zWaymcVmJ-A', 31, 'Los del Río – Macarena'],
  ['LaTGrV58wec', 17, 'C+C Music Factory – Gonna Make You Sweat'], ['pATX-lV0VFk', 42, 'Opus – Live Is Life'], ['vuo8kD5zF5I', 47, 'Reel 2 Real – I Like to Move It'],
  ['KQ6zr6kCPj8', 211, 'LMFAO – Party Rock Anthem'], ['4xmckWVPRaI', 49, 'Twisted Sister – We’re Not Gonna Take It'],
].map(([video, from, name]) => ({ video, from, name }));

export const CUT = 25; // sekund, když délku nikdo neurčil

// "1:05" nebo "65" → 65, jinak null
export function seconds(text) {
  const m = /^(?:(\d{1,3}):)?(\d{1,4})$/.exec(String(text).trim());
  return m && !(m[1] && m[2] > 59) ? (m[1] || 0) * 60 + +m[2] : null;
}
export const clock = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
