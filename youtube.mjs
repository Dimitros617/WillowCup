// Názvy videí z YouTube. Samotné video se nestahuje, hraje ho přehrávač YouTube.
const ID = /^[\w-]{11}$/;

// Čas z odkazu: 65, 65s nebo 1m5s.
function start(u) {
  const m = /^(?:(\d{1,3})m)?(?:(\d{1,5})s?)?$/.exec(u.searchParams.get('t') || u.searchParams.get('start') || '');
  return m ? (m[1] || 0) * 60 + +(m[2] || 0) : 0;
}

// Vrátí { video } nebo { list }, u odkazu s časem i from. Odkaz na video v playlistu znamená jen to video.
export function parseLink(text) {
  let u;
  try { u = new URL(String(text).trim()); } catch (e) { throw new Error('tohle není odkaz, zkopíruj ho z adresního řádku'); }
  const host = u.hostname.replace(/^(www|m|music)\./, ''), parts = u.pathname.split('/').filter(Boolean);
  if (host !== 'youtu.be' && host !== 'youtube.com' && host !== 'youtube-nocookie.com') throw new Error('odkaz nevede na YouTube');
  const video = host === 'youtu.be' ? parts[0] : /^(shorts|embed|live)$/.test(parts[0]) ? parts[1] : u.searchParams.get('v');
  if (video && ID.test(video)) return start(u) ? { video, from: start(u) } : { video };
  const list = u.searchParams.get('list');
  if (list && /^[\w-]{10,64}$/.test(list)) return { list };
  throw new Error('odkaz nevede na video ani na playlist');
}

async function get(url) {
  try { return await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'Accept-Language': 'cs' } }); } catch (e) { throw new Error('YouTube není dostupný, zkontroluj internet'); }
}
// Název videa, nebo null, když ho nejde přehrát mimo YouTube.
async function title(video) {
  const r = await get('https://www.youtube.com/oembed?' + new URLSearchParams({ format: 'json', url: 'https://www.youtube.com/watch?v=' + video }));
  return r.ok ? String((await r.json()).title || video) : null;
}

// { videos: [{ video, name }], skipped }
export async function lookup(text) {
  const link = parseLink(text);
  let ids = [link.video];
  if (link.list) {
    const r = await get('https://www.youtube.com/feeds/videos.xml?' + new URLSearchParams({ playlist_id: link.list }));
    if (!r.ok) throw new Error('playlist neexistuje nebo je soukromý');
    ids = [...new Set([...(await r.text()).matchAll(/<yt:videoId>([\w-]{11})<\/yt:videoId>/g)].map(m => m[1]))];
    if (!ids.length) throw new Error('playlist je prázdný');
  }
  const names = await Promise.all(ids.map(title));
  const videos = ids.map((video, i) => ({ video, name: names[i] })).filter(x => x.name);
  if (!videos.length) throw new Error(link.list ? 'žádné video z playlistu nejde přehrát mimo YouTube' : 'video neexistuje nebo ho autor zakázal přehrávat mimo YouTube');
  return { videos, skipped: ids.length - videos.length, from: link.from };
}

// Připravená sada: názvy má vlastní, jen se ověří, že videa jdou přehrát.
export async function checkSongs(songs) {
  if (!Array.isArray(songs) || !songs.length || songs.length > 60 || !songs.every(s => s && ID.test(s.video))) throw new Error('neplatný seznam písniček');
  const names = await Promise.all(songs.map(s => title(s.video)));
  const videos = songs.filter((s, i) => names[i]).map(s => ({ video: s.video, name: String(s.name).slice(0, 200) }));
  if (!videos.length) throw new Error('žádná písnička teď nejde přehrát');
  return { videos, skipped: songs.length - videos.length };
}
