// Automatické zálohy do složky mimo data/. Každá záloha je kopie databáze a seznam souborů,
// které k ní patří. Loga, fotky, hudba a záběry se nemění, takže leží ve složce soubory jen jednou.
import { mkdir, readdir, readFile, writeFile, copyFile, rename, rm, stat, statfs } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import path from 'node:path';

const EVERY = 300000, SOON = 15000, RESERVE = 1e9; // na disku musí po záloze zbýt aspoň 1 GB
const NEWEST = 12, HOURS = 24, DAYS = 14, FORCED = 5;
const two = (n) => String(n).padStart(2, '0');
const day = (d) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const exists = (f) => stat(f).then(s => s.size, () => -1);

// Které zálohy si nechat: poslední hodinu všechny, pak jednu za hodinu a jednu za den.
// Ty vyžádané (ručně, před smazáním, před obnovou) mají vlastní místo, jinak by je běžné vytlačily.
export function keep(list) {
  const out = new Set(list.slice(0, NEWEST).map(b => b.id)), hours = new Set(), days = new Set();
  list.filter(b => b.why).slice(0, FORCED).forEach(b => out.add(b.id));
  for (const b of list) {
    const d = new Date(b.at), h = day(d) + d.getHours();
    if (!hours.has(h) && hours.size < HOURS) { hours.add(h); out.add(b.id); }
    if (!days.has(day(d)) && days.size < DAYS) { days.add(day(d)); out.add(b.id); }
  }
  return out;
}
const reason = (e) => e.code === 'ENOSPC' ? 'na disku došlo místo' : ['ENOENT', 'ENOTDIR', 'EPERM', 'EACCES', 'EIO', 'EROFS', 'UNKNOWN'].includes(e.code) ? 'složka pro zálohy není dostupná' : e.message;

// Soubor se objeví až celý.
async function copy(from, to) {
  const tmp = to + '.' + randomUUID() + '.tmp';
  try { await copyFile(from, tmp); await rename(tmp, to); } catch (e) { await rm(tmp, { force: true }).catch(() => {}); throw e; }
}

export function createBackup(store, dir, { every = EVERY, soon = SOON } = {}) {
  const shared = path.join(dir, 'soubory');
  let queue = Promise.resolve(), seen = null, err = null, timer = null, later = null;
  // Zálohy a obnovy jdou po jedné.
  const inTurn = (job) => { const run = queue.then(job); queue = run.catch(() => {}); return run; };

  async function list() {
    const names = await readdir(dir).catch(() => []), out = [];
    for (const n of names) if (/^[\d_-]+\.json$/.test(n)) try { out.push({ ...JSON.parse(await readFile(path.join(dir, n), 'utf8')), id: n.slice(0, -5) }); } catch (e) { out.broken = true; }
    return Object.assign(out.sort((a, b) => b.at - a.at), { broken: out.broken });
  }
  async function prune(spare) {
    const all = await list(), stay = keep(all);
    for (const b of all) if (!stay.has(b.id) && b.id !== spare) for (const x of ['.json', '.db']) await rm(path.join(dir, b.id + x), { force: true });
    if (all.broken) return; // bez seznamu by se smazal soubor, který ještě někomu patří
    const used = new Set((await list()).flatMap(b => b.files));
    for (const n of await readdir(shared)) if (!used.has(n) && /^[\w-]{1,64}(\.[\w-]+\.tmp)?$/.test(n)) await rm(path.join(shared, n), { force: true });
  }
  async function save(why, spare) {
    await mkdir(shared, { recursive: true });
    const now = new Date(), ids = new Set((await list()).map(b => b.id)), tmp = store.file('zaloha-' + randomUUID() + '.tmp');
    const base = `${day(now)}_${two(now.getHours())}-${two(now.getMinutes())}-${two(now.getSeconds())}`;
    let id = base; for (let i = 2; ids.has(id); i++) id = base + '-' + i;
    // Kopie databáze vzniká najednou, zápis během ní nemůže nechat půl zápasu.
    const changes = store.changes(), info = store.summary();
    let missing = 0;
    try {
      store.snapshot(tmp);
      await copy(tmp, path.join(dir, id + '.db'));
    } finally { await rm(tmp, { force: true }); }
    for (const f of info.files) {
      const from = store.file(f), size = await exists(from), to = path.join(shared, f);
      if (size < 0) { missing++; continue; } // smazaný dřív, než na něj přišla řada
      if (await exists(to) === size) continue;
      const { bavail, bsize } = await statfs(dir);
      if (bavail * bsize - size < RESERVE) { missing++; continue; }
      await copy(from, to);
    }
    const b = { at: +now, why, ...info, missing };
    await writeFile(path.join(dir, id + '.json'), JSON.stringify(b));
    seen = changes;
    await prune(spare).catch(e => console.error('Staré zálohy se nepodařilo uklidit:', e.message));
    return { ...b, id };
  }
  const guard = async (job) => {
    try { const b = await job(); err = null; return b; }
    catch (e) { err = reason(e); console.error('Záloha se nepovedla:', e.message); throw new Error('záloha se nepovedla, ' + err); }
  };
  // Beze změny se nezálohuje, dlouhá pauza by jinak vytlačila starší zálohy.
  const auto = () => inTurn(async () => { if (store.changes() !== seen && !store.blank()) await guard(() => save('')); }).catch(() => {});

  return {
    dir,
    start() { auto(); timer = setInterval(auto, every).unref(); },
    stop() { clearInterval(timer); clearTimeout(later); return queue; },
    // Po zápase se nečeká na pravidelnou zálohu. Chvíle navíc je na uložení posledních záběrů.
    soon() { clearTimeout(later); later = setTimeout(auto, soon).unref(); },
    now: (why) => inTurn(() => store.blank() ? null : guard(() => save(why))),
    async view() { return { dir, err, list: (await list()).map(({ files, ...b }) => b) }; },
    restore: (id) => inTurn(async () => {
      const b = (await list()).find(x => x.id === id);
      if (!b) throw new Error('tahle záloha už neexistuje');
      const before = store.blank() ? null : await guard(() => save('před obnovou', id));
      let missing = 0;
      for (const f of b.files) if (await exists(store.file(f)) < 0) await copy(path.join(shared, f), store.file(f)).catch(e => { if (e.code !== 'ENOENT') throw e; missing++; });
      const tmp = store.file('obnova-' + randomUUID() + '.tmp');
      try { await copyFile(path.join(dir, id + '.db'), tmp); store.restore(tmp); } finally { await rm(tmp, { force: true }); }
      // Co patřilo jen předchozímu stavu, je v záloze před obnovou.
      if (before && !before.missing) for (const f of before.files) if (!b.files.includes(f)) await rm(store.file(f), { force: true });
      return { missing };
    }),
  };
}
