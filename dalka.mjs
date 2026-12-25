// Ovládání režie z tabletu. Server jen předává zprávy: režie na počítači posílá,
// co je na obrazovce, tablet posílá, na co se ťuklo.
import { randomUUID } from 'node:crypto';

const MAX_FILE = 2e9;
async function* capped(req, max, allowed) {
  let size = 0;
  for await (const c of req) { size += c.length; if (size > max) throw new Error('moc velký soubor'); if (!allowed()) throw new Error('vypnuto'); yield c; }
  if (!allowed()) throw new Error('vypnuto');
}

export function createRemote({ enabled, saveMedia, maxFile = MAX_FILE }) {
  let panel = null;
  const tablets = new Map();
  // Zápis do zavřeného spojení by shodil celý server.
  const send = (res, msg) => { if (!res.writableEnded && !res.destroyed) res.write('data: ' + JSON.stringify(msg) + '\n\n'); };
  const all = (msg) => { for (const res of tablets.values()) send(res, msg); };
  const stream = (res) => { res.on('error', () => {}); res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', 'X-Accel-Buffering': 'no' }); };
  const reply = (res, code, out = {}) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(out)); };
  async function json(req, max) {
    let size = 0; const parts = [];
    for await (const c of req) { size += c.length; if (size > max) throw new Error('moc velká data'); parts.push(c); }
    return JSON.parse(Buffer.concat(parts).toString('utf8'));
  }
  // Pravidelný signál: tablet podle něj pozná, že spojení žije.
  setInterval(() => { all({ ping: 1 }); if (panel) send(panel, { ping: 1 }); }, 4000).unref();

  return {
    // Zpráva pro režii odjinud než z tabletu. false, když režie není otevřená.
    toPanel(msg) { if (!panel) return false; send(panel, msg); return true; },
    // Režie na tomto počítači.
    async panel(req, res) {
      // Cizí web otevřený ve stejném prohlížeči by jinak mohl režii od tabletu odpojit.
      const site = req.headers['sec-fetch-site'];
      if (!['GET', 'POST'].includes(req.method) || (site && site !== 'same-origin')) return reply(res, 403);
      if (req.method === 'POST') {
        const { to, ...msg } = await json(req, 5e6);
        if (to) { const t = tablets.get(to); if (t) send(t, msg); } else all(msg);
        return reply(res, 200);
      }
      stream(res);
      if (panel) { send(panel, { replaced: 1 }); panel.end(); }
      panel = res; send(res, { tablets: tablets.size }); all({ panel: true });
      res.on('close', () => { if (panel === res) { panel = null; all({ panel: false }); } });
    },
    // Tablet v domácí síti.
    async tablet(req, res, url) {
      const what = url.pathname.slice('/administrace/api/'.length);
      if (req.method === 'GET' && what === 'spojeni') {
        stream(res);
        if (!enabled()) { send(res, { off: 1 }); res.end(); return; }
        const id = randomUUID();
        tablets.set(id, res); send(res, { id, panel: !!panel });
        if (panel) send(panel, { tablets: tablets.size });
        res.on('close', () => { tablets.delete(id); if (panel) send(panel, { tablets: tablets.size }); });
        return;
      }
      // Ptá se i po načtení dat: ovládání se mezitím mohlo vypnout.
      const allowed = () => enabled() && tablets.has(req.headers['x-tablet']);
      if (!enabled()) return reply(res, 403, { error: 'Ovládání z tabletu je vypnuté.' });
      if (!tablets.has(req.headers['x-tablet'])) return reply(res, 409, { error: 'Tablet není připojený.' });
      if (!panel) return reply(res, 503, { error: 'Na počítači není otevřená režie.' });
      if (req.method === 'POST' && what === 'povel') {
        const { path, ver, args, no, key } = await json(req, 2e4);
        if (!allowed() || !panel) return reply(res, 403, { error: 'Ovládání z tabletu je vypnuté.' });
        send(panel, { from: req.headers['x-tablet'], path, ver, args, no, key });
        return reply(res, 200);
      }
      if (req.method === 'PUT' && what === 'soubor') {
        const q = url.searchParams, kind = q.get('kind') === 'ad' ? 'ad' : 'music', type = String(q.get('type'));
        if (!/^(audio|video)\/[\w.+-]+$/.test(type)) return reply(res, 400, { error: 'Soubor není hudba ani video.' });
        let media;
        try { media = await saveMedia(kind + '-' + randomUUID(), kind, String(q.get('name')).slice(0, 200), type, capped(req, maxFile, allowed)); }
        catch (e) { return reply(res, 400, { error: 'Soubor se nepodařilo uložit, nebo je větší než 2 GB.' }); }
        if (panel) send(panel, { media });
        return reply(res, 200);
      }
      reply(res, 404, { error: 'neznámý požadavek' });
    },
    // Po vypnutí v nastavení se tablety hned odpojí.
    check() { if (!enabled()) { all({ off: 1 }); for (const res of tablets.values()) res.end(); tablets.clear(); } },
  };
}
