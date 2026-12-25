// Hudba, siréna, zvuk přechodu a hlas komentátora.
export class Sound {
  constructor(app) {
    this.app = app;
    this.music = new Audio();
    this.voices = new Map(); // text → Promise<Blob>, předpřipravené hlášky
    this.speaking = false;
    this.music.onended = () => {
      const m = app.state.match;
      if (app.state.autoDJ && !(m && m.running)) this.playRandom();
      else app.setState({ nowPlaying: null });
    };
  }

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
      for (const x of [this.music, this.ttsEl, this.ctx, ...extra]) if (x && x.setSinkId) await x.setSinkId(this.app.state.outId);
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
  siren() { this.tone('sawtooth', [380], [[660, 0.9], [430, 1.5], [680, 2.3]], 0.4, 2.9, [0, -35]); }
  buzzer() { this.tone('square', [185, 233], [], 0.45, 1.4); }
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
  setLevel() { if (!this.fade) this.music.volume = this.level(); }
  play(t) {
    clearInterval(this.fade); this.fade = null;
    this.music.src = t.url; this.setLevel();
    this.music.play().catch(() => {});
    this.last = t.id;
    this.app.setState({ nowPlaying: t.name });
  }
  playRandom() {
    const ts = this.app.state.tracks; if (!ts.length) return;
    const pool = ts.length > 1 ? ts.filter(t => t.id !== this.last) : ts;
    this.play(pool[Math.floor(Math.random() * pool.length)]);
  }
  stopMusic() {
    const el = this.music;
    if (this.app.state.nowPlaying) this.app.setState({ nowPlaying: null });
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
      : await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(s.elVoiceId.trim() || 'JBFqnCBsd6RMkjVDRZzb') + '?output_format=mp3_44100_128', {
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
