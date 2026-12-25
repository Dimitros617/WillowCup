// Výběr další skladby: stejná se vrátí nejdřív po pěti jiných.
export const GAP = 5;
// recent: naposledy hrané skladby, nejnovější první. Když je skladeb málo, rozestup se zkrátí.
export function pick(tracks, recent, random = Math.random) {
  if (!tracks.length) return null;
  const known = recent.filter(id => tracks.some(t => t.id === id));
  const hold = new Set(known.slice(0, Math.min(GAP, tracks.length - 1)));
  const pool = tracks.filter(t => !hold.has(t.id));
  return pool[Math.floor(random() * pool.length)];
}
export const played = (recent, id) => [id, ...recent.filter(x => x !== id)].slice(0, GAP);
