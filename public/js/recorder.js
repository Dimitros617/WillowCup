// Záznam kamery v krátkých překrývajících se úsecích.
// WebM z MediaRecorderu nemá index, takže hledání v dlouhém souboru trvá čím dál
// déle. Úseky mají 50 s a nový začíná každých 25 s: libovolných 25 s po sobě
// je tak vždy celých v jednom z nich. Musí se do nich vejít celý záběr události.

export const SEG_MS = 50000;
export const STEP_MS = 25000;
export const BEFORE_MS = 9000; // kolik se z hry před stiskem tlačítka uloží
export const AFTER_MS = 10000; // jak dlouho se po stisku ještě natáčí, ať je vidět i oslava
const KEEP_MS = 60000;
// Se zvukem musí být v typu i zvukový kodek, jinak ho prohlížeč může odmítnout.
export const mimes = (sound) => [...['h264', 'vp8'].map(c => 'video/webm;codecs=' + c + (sound ? ',opus' : '')), 'video/webm'];

// Úsek, který nejlépe pokrývá <from, to>; při shodě ten novější (kratší k prohledání).
export function pickSegment(segs, from, to, now) {
  let best = null, bestCover = 0;
  for (const s of segs) {
    const cover = Math.min(to, s.endedAt || now) - Math.max(from, s.startedAt);
    if (cover > 0 && cover >= bestCover) { best = s; bestCover = cover; }
  }
  return best;
}

// Starší úseky zůstávají jen tam, kde záběr události ještě není uložený na disku.
export function pruneSegments(segs, marks, now) {
  const keep = new Set(marks.map(m => pickSegment(segs, m.from, m.to, now)));
  return segs.filter(s => !s.endedAt || now - s.endedAt < KEEP_MS || keep.has(s));
}

export class SegmentRecorder {
  constructor(getMarks) {
    this.getMarks = getMarks;
    this.segs = [];
    this.mime = '';
    this.stream = null;
  }

  start(stream) {
    this.stop();
    if (!window.MediaRecorder) return;
    this.stream = stream;
    this.mime = mimes(stream.getAudioTracks().length > 0).find(m => MediaRecorder.isTypeSupported(m)) || '';
    this.rotate();
    this.timer = setInterval(() => this.rotate(), STEP_MS);
  }

  stop() {
    clearInterval(this.timer);
    this.segs.forEach(s => this.finish(s));
    this.stream = null;
  }

  finish(seg) {
    if (seg.endedAt) return;
    seg.endedAt = Date.now();
    try { if (seg.rec.state !== 'inactive') seg.rec.stop(); } catch (e) { console.warn('Záznam:', e); }
  }

  rotate() {
    const now = Date.now();
    // Tolerance: časovač nemusí tikat přesně.
    this.segs.forEach(s => { if (now - s.startedAt >= SEG_MS - 1000) this.finish(s); });
    this.segs = pruneSegments(this.segs, this.getMarks(), now);
    try {
      const opts = { videoBitsPerSecond: 6e6, audioBitsPerSecond: 128000 };
      if (this.mime) opts.mimeType = this.mime;
      const rec = new MediaRecorder(this.stream, opts);
      const seg = { rec, startedAt: now, endedAt: null, chunks: [] };
      rec.onstart = () => { seg.startedAt = Date.now(); };
      rec.ondataavailable = (e) => { if (e.data && e.data.size) seg.chunks.push(e.data); };
      seg.stopped = new Promise(ok => { rec.onstop = ok; });
      rec.start(1000);
      this.segs.push(seg);
    } catch (e) { console.warn('Záznam se nepodařilo spustit:', e); }
  }

  // Kolik sekund zpět jde právě teď přehrát.
  available() {
    const live = this.segs.filter(s => !s.endedAt);
    return live.length ? (Date.now() - Math.min(...live.map(s => s.startedAt))) / 1000 : 0;
  }

  // Vrátí { blob, startedAt } úseku pokrývajícího daný čas v ms, nebo null.
  async clip(from, to) {
    const seg = pickSegment(this.segs, from, to, Date.now());
    if (!seg) return null;
    await this.flush(seg);
    if (!seg.chunks.length) return null;
    return { blob: new Blob(seg.chunks, { type: 'video/webm' }), startedAt: seg.startedAt };
  }

  // Vytáhne z běžícího nahrávání i poslední necelou sekundu.
  flush(seg) {
    if (seg.rec.state !== 'recording') return seg.stopped;
    return new Promise(resolve => {
      const done = () => { clearTimeout(to); resolve(); };
      const to = setTimeout(done, 500);
      seg.rec.addEventListener('dataavailable', done, { once: true });
      seg.rec.requestData();
    });
  }
}
