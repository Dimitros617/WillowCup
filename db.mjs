// Databáze turnaje: SQLite soubor a videa vedle něj ve složce data/.
import { mkdirSync, createWriteStream, rmSync, renameSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

// Obnova nesmí vrátit zrušený přístup: tablet zůstane, jak je teď, a týmy mají současné kódy.
// Týmu, který teď neexistuje, vytvoří režie kód nový. Do prázdné appky se vrátí kódy ze zálohy.
function access(old, now) {
  const out = { ...old };
  if (old.prefs?.tablet) out.prefs = { ...old.prefs, tablet: now?.prefs?.tablet === true };
  if (now?.teams?.length) out.teams = (old.teams || []).map(({ code, ...t }) => { const c = now.teams.find(x => x.id === t.id)?.code; return c ? { ...t, code: c } : t; });
  return out;
}

export function openStore(dir) {
  const files = path.join(dir, 'files');
  mkdirSync(files, { recursive: true });
  const db = new DatabaseSync(path.join(dir, 'willowcup.db'));
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS matches (id TEXT PRIMARY KEY, date INTEGER NOT NULL, tag TEXT, home TEXT, away TEXT, sh INTEGER, sa INTEGER, data TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS clips (id TEXT PRIMARY KEY, match_id TEXT NOT NULL, at REAL NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, kind TEXT NOT NULL, name TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT NOT NULL, loans INTEGER NOT NULL DEFAULT 0, created INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS bets (id TEXT PRIMARY KEY, player TEXT NOT NULL, match TEXT NOT NULL, market TEXT NOT NULL, pick TEXT NOT NULL, stake INTEGER NOT NULL, odds REAL NOT NULL, at INTEGER NOT NULL, seen INTEGER NOT NULL, label TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS customs (id TEXT PRIMARY KEY, title TEXT NOT NULL, picks TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS verdicts (id TEXT PRIMARY KEY, match TEXT NOT NULL, market TEXT NOT NULL, pick TEXT, at INTEGER NOT NULL, label TEXT NOT NULL);
  `);
  const q = (sql) => db.prepare(sql);
  // Databáze z dřívější verze čas hry u sázek nemá.
  if (!q('PRAGMA table_info(bets)').all().some(c => c.name === 'clock')) db.exec('ALTER TABLE bets ADD COLUMN clock REAL');
  const file = (id) => path.join(files, id);

  // Soubor se objeví až celý, výpadek při zápisu nenechá poškozené video.
  async function write(id, stream) {
    const tmp = file(id) + '.' + randomUUID() + '.tmp'; // dva zápisy téhož souboru se nesmí potkat
    try {
      const out = createWriteStream(tmp);
      await pipeline(stream, out);
      renameSync(tmp, file(id));
      return out.bytesWritten;
    } catch (e) { rmSync(tmp, { force: true }); throw e; }
  }
  function dropClips(rows) {
    for (const { id } of rows) { rmSync(file(id), { force: true }); q('DELETE FROM clips WHERE id = ?').run(id); }
    return rows.length;
  }

  return {
    file,
    close: () => db.close(),
    // Pro zálohy: počítadlo změn, kopie databáze, co v ní je a návrat ke starší kopii.
    changes: () => q('SELECT total_changes() AS n').get().n,
    snapshot(to) { q('VACUUM INTO ?').run(to); },
    summary() {
      const s = this.all(), count = (t) => q(`SELECT count(*) AS n FROM ${t}`).get().n;
      return { teams: s.state?.teams?.length || 0, matches: s.matches.length, guests: count('players'), clips: s.clips.length, files: [...s.media, ...s.clips].map(x => x.id) };
    },
    blank() { const s = this.summary(); return !s.teams && !s.matches && !s.guests; },
    restore(from) {
      const now = this.all().state;
      q('ATTACH ? AS z').run(from);
      try {
        if (q('PRAGMA z.quick_check').get().quick_check !== 'ok') throw new Error('záloha je poškozená');
        const cols = (d, t) => q(`PRAGMA ${d}.table_info(${t})`).all().map(c => c.name);
        db.exec('BEGIN IMMEDIATE');
        try {
          for (const t of ['state', 'matches', 'clips', 'media', 'players', 'bets', 'customs', 'verdicts']) {
            // Záloha ze starší verze nemusí mít všechny sloupce.
            const old = cols('z', t), both = cols('main', t).filter(c => old.includes(c)).map(c => `"${c}"`).join(', ');
            db.exec(`DELETE FROM main.${t}`);
            if (both) db.exec(`INSERT INTO main.${t} (${both}) SELECT ${both} FROM z.${t}`);
          }
          const old = this.all().state;
          if (old) this.saveState(access(old, now));
          db.exec('COMMIT');
        } catch (e) { db.exec('ROLLBACK'); throw e; }
      } finally { db.exec('DETACH z'); }
    },
    all() {
      const s = q('SELECT data FROM state WHERE id = 1').get();
      return {
        state: s ? JSON.parse(s.data) : null,
        matches: q('SELECT data FROM matches ORDER BY date').all().map(r => JSON.parse(r.data)),
        clips: q('SELECT id, match_id AS matchId, at, size FROM clips ORDER BY created').all(),
        media: q('SELECT id, kind, name, type FROM media ORDER BY created, id').all(),
      };
    },
    saveState(data) {
      q('INSERT INTO state VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated = excluded.updated').run(JSON.stringify(data), Date.now());
    },
    saveMatch(id, m) {
      q('INSERT OR REPLACE INTO matches VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(id, Number(m.date) || Date.now(), String(m.tag ?? ''), String(m.homeName ?? ''), String(m.awayName ?? ''), Number(m.sh) || 0, Number(m.sa) || 0, JSON.stringify(m));
    },
    deleteMatch(id) {
      dropClips(q('SELECT id FROM clips WHERE match_id = ?').all(id));
      q('DELETE FROM matches WHERE id = ?').run(id);
    },
    async saveClip(id, matchId, at, stream) {
      const size = await write(id, stream);
      q('INSERT OR REPLACE INTO clips VALUES (?, ?, ?, ?, ?)').run(id, matchId, at, size, Date.now());
      return { id, matchId, at, size };
    },
    deleteClip: (id) => dropClips([{ id }]),
    deleteClipsOf: (matchId) => dropClips(q('SELECT id FROM clips WHERE match_id = ?').all(matchId)),
    deleteClipsExcept: (matchId) => dropClips(q('SELECT id FROM clips WHERE match_id <> ?').all(matchId)),
    async saveMedia(id, kind, name, type, stream) {
      const size = await write(id, stream);
      q('INSERT OR REPLACE INTO media VALUES (?, ?, ?, ?, ?, ?)').run(id, kind, name, type, size, Date.now());
      return { id, kind, name, type };
    },
    mediaType: (id) => q('SELECT type FROM media WHERE id = ?').get(id)?.type,
    hasClip: (id) => !!q('SELECT 1 FROM clips WHERE id = ?').get(id),
    deleteMedia(id) { rmSync(file(id), { force: true }); q('DELETE FROM media WHERE id = ?').run(id); },
    // Sázkaři a jejich sázky. Zůstatky se neukládají, počítá je bets.mjs.
    players: () => q('SELECT id, name, loans FROM players ORDER BY created').all(),
    bets: () => q('SELECT * FROM bets ORDER BY at').all(),
    addPlayer({ id, name, at }) { q('INSERT INTO players VALUES (?, ?, 0, ?)').run(id, name, at); },
    addLoan(id) { q('UPDATE players SET loans = loans + 1 WHERE id = ?').run(id); },
    addBet(b) { q('INSERT INTO bets (id, player, match, market, pick, stake, odds, at, seen, label, clock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(b.id, b.player, b.match, b.market, b.pick, b.stake, b.odds, b.at, b.seen, b.label, b.clock ?? null); },
    deletePlayer(id) { q('DELETE FROM bets WHERE player = ?').run(id); q('DELETE FROM players WHERE id = ?').run(id); },
    deleteBet(id) { q('DELETE FROM bets WHERE id = ?').run(id); },
    // Sázky vypsané režií a ruční rozhodnutí. pick NULL znamená vrácené vklady.
    customs: () => q('SELECT id, title, picks, closed FROM customs ORDER BY at').all().map(c => ({ ...c, picks: JSON.parse(c.picks), closed: !!c.closed })),
    addCustom({ id, title, picks, at }) { q('INSERT INTO customs VALUES (?, ?, ?, 0, ?)').run(id, title, JSON.stringify(picks), at); },
    closeCustom(id, closed) { q('UPDATE customs SET closed = ? WHERE id = ?').run(closed ? 1 : 0, id); },
    verdicts: () => q('SELECT * FROM verdicts ORDER BY at').all(),
    addVerdict(v) { q('INSERT INTO verdicts VALUES (?, ?, ?, ?, ?, ?)').run(v.id, v.match, v.market, v.pick, v.at, v.label); },
    deleteVerdict(id) { q('DELETE FROM verdicts WHERE id = ?').run(id); },
    // Nerozhodnuté vlastní sázky zůstanou vypsané pro další hosty.
    clearGuests() { db.exec("DELETE FROM bets; DELETE FROM players; DELETE FROM customs WHERE 'vlastni:' || id IN (SELECT market FROM verdicts); DELETE FROM verdicts;"); },
    // Týmy s logy a fotkami, zápasy a záběry. Hudba a reklamy zůstávají.
    // Nastavení a časy refrénů zůstávají stejně jako hudba, ke které patří. Ruční zásahy do tabulky ne.
    resetTournament() {
      const { prefs } = this.all().state || {};
      for (const { id } of q("SELECT id FROM media WHERE kind IN ('logo', 'foto')").all()) this.deleteMedia(id);
      dropClips(q('SELECT id FROM clips').all());
      db.exec('DELETE FROM matches; DELETE FROM state; DELETE FROM bets; DELETE FROM players; DELETE FROM customs; DELETE FROM verdicts;');
      if (prefs) this.saveState({ prefs: { ...prefs, manual: {} } });
    },
  };
}
