// Režie pro tablety. Obrazovka je popsaná jedním objektem: hodnoty se pošlou,
// místo funkcí jde značka a tablet zpátky pošle, kterou z nich ťuknutí spustilo.
import * as store from './store.js';

// Odkazy na prvky stránky a API klíče počítač nikdy neopustí. Mikrofon jde zapnout
// a vybrat jen na počítači: tablet nemá heslo a nahrávat zvuk na dálku by neměl nikdo.
const PRIVATE = new Set(['replayRef', 'adRef', 'replayLeft', 'ytFrames', 'stream', 'oaiKey', 'elKey', 'onOaiKey', 'onElKey', 'onTablet', 'backupDir', 'onMicPick', 'micOpts', 'micId']);
const KEEP = 80; // kolik posledních obrazovek jde ještě ovládat

export function pack(v) {
  const out = {};
  for (const k of Object.keys(v)) if (!PRIVATE.has(k)) out[k] = JSON.stringify(v[k], (_, x) => typeof x === 'function' ? { $f: 1 } : x) ?? 'null';
  return out;
}
export function find(v, path) {
  if (!Array.isArray(path) || !path.length || PRIVATE.has(path[0])) return null;
  let x = v;
  for (const k of path) { if (x === null || typeof x !== 'object' || !Object.hasOwn(x, k)) return null; x = x[k]; }
  return typeof x === 'function' ? x : null;
}
const event = (e) => ({ target: { value: String(e.value ?? '').slice(0, 2000) }, preventDefault() {}, stopPropagation() {} });

export class Remote {
  constructor(app) { this.app = app; this.count = 0; this.ver = 0; this.sent = {}; this.views = new Map(); }
  start() {
    const es = this.es = new EventSource('/api/dalka');
    es.onmessage = (e) => this.on(JSON.parse(e.data));
  }
  on(msg) {
    if (msg.replaced) { this.es.close(); this.count = 0; this.app.replaced(); return; } // režie se otevřela v jiném okně
    if ('tablets' in msg) { if (msg.tablets) this.sent = {}; this.count = msg.tablets; this.app.forceUpdate(); return; } // překreslení obrazovku i pošle
    if (msg.media) return this.app.mediaAdded(msg.media);
    if (msg.team) return this.app.teamFromPhone(msg.team);
    if (msg.key) return this.app.key({ key: String(msg.key.key), code: String(msg.key.code), preventDefault() {} });
    if (msg.path) this.call(msg);
  }
  // Volá se funkce z té obrazovky, kterou tablet viděl. Seznamy se mezitím mohly posunout.
  async call({ from, ver, path, args, no }) {
    const f = find(this.views.get(ver), path); let value = false;
    if (!f) this.app.toast('Tablet měl starou obrazovku, ťukni znovu');
    else try { value = await f(...(Array.isArray(args) ? args : []).map(a => a && a.$e ? event(a.$e) : a)); } catch (e) { this.app.failed('Povel z tabletu se neprovedl')(e); }
    this.post({ to: from, re: no, value: value === undefined ? null : value === true });
  }
  post(msg) { return fetch('/api/dalka', { method: 'POST', body: JSON.stringify(msg) }); }
  async publish(v) {
    if (!this.count || !v) return;
    this.next = v;
    if (this.busy) return;
    this.busy = true;
    while (this.next) {
      const now = this.next, full = !Object.keys(this.sent).length, all = pack(now), patch = {}; this.next = null;
      for (const k of Object.keys(all)) if (all[k] !== this.sent[k]) patch[k] = all[k];
      if (Object.keys(patch).length) this.ver++;
      this.views.set(this.ver, now); this.views.delete(this.ver - KEEP);
      if (!Object.keys(patch).length) continue;
      this.sent = all;
      try { await this.post({ ver: this.ver, full, patch }); } catch (e) { this.sent = {}; break; }
    }
    this.busy = false;
  }
}
export const mediaItem = (m) => ({ id: m.id, name: m.name, url: store.fileUrl(m.id) });
