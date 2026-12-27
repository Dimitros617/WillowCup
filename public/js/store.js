// Spojení s databází na serveru. API klíče do ní nepatří, zůstávají v prohlížeči.
const LEGACY = 'willowcup_v2', KEYS = 'willowcup_keys';

async function api(method, path, body, opts = {}) {
  const r = await fetch('/api/' + path, { method, body, ...opts });
  const out = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(out.error || 'server ' + r.status);
  return out;
}
const query = (o) => '?' + new URLSearchParams(o);

export const fileUrl = (id) => '/files/' + id;
export const loadKeys = () => { try { return JSON.parse(localStorage.getItem(KEYS)) || {}; } catch (e) { return {}; } };
export const saveKeys = (k) => localStorage.setItem(KEYS, JSON.stringify(k));
// Volba mikrofonu patří k počítači, ne k turnaji: obnova zálohy ani smazání dat ji nesmí zapnout.
const MIC = 'christmascup-mikrofon';
export const loadMic = () => { try { return localStorage.getItem(MIC) || ''; } catch (e) { return ''; } };
export const saveMic = (id) => localStorage.setItem(MIC, id);

export async function load() {
  const all = await api('GET', 'all');
  if (all.state) return all;
  // První spuštění s databází: převezme data z předchozí verze.
  let old = null;
  try { old = JSON.parse(localStorage.getItem(LEGACY)); } catch (e) {}
  if (!old) return all;
  const { oaiKey, elKey, ...prefs } = old.prefs || {};
  if (oaiKey || elKey) saveKeys({ oaiKey, elKey });
  all.state = { teams: old.teams, setup: old.setup, prefs, live: { match: old.match, so: old.so } };
  const name = (id) => ((old.teams || []).find(t => t.id === id) || {}).name || '?';
  all.matches = (old.history || []).map(h => ({ ...h, homeName: name(h.homeId), awayName: name(h.awayId) }));
  for (const m of all.matches) await saveMatch(m);
  await api('PUT', 'state', JSON.stringify(all.state));
  return all;
}

// Zápisy jdou po jednom a vždy s nejnovějším stavem.
let pending = null, busy = false, closed = false, retry = null, onStatus = () => {};
export const onSaveStatus = (f) => { onStatus = f; };
export async function saveState(state) {
  if (closed) return;
  pending = JSON.stringify(state);
  await flush();
}
// Neúspěšný zápis se za chvíli zopakuje, jinak by se gól do další změny neuložil.
async function flush() {
  if (busy || closed || !pending) return;
  busy = true; clearTimeout(retry);
  let sent = null;
  try {
    await new Promise(r => setTimeout(r, 150));
    while (pending) { sent = pending; pending = null; await api('PUT', 'state', sent); }
    onStatus(null);
  } catch (e) {
    if (!closed) { pending ??= sent; retry = setTimeout(flush, 2000); }
    onStatus(e.message);
  }
  busy = false;
}
// Režii převzalo jiné okno, tohle už nesmí nic přepsat.
export function stopSaving() { closed = true; pending = null; clearTimeout(retry); }
window.addEventListener('pagehide', () => { if (pending) api('PUT', 'state', pending, { keepalive: true }).catch(() => {}); });

export const saveMatch = (m) => api('PUT', 'matches/' + m.id, JSON.stringify(m));
export const deleteMatch = (id) => api('DELETE', 'matches/' + id);
export const saveClip = (id, match, at, blob) => api('PUT', 'clips/' + id + query({ match, at }), blob);
export const deleteClip = (id) => api('DELETE', 'clips/' + id);
export const deleteClipsOf = (match) => api('DELETE', 'clips' + query({ match }));
export const deleteClipsExcept = (except) => api('DELETE', 'clips' + query({ except }));
export const saveMedia = (id, kind, file) => api('PUT', 'media/' + id + query({ kind, name: file.name.replace(/\.[^.]+$/, ''), type: file.type }), file);
export const saveLogo = async (url) => (await api('POST', 'logos', JSON.stringify({ url }))).id;
export const findSong = (url) => api('POST', 'song', JSON.stringify({ url }));
export const saveYoutube = (what, kind) => api('POST', 'youtube', JSON.stringify({ ...what, kind }));
// Záznam z databáze pro přehrávání: soubor má adresu, YouTube číslo videa.
export const playable = (m) => m.type === 'text/x-youtube' ? { id: m.id, name: m.name, yt: m.id.slice(-11) } : { id: m.id, name: m.name, url: fileUrl(m.id) };
export const deleteMedia = (id) => api('DELETE', 'media/' + id);
export const guests = () => api('GET', 'guests');
export const clearGuests = () => api('DELETE', 'guests');
export const removeGuest = (name) => api('DELETE', 'guests' + query({ name }));
export const decideBet = (v) => api('POST', 'verdicts', JSON.stringify(v));
export const undecideBet = (id) => api('DELETE', 'verdicts/' + id);
export const addCustomBet = (c) => api('POST', 'customs', JSON.stringify(c));
export const closeCustomBet = (id, closed) => api('PUT', 'customs/' + id, JSON.stringify({ closed }));
export const askAi = async (q) => (await api('POST', 'ai', JSON.stringify(q))).text;
// Po smazání se už nic neukládá, jinak by doběhlý zápis stará data vrátil.
async function replaceAll(act) {
  if (pending) await flush(); // záloha před zásahem má mít i poslední změnu
  while (busy) await new Promise(r => setTimeout(r, 50));
  closed = true; pending = null;
  try { const out = await act(); localStorage.removeItem(LEGACY); return out; } catch (e) { closed = false; throw e; }
}
export const resetTournament = () => replaceAll(() => api('DELETE', 'tournament'));
export const restoreBackup = (id) => replaceAll(() => api('POST', 'backups/' + id));
export const backups = () => api('GET', 'backups');
export const backupNow = () => api('POST', 'backups');
export async function clipBlob(id) {
  const r = await fetch(fileUrl(id));
  if (!r.ok) throw new Error('záběr na disku chybí');
  return r.blob();
}
