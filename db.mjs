// Databáze turnaje: SQLite soubor a videa vedle něj ve složce data/.
import { mkdirSync, createWriteStream, rmSync, renameSync } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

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
  `);
  const q = (sql) => db.prepare(sql);
  const file = (id) => path.join(files, id);

  // Soubor se objeví až celý, výpadek při zápisu nenechá poškozené video.
  async function write(id, stream) {
    const tmp = file(id) + '.tmp';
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
    // Týmy s logy, zápasy a záběry. Hudba a reklamy zůstávají.
    resetTournament() {
      for (const { id } of q("SELECT id FROM media WHERE kind = 'logo'").all()) this.deleteMedia(id);
      dropClips(q('SELECT id FROM clips').all());
      db.exec('DELETE FROM matches; DELETE FROM state;');
    },
  };
}
