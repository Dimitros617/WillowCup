// Názvy videí z YouTube. Samotné video se nestahuje, hraje ho přehrávač YouTube.
const ID = /^[\w-]{11}$/;

// Vrátí { video } nebo { list }. Odkaz na video v playlistu znamená jen to video.
export function parseLink(text) {
  let u;
  try { u = new URL(String(text).trim()); } catch (e) { throw new Error('tohle není odkaz, zkopíruj ho z adresního řádku'); }
  const host = u.hostname.replace(/^(www|m|music)\./, ''), parts = u.pathname.split('/').filter(Boolean);
  if (host !== 'youtu.be' && host !== 'youtube.com' && host !== 'youtube-nocookie.com') throw new Error('odkaz nevede na YouTube');
  const video = host === 'youtu.be' ? parts[0] : /^(shorts|embed|live)$/.test(parts[0]) ? parts[1] : u.searchParams.get('v');
  if (video && ID.test(video)) return { video };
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
  return { videos, skipped: ids.length - videos.length };
}
