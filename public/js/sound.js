// Hudba, siréna, zvuk přechodu a hlas komentátora.
import { TRACKS, trackUrl, isReady, prepareTracks } from './music.js';
import { pick, played } from './fronta.js';

export class Sound {
  constructor(app) {
    this.app = app;
    this.music = new Audio();
    this.voices = new Map(); // text → Promise<Blob>, předpřipravené hlášky
    this.speaking = false;
    this.broken = new Set();
    this.recent = []; // naposledy hrané, nejnovější první
    this.next = null; // vybraná další skladba
    this.frames = 0; this.offlineTo = 0;
    this.shout = new Audio(); this.loadShout();
    this.music.onended = () => this.ended();
    prepareTracks();
  }

  // Výkřik je celý v paměti. Přehrávač, který na soubor ze serveru minutu čeká, ho pak už nespustí.
  async loadShout() {
    try {
      const r = await fetch('/audio/gol.mp3'); if (!r.ok) throw new Error('server ' + r.status);
      this.shout.src = URL.createObjectURL(await r.blob());
    } catch (e) { setTimeout(() => this.loadShout(), 10000); } // do té doby ho zastoupí houkačka
  }
  // Skladba dohrála: je ticho až do dalšího přerušení hry.
  ended() { this.app.setState({ nowPlaying: null, ytMusic: null }); }
  // Auto DJ: jedna skladba na přerušení, hraje nejdéle do svého konce.
  dj() { if (this.app.state.autoDJ && !this.app.state.nowPlaying) this.playRandom(); }
  // Hra se rozběhla: ztichne každá hudba a gólová píseň, která čeká na konec výkřiku, už nezačne.
  quiet() { this.goalNo = (this.goalNo || 0) + 1; this.stopMusic(); }

  // ---------- výstup ----------
  async refreshOuts() {
    const app = this.app;
    try {
      // Názvy výstupů prohlížeč prozradí až s povoleným mikrofonem; hned ho zase pustíme.
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const devs = await navigator.mediaDevices.enumerateDevices();
      s.getTracks().forEach(t => t.stop());
      app.setState({ outErr: null, outs: devs.filter(d => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications').map(d => ({ id: d.deviceId, label: d.label })) });
    } catch (e) { app.setState({ outErr: 'Výstupy se nepodařilo načíst: ' + (e.message || e.name) }); }
  }
  async applyOutput(...extra) {
    try {
      for (const x of [this.music, this.shout, this.ttsEl, this.ctx, ...extra]) if (x && x.setSinkId) await x.setSinkId(this.app.state.outId);
      if (this.app.state.outErr) this.app.setState({ outErr: null });
    } catch (e) { this.app.setState({ outErr: 'Vybraný zvukový výstup není dostupný, hraje se do výchozího.' }); }
  }

  // ---------- efekty ----------
  ac() {
    if (!this.ctx) { this.ctx = new AudioContext(); if (this.app.state.outId) this.applyOutput(); }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(type, freqs, points, peak, len, detune = [0]) {
    if (!this.app.state.siren) return;
    const ac = this.ac(), t = ac.currentTime, g = ac.createGain();
    g.connect(ac.destination);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.08);
    g.gain.setValueAtTime(peak, t + len - 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    freqs.forEach(f => detune.forEach(d => {
      const o = ac.createOscillator(); o.type = type; o.detune.value = d;
      o.frequency.setValueAtTime(f, t);
      points.forEach(([hz, at]) => o.frequency.linearRampToValueAtTime(hz, t + at));
      o.connect(g); o.start(t); o.stop(t + len);
    }));
  }
  horn() { this.tone('sawtooth', [440], [[466, 0.3]], 0.3, 0.7, [0, -20]); }
  // Gól: krátký výkřik a hned po něm gólová píseň týmu, jinak hudba z playlistu.
  async goal(team) {
    const my = this.goalNo = (this.goalNo || 0) + 1, song = this.goalSong(team), { program } = this.app;
    // Hudba reklamy končí hned. Kdyby ji zastavil až přechod, umlčel by už gólovou píseň.
    if (program.spotOn) { program.spotOn = false; this.hush(); this.stopMusic(); }
    if (song) this.stopMusic(); // gólová píseň má přednost před tím, co hraje
    if (this.app.state.siren) {
      const el = this.shout;
      try {
        if (!el.src) throw new Error('výkřik ještě není načtený');
        el.currentTime = 0; el.volume = 1;
        // Zaseknuté přehrávání nesmí vzít gólu i hudbu.
        await Promise.race([el.play(), new Promise((_, no) => setTimeout(() => no(new Error('výkřik nezačal')), 1200))]);
        await new Promise(r => { el.onended = el.onpause = r; setTimeout(r, 2500); });
      } catch (e) { el.pause(); this.horn(); await new Promise(r => setTimeout(r, 700)); }
    } else await new Promise(r => setTimeout(r, 600));
    const m = this.app.state.match;
    if (my !== this.goalNo || !m || m.running) return;
    if (song) this.play(song, team.id, team.song.cut); else this.dj();
  }
  // Skladba pro přehrávač, nebo null, když tým píseň nemá nebo nejde pustit.
  goalSong(team) {
    const s = team && team.song; if (!s) return null;
    if (s.track) return [...this.app.state.tracks, ...TRACKS].find(t => t.id === s.track && !this.broken.has(t.id)) || null;
    const id = 'yt-music-' + s.video;
    return !this.offline() && !this.broken.has(id) && this.app.screenOn() ? { id, name: s.name, yt: s.video } : null;
  }
  // Zrušený gól umlčí svoji píseň. Hudba z playlistu hraje dál.
  cancelGoal() { this.goalNo = (this.goalNo || 0) + 1; if (this.role !== 'next') this.stopMusic(); }
  buzzer() { this.tone('square', [185, 233], [], 0.45, 1.4); }
  // Fanfára pro vítěze: krátké dechové tóny a dlouhý akord.
  fanfare() {
    if (!this.app.state.siren) return;
    const ac = this.ac(), t0 = ac.currentTime + 0.05;
    [[392, 0, 0.16], [392, 0.18, 0.16], [392, 0.36, 0.16], [523, 0.54, 0.5], [392, 1.06, 0.22], [523, 1.3, 1.6], [659, 1.3, 1.6], [784, 1.3, 1.6]].forEach(([f, at, len]) => {
      const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(), t = t0 + at;
      o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 2600;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.03);
      g.gain.setValueAtTime(0.16, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(lp).connect(g).connect(ac.destination); o.start(t); o.stop(t + len);
    });
  }
  // Krátké zasvištění pod přechodovým pásem.
  whoosh() {
    if (!this.app.state.siren) return;
    const ac = this.ac(), t = ac.currentTime;
    if (!this.noise) {
      this.noise = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = this.noise; f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3500, t + 0.35);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
    n.connect(f).connect(g).connect(ac.destination); n.start(t);
  }

  // ---------- hudba ----------
  level() { return this.app.state.musicVol * (this.speaking ? 0.25 : 1); }
  setLevel() { if (!this.fade) this.music.volume = this.level(); if (this.ytVolume) this.ytVolume(this.level()); }
  // role: 'next' je hudba z playlistu, jinak id týmu, kterému hraje gólová píseň.
  async play(t, role = 'next', cut = this.app.state.cuts[t.yt]) {
    const no = this.playNo = (this.playNo || 0) + 1;
    if (t.yt && !this.app.screenOn()) { this.app.toast('Pro YouTube otevři TV okno'); return; }
    this.last = t.id; this.role = role; this.waiting = !!t.yt; this.recent = played(this.recent, t.id);
    // Připravené video se jen odkryje, stejné číslo udrží jeho rám.
    const ready = t.yt && this.app.state.ytReady.find(f => f.role === role && f.video === t.yt && f.cut === cut);
    if (this.next && this.next.id === t.id) this.next = null;
    this.app.setState(s => ({ nowPlaying: t.name, ytReady: s.ytReady.filter(f => f !== ready), ytMusic: t.yt ? ready || { video: t.yt, no: ++this.frames, cut } : null }));
    if (t.yt) { clearInterval(this.fade); this.fade = null; this.music.pause(); return; }
    try {
      const url = await trackUrl(t);
      if (no !== this.playNo) return; // mezitím se hudba vypnula nebo změnila
      clearInterval(this.fade); this.fade = null;
      this.music.src = url; this.setLevel();
      await this.music.play();
    } catch (e) {
      if (no !== this.playNo || e.name === 'AbortError') return;
      this.app.setState({ nowPlaying: null, notice: 'Skladba „' + t.name + '“ nejde přehrát.' });
    }
  }
  offline() { return Date.now() < this.offlineTo; }
  // Video, které se vůbec nerozjelo, už DJ do obnovení stránky nenabídne. Výpadek internetu nebo uprostřed hraní za to nemůže.
  ytFailed(why, offline) {
    this.app.setState({ notice: 'Skladba „' + this.app.state.nowPlaying + '“ nehraje: ' + why + '.' });
    const m = this.app.state.match, retry = !(m && m.running);
    if (offline || !navigator.onLine) { this.offlineTo = Date.now() + 60000; this.next = null; } else if (this.waiting) this.broken.add(this.last);
    this.ended(); this.waiting = false;
    if (retry && this.app.state.autoDJ) this.playRandom(); // přerušení nezůstane bez hudby
  }
  playable() { return this.app.allTracks().filter(t => !this.broken.has(t.id) && (!t.yt || (this.app.screenOn() && !this.offline()))); }
  // Připravená skladba začne hned, ale jen když nehrála před chvílí.
  choose(ts) { const now = ts.filter(t => isReady(t) && !this.recent.includes(t.id)); return pick(now.length ? now : ts, this.recent); }
  playRandom() {
    const ts = this.playable(), t = (this.next && ts.find(x => x.id === this.next.id)) || this.choose(ts);
    if (t) this.play(t);
  }
  // Drží připravenou další skladbu a gólové písně obou týmů. Volá se po každé změně stavu,
  // takže si sama všimne smazané skladby, změněného refrénu, nového zápasu i zavřené TV.
  prepareMusic() {
    if (this.waiting) return; // nejdřív ať se rozjede ta, co má hrát teď
    const { ytReady, cuts, match, teams } = this.app.state, want = [];
    const ts = this.playable();
    if (!this.next || !ts.some(t => t.id === this.next.id)) this.next = this.choose(ts);
    if (this.next && this.next.yt) want.push({ role: 'next', video: this.next.yt, cut: cuts[this.next.yt] });
    if (match) for (const id of [match.homeId, match.awayId]) {
      const team = teams.find(t => t.id === id), song = this.goalSong(team);
      if (song && song.yt) want.push({ role: id, video: song.yt, cut: team.song.cut });
    }
    const list = want.map(w => ytReady.find(f => f.role === w.role && f.video === w.video && f.cut === w.cut) || { ...w, no: ++this.frames });
    if (list.length !== ytReady.length || list.some((f, i) => f !== ytReady[i])) this.app.setState({ ytReady: list });
  }
  readyFailed(frame, offline) {
    if (offline) this.offlineTo = Date.now() + 60000; // bez internetu se zatím chystá místní hudba
    else {
      this.broken.add('yt-music-' + frame.video);
      const team = this.app.state.teams.find(t => t.id === frame.role);
      if (team) this.app.setState({ notice: 'Gólová píseň týmu ' + team.name + ' nejde přehrát, vyber jinou.' });
    }
    if (frame.role === 'next') this.next = null;
    this.app.setState(s => ({ ytReady: s.ytReady.filter(f => f !== frame) }));
  }
  stopMusic() {
    this.waiting = false;
    const el = this.music;
    this.playNo = (this.playNo || 0) + 1;
    if (this.app.state.nowPlaying) this.app.setState({ nowPlaying: null, ytMusic: null });
    if (el.paused || this.fade) return;
    this.fade = setInterval(() => {
      el.volume = Math.max(0, el.volume - 0.09);
      if (el.volume <= 0.01) { clearInterval(this.fade); this.fade = null; el.pause(); }
    }, 70);
  }
  toggleMusic() { if (this.app.state.nowPlaying) this.stopMusic(); else this.playRandom(); }

  // ---------- hlas ----------
  // Stáhne hlas předem, aby v souhrnu mluvil hned se záběrem.
  prepare(text) {
    const s = this.app.state;
    if (s.tts && text && s.ttsEngine !== 'browser' && !this.voices.has(text)) {
      const p = this.fetchVoice(text); p.catch(() => {});
      this.voices.set(text, p);
    }
  }
  async fetchVoice(text) {
    const s = this.app.state;
    const openai = s.ttsEngine === 'openai';
    const key = (openai ? s.oaiKey : s.elKey).trim();
    if (!key) throw new Error('chybí API klíč');
    const r = openai
      ? await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST', headers: { 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'gpt-4o-mini-tts', voice: s.oaiVoice, input: text, instructions: 'Mluv česky jako nadšený televizní hokejový komentátor, energicky a s dramatem.', response_format: 'mp3' }),
      })
      : await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(s.elVoiceId.trim() || 'TX3LPaxmHKxFdv7VOQHJ') + '?output_format=mp3_44100_128', {
        method: 'POST', headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
      });
    if (!r.ok) throw new Error((openai ? 'OpenAI ' : 'ElevenLabs ') + r.status);
    return r.blob();
  }
  // Promise skončí, až komentátor domluví (nebo ho něco přeruší).
  async speak(text) {
    this.hush();
    if (!this.app.state.tts || !text) return;
    const my = this.turn;
    const ended = new Promise(r => { this.release = r; });
    this.speaking = true; this.setLevel();
    const guard = setTimeout(() => { if (my === this.turn) this.hush(); }, 20000);
    try {
      if (this.app.state.ttsEngine === 'browser') this.speakBrowser(text);
      else {
        try {
          this.prepare(text);
          const blob = await this.voices.get(text); this.voices.delete(text);
          if (my !== this.turn) return;
          const el = this.ttsEl || (this.ttsEl = new Audio());
          URL.revokeObjectURL(this.ttsUrl);
          el.src = this.ttsUrl = URL.createObjectURL(blob);
          if (this.app.state.outId) await this.applyOutput();
          el.onended = () => { if (my === this.turn) this.hush(); };
          await el.play();
          if (this.app.state.ttsErr) this.app.setState({ ttsErr: null });
        } catch (e) {
          this.voices.delete(text);
          if (my !== this.turn) return;
          this.app.setState({ ttsErr: 'Hlasová služba selhala (' + (e.message || e.name) + '), mluví hlas prohlížeče.' });
          this.speakBrowser(text);
        }
      }
      await ended;
    } finally { clearTimeout(guard); }
  }
  hush() {
    this.turn = (this.turn || 0) + 1;
    if (this.ttsEl) this.ttsEl.pause();
    if (window.speechSynthesis) speechSynthesis.cancel();
    this.speaking = false; this.setLevel();
    if (this.release) { this.release(); this.release = null; }
  }
  speakBrowser(text) {
    const s = this.app.state, my = this.turn;
    if (!window.speechSynthesis) { this.hush(); return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'cs-CZ'; u.rate = s.ttsRate; u.pitch = s.ttsPitch;
    const vs = speechSynthesis.getVoices();
    const v = vs.find(x => x.name === s.voiceName) || vs.find(x => (x.lang || '').toLowerCase().startsWith('cs'));
    if (v) u.voice = v;
    u.onend = u.onerror = () => { if (my === this.turn) this.hush(); };
    speechSynthesis.speak(u);
  }
}
