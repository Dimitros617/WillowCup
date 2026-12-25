import { html, Fragment, React, ReactDOM } from './lib.js';
import * as rules from './rules.js';
import { SegmentRecorder, pickSegment } from './recorder.js';
import { complete } from './ai.js';
import { Panel } from './panel.js';
import { Stage } from './stage.js';

const STORE = 'willowcup_v2';

class App extends React.Component {
  constructor(props) {
    super(props);
    this.replayRef = React.createRef();
    this.adRef = React.createRef();
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(STORE) || '{}'); } catch (e) {}
    const defTeams = [
      { id: 't1', name: 'Tým 1', color: '#E5484D' },
      { id: 't2', name: 'Tým 2', color: '#3E7BFA' },
      { id: 't3', name: 'Tým 3', color: '#2EBD85' },
      { id: 't4', name: 'Tým 4', color: '#EAB308' },
      { id: 't5', name: 'Tým 5', color: '#A855F7' },
      { id: 't6', name: 'Tým 6', color: '#F97316' },
    ];
    const prefs = saved.prefs || {};
    this.state = {
      teams: (saved.teams && saved.teams.length) ? saved.teams : defTeams,
      history: saved.history || [],
      setup: saved.setup || { homeId: 't1', awayId: 't2', tag: 'Skupina', periods: '1', min: '5' },
      tts: prefs.tts || false, siren: prefs.siren !== false, autoDJ: prefs.autoDJ || false, musicVol: prefs.musicVol == null ? 0.7 : prefs.musicVol, persona: prefs.persona || null,
      voiceName: prefs.voiceName || '', ttsRate: prefs.ttsRate || 1.05, ttsPitch: prefs.ttsPitch == null ? 1 : prefs.ttsPitch,
      ttsEngine: prefs.ttsEngine || 'browser', oaiKey: prefs.oaiKey || '', oaiVoice: prefs.oaiVoice || 'ash', elKey: prefs.elKey || '', elVoiceId: prefs.elVoiceId || '', ttsErr: null,
      commentSec: prefs.commentSec || 30, outId: prefs.outId || '', outs: [], outErr: null,
      tab: 'zapas', tvDoc: null, notice: null,
      stream: null, camErr: null, cams: [], camId: prefs.camId || '', camLabel: prefs.camLabel || '',
      // Rozehraný zápas přežije obnovení stránky, čas ale zůstane stát.
      match: saved.match ? { ...saved.match, running: false } : null, postMatch: null,
      commentary: { text: 'Vítejte u živého přenosu turnaje ChristmasCup!', ts: 0 },
      goalFlash: null, lastGoal: null,
      replay: null, reelText: '', reelBusy: false,
      intermission: false,
      tracks: [], nowPlaying: null, vids: [], ad: null,
      so: saved.so || null, endArm: false, cancelArm: false, resetArm: false,
    };
    this.musicEl = new Audio();
    this.musicEl.onended = () => {
      if (this.state.autoDJ && this.state.match && !this.state.match.running) this.playRandom();
      else this.setState({ nowPlaying: null });
    };
    this.recorder = new SegmentRecorder(() => this.recMarks());
    this.playToken = 0;
    this.aiBusy = false; this.pendingEvt = null; this.lastCommentTs = Date.now();
    this.PALETTE = ['#E5484D', '#3E7BFA', '#2EBD85', '#EAB308', '#A855F7', '#F97316', '#14B8A6', '#EC4899', '#94A3B8'];
    this.TAGS = ['Skupina', 'Semifinále 1', 'Semifinále 2', 'O 3. místo', 'Finále'];
  }

  componentDidMount() {
    this.onKey = (e) => {
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) this.toggleClock(); }
    };
    window.addEventListener('keydown', this.onKey);
    // Rozhraní pro tv.html, které se hlásí přes window.opener.
    window.WillowCup = {
      attachTv: (doc) => this.attachTv(doc),
      detachTv: (doc) => { if (this.state.tvDoc === doc) this.dropTv(); },
      onKey: this.onKey,
    };
    try { if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => this.forceUpdate(); } } catch (e) {}
    this.lastT = Date.now();
    this.iv = setInterval(() => this.tick(), 250);
    if (this.state.outId) this.applyOutput();
    if (navigator.mediaDevices) navigator.mediaDevices.addEventListener('devicechange', () => this.devicesChanged());
    this.autoStartCamera();
  }

  // ---------- TV window ----------
  async openTv() {
    this.setState({ notice: null });
    if (this.tvWin && !this.tvWin.closed && this.state.tvDoc) { this.tvWin.focus(); return; }
    let pos = 'width=1280,height=720';
    try {
      if (window.getScreenDetails) {
        const d = await window.getScreenDetails();
        const s = d.screens.find(x => x !== d.currentScreen);
        if (s) pos = 'left=' + s.availLeft + ',top=' + s.availTop + ',width=' + s.availWidth + ',height=' + s.availHeight;
      }
    } catch (e) {} // bez povolení se okno otevře tady a na TV se přetáhne ručně
    this.tvWin = window.open('tv.html', 'willowcup-tv', 'popup,' + pos);
    if (!this.tvWin) this.setState({ notice: 'Prohlížeč TV okno zablokoval. Klikni na tlačítko ještě jednou.' });
  }
  attachTv(doc) {
    if (this.state.tvDoc === doc) return;
    this.stopOverlays();
    this.tvWin = doc.defaultView;
    // Čistý kořen: po obnovení režie v TV zůstává starý obsah.
    const root = doc.createElement('div');
    doc.getElementById('tv').replaceChildren(root);
    this.setState({ tvDoc: doc, tvRoot: root });
  }
  dropTv() { this.stopOverlays(); this.setState({ tvDoc: null, tvRoot: null }); }
  // Přehrávaná videa patří jednomu z oken, při jeho změně se musí ukončit.
  stopOverlays() {
    if (this.state.replay) this.closeReplay();
    if (this.state.ad) this.closeAd();
  }

  persist() {
    const s = this.state;
    try {
      localStorage.setItem(STORE, JSON.stringify({
        teams: s.teams, history: s.history, setup: s.setup, match: s.match, so: s.so,
        prefs: { tts: s.tts, siren: s.siren, autoDJ: s.autoDJ, musicVol: s.musicVol, persona: s.persona, voiceName: s.voiceName, ttsRate: s.ttsRate, ttsPitch: s.ttsPitch, ttsEngine: s.ttsEngine, oaiKey: s.oaiKey, oaiVoice: s.oaiVoice, elKey: s.elKey, elVoiceId: s.elVoiceId, commentSec: s.commentSec, outId: s.outId, camId: s.camId, camLabel: s.camLabel },
      }));
    } catch (e) { console.warn('Uložení selhalo:', e); }
  }

  // ---------- clock ----------
  tick() {
    const now = Date.now(); const dt = (now - this.lastT) / 1000; this.lastT = now;
    if (this.tvWin && this.tvWin.closed && this.state.tvDoc) this.dropTv();
    const m = this.state.match;
    const ready = this.canReplay();
    if (ready !== this._ready) { this._ready = ready; this.forceUpdate(); }
    if (m && m.running) {
      if (now - (this._savedAt || 0) > 3000) { this._savedAt = now; this.persist(); }
      m.clock -= dt;
      if (m.clock <= 0) {
        m.clock = 0; m.running = false; this.playBuzzer();
        if (m.period < m.periods) { m.breakAfter = true; this.addEvent('period', 'Konec ' + m.period + '. třetiny'); this.genComment({ type: 'periodEnd' }); }
        else { m.over = true; this.addEvent('end', 'Konec základní hrací doby'); this.genComment({ type: m.sh === m.sa ? 'tie' : 'timeUp' }); }
        if (this.state.autoDJ) this.playRandom();
      }
      const ivMs = this.state.commentSec * 1000;
      if (m.running !== false && now - this.lastCommentTs > ivMs && !this.aiBusy) this.genComment({ type: 'flow' });
      this.forceUpdate();
    }
  }
  fmtClock(s) { return rules.fmtClock(s); }
  toggleClock() {
    const m = this.state.match; if (!m || m.over || m.breakAfter) return;
    if (m.running) { m.running = false; if (this.state.autoDJ) this.playRandom(); }
    else { m.running = true; this.stopMusic(); this.lastT = Date.now(); }
    this.persist(); this.forceUpdate();
  }
  adjustClock(d) { const m = this.state.match; if (!m) return; m.clock = Math.max(0, m.clock + d); this.persist(); this.forceUpdate(); }
  setPeriod(n) {
    const m = this.state.match; if (!m || m.period === n) return;
    if (n > m.periods) m.periods = n;
    m.period = n; m.breakAfter = false; m.over = false;
    if (m.clock <= 0) m.clock = m.periodMin * 60;
    this.addEvent('period', 'Ručně přepnuto na ' + n + '. třetinu');
    this.forceUpdate();
  }
  nextPeriod() {
    const m = this.state.match; if (!m || !m.breakAfter) return;
    m.period += 1; m.clock = m.periodMin * 60; m.breakAfter = false;
    this.addEvent('period', 'Začíná ' + m.period + '. třetina');
    this.genComment({ type: 'periodStart' });
    this.forceUpdate();
  }

  // ---------- match ----------
  tName(id) { const t = this.state.teams.find(t => t.id === id); return t ? t.name : '?'; }
  tColor(id) { const t = this.state.teams.find(t => t.id === id); return t ? t.color : '#94A3B8'; }
  startMatch() {
    const su = this.state.setup;
    if (su.homeId === su.awayId) return;
    const min = Math.max(1, Math.min(30, parseInt(su.min, 10) || 5));
    const match = {
      homeId: su.homeId, awayId: su.awayId, sh: 0, sa: 0, tag: su.tag,
      periods: parseInt(su.periods, 10) || 1, periodMin: min, period: 1,
      clock: min * 60, running: false, events: [], over: false, breakAfter: false, startedAt: Date.now(),
    };
    this.setState({ match, postMatch: null, so: null, endArm: false, intermission: false, goalFlash: null, lastGoal: null }, () => this.persist());
    this.genComment({ type: 'start' });
  }
  addEvent(type, label, teamId) {
    const m = this.state.match; if (!m) return null;
    const ev = {
      id: Date.now() + '' + Math.floor(Math.random() * 1e4),
      t: Date.now(), clock: this.fmtClock(m.clock), period: m.period,
      type, label, teamId: teamId || null,
    };
    m.events.push(ev); this.persist(); this.forceUpdate(); return ev;
  }
  quickEvent(type, label) {
    const m = this.state.match; if (!m) return;
    if (m.running) m.running = false;
    this.addEvent(type, label);
    this.genComment({ type, label });
  }
  goal(side) {
    const m = this.state.match; if (!m) return;
    if (m.running) m.running = false;
    const teamId = side === 'h' ? m.homeId : m.awayId;
    if (side === 'h') m.sh += 1; else m.sa += 1;
    const name = this.tName(teamId);
    this.addEvent('goal', 'Gól – ' + name + ' (' + m.sh + ':' + m.sa + ')', teamId);
    this.playSiren();
    clearTimeout(this.goalTO);
    this.setState({
      goalFlash: { name, line: this.tName(m.homeId) + ' ' + m.sh + ' : ' + m.sa + ' ' + this.tName(m.awayId) },
      lastGoal: { line: name + ' · ' + this.fmtClock(m.clock) + ' (' + m.period + '. tř.)' },
    });
    this.goalTO = setTimeout(() => this.setState({ goalFlash: null }), 4600);
    this.genComment({ type: 'goal', teamName: name });
  }
  undo() {
    const m = this.state.match; if (!m || !m.events.length) return;
    const ev = m.events.pop();
    if (ev.type === 'goal' && ev.teamId) {
      if (ev.teamId === m.homeId) m.sh = Math.max(0, m.sh - 1); else m.sa = Math.max(0, m.sa - 1);
      this.setState({ lastGoal: null, goalFlash: null });
    }
    this.setState({ commentary: { text: 'Rozhodčí ruší poslední zápis: ' + ev.label + '.', ts: Date.now() } });
    this.persist(); this.forceUpdate();
  }
  endMatch() {
    if (!this.state.endArm) { this.setState({ endArm: true }); setTimeout(() => this.setState({ endArm: false }), 3000); return; }
    const m = this.state.match; if (!m) return;
    const rec = {
      id: 'h' + Date.now(), date: Date.now(), tag: m.tag,
      homeId: m.homeId, awayId: m.awayId, sh: m.sh, sa: m.sa,
      so: this.state.so ? true : false,
      events: m.events,
    };
    const post = { ...rec, homeName: this.tName(m.homeId), awayName: this.tName(m.awayId) };
    this.setState({
      history: [...this.state.history, rec], match: null, so: null, endArm: false,
      postMatch: post, intermission: true, lastGoal: null, goalFlash: null,
    }, () => this.persist());
    this.genComment({ type: 'final', post });
  }
  cancelMatch() {
    if (!this.state.cancelArm) { this.setState({ cancelArm: true }); setTimeout(() => this.setState({ cancelArm: false }), 3000); return; }
    this.setState({ match: null, so: null, endArm: false, cancelArm: false, goalFlash: null, lastGoal: null }, () => this.persist());
  }

  // ---------- shootout ----------
  startSO() {
    const m = this.state.match; if (!m) return;
    this.setState({ so: { h: [], a: [], done: false } }, () => this.persist());
    this.addEvent('so', 'Začínají samostatné nájezdy');
    this.genComment({ type: 'soStart' });
  }
  soShot(goal) {
    const so = this.state.so; const m = this.state.match; if (!so || so.done || !m) return;
    const side = so.h.length <= so.a.length ? 'h' : 'a';
    so[side].push(goal);
    const name = this.tName(side === 'h' ? m.homeId : m.awayId);
    this.addEvent('so', 'Nájezd: ' + name + (goal ? ' proměnil!' : ' neproměnil'));
    if (goal) this.genComment({ type: 'soGoal', teamName: name });
    this.forceUpdate();
  }
  soWinner() { return rules.soWinner(this.state.so); }
  soFinish() {
    const w = this.soWinner(); const m = this.state.match; if (!w || !m) return;
    if (w === 'h') m.sh += 1; else m.sa += 1;
    const name = this.tName(w === 'h' ? m.homeId : m.awayId);
    this.state.so.done = true;
    this.addEvent('so', 'Vítězný nájezd – ' + name + ' (' + m.sh + ':' + m.sa + ')');
    this.playSiren();
    this.genComment({ type: 'soWin', teamName: name });
    this.forceUpdate();
  }

  // ---------- camera ----------
  async autoStartCamera() {
    try {
      const p = await navigator.permissions.query({ name: 'camera' });
      if (p.state === 'granted') this.startCamera();
    } catch (e) {}
  }
  openCamera(id) {
    return navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 60 },
        ...(id ? { deviceId: { exact: id } } : {}),
      },
    });
  }
  async startCamera() {
    if (this.camBusy) return;
    this.camBusy = true;
    this.dropCamera();
    try {
      let id = this.state.camId;
      let s = await this.openCamera(id);
      let cams = await this.refreshCams();
      const gopro = cams.find(c => /gopro/i.test(c.label));
      const got = () => s.getVideoTracks()[0].getSettings().deviceId;
      // Při prvním spuštění dostane přednost GoPro před vestavěnou kamerou.
      if (!id && gopro && got() !== gopro.id) {
        s.getTracks().forEach(t => t.stop());
        s = await this.openCamera(gopro.id);
      }
      const track = s.getVideoTracks()[0];
      track.onended = () => {
        this.dropCamera();
        this.camLost = true;
        this.setState({ camErr: 'Kamera se odpojila. Po připojení se spustí sama.' });
      };
      this.camLost = false;
      this.setState({ stream: s, camErr: null, camId: got(), camLabel: track.label }, () => this.persist());
      this.recorder.start(s);
    } catch (e) {
      await this.refreshCams();
      const why = {
        NotAllowedError: 'prohlížeč nemá povolený přístup ke kameře.',
        NotFoundError: 'žádná kamera není připojená.',
        OverconstrainedError: 'vybraná kamera není připojená. Vyber jinou ze seznamu.',
        NotReadableError: 'kameru používá jiný program nebo se nehlásí.',
      }[e.name] || (e.message || e.name);
      this.setState({ camErr: 'Kameru se nepodařilo spustit: ' + why });
    } finally { this.camBusy = false; }
  }
  dropCamera() {
    this.recorder.stop();
    const s = this.state.stream;
    if (s) s.getTracks().forEach(t => { t.onended = null; t.stop(); });
    this.setState({ stream: null });
  }
  async refreshCams() {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const cams = devs.filter(d => d.kind === 'videoinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || ('Kamera ' + (i + 1)) }));
      this.setState({ cams });
      return cams;
    } catch (e) { return []; }
  }
  async devicesChanged() {
    const cams = await this.refreshCams();
    if (this.camLost && cams.some(c => c.id === this.state.camId)) this.startCamera();
  }
  camInfo() {
    const t = this.state.stream && this.state.stream.getVideoTracks()[0]; if (!t) return '';
    const s = t.getSettings();
    return s.width + '×' + s.height + ' · ' + Math.round(s.frameRate || 0) + ' sn./s';
  }

  // ---------- audio output ----------
  async refreshOuts() {
    try {
      // Názvy výstupů prohlížeč prozradí až s povoleným mikrofonem; hned ho zase pustíme.
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      const devs = await navigator.mediaDevices.enumerateDevices();
      s.getTracks().forEach(t => t.stop());
      this.setState({ outErr: null, outs: devs.filter(d => d.kind === 'audiooutput' && d.deviceId !== 'default' && d.deviceId !== 'communications').map(d => ({ id: d.deviceId, label: d.label })) });
    } catch (e) { this.setState({ outErr: 'Výstupy se nepodařilo načíst: ' + (e.message || e.name) }); }
  }
  async applyOutput() {
    const id = this.state.outId;
    try {
      for (const x of [this.musicEl, this.ttsEl, this._ac, this.adRef.current]) if (x && x.setSinkId) await x.setSinkId(id);
      if (this.state.outErr) this.setState({ outErr: null });
    } catch (e) { this.setState({ outErr: 'Vybraný zvukový výstup není dostupný, hraje se do výchozího.' }); }
  }

  // ---------- replay ----------
  // Okamžiky, které musí zůstat v záznamu kvůli sestřihu.
  recMarks() {
    const src = this.state.match || this.state.postMatch;
    return ((src && src.events) || []).map(e => ({ from: e.t - 4000, to: e.t + 8000 }));
  }
  canReplay() { return !!this.state.stream && this.recorder.available() >= 3; }
  // Načte klip do videa a nastaví ho na daný čas. Záznam nemá v hlavičce délku,
  // proto se nejdřív skočí na konec, aby ji prohlížeč zjistil.
  async loadClip(v, clip, offset) {
    if (this.replayUrl) URL.revokeObjectURL(this.replayUrl);
    this.replayUrl = URL.createObjectURL(clip.blob);
    const once = (ev) => new Promise((ok, no) => {
      const done = (f, a) => { clearTimeout(to); v.removeEventListener(ev, yes); v.removeEventListener('error', bad); f(a); };
      const yes = () => done(ok), bad = () => done(no, new Error('video nejde přehrát'));
      const to = setTimeout(() => done(no, new Error('video se nenačetlo')), 8000);
      v.addEventListener(ev, yes); v.addEventListener('error', bad);
    });
    v.muted = true;
    const meta = once('loadedmetadata'); v.src = this.replayUrl; await meta;
    let seek = once('seeked'); v.currentTime = 1e9; await seek;
    const end = isFinite(v.duration) ? v.duration : v.currentTime;
    seek = once('seeked'); v.currentTime = Math.max(0, Math.min(offset(end), end - 0.5)); await seek;
  }
  async openReplay(sec) {
    if (!this.canReplay()) return;
    this.stopOverlays();
    const my = ++this.playToken;
    const now = Date.now();
    const clip = await this.recorder.clip(now - sec * 1000, now);
    if (!clip || my !== this.playToken) return;
    this.setState({ replay: { mode: 'live', slow: false }, reelText: '', notice: null }, async () => {
      const v = this.replayRef.current; if (!v) return;
      try {
        await this.loadClip(v, clip, end => end - sec);
        if (my !== this.playToken) return;
        v.onended = () => this.closeReplay();
        v.playbackRate = this.state.replay && this.state.replay.slow ? 0.5 : 1;
        await v.play();
      } catch (e) { if (my === this.playToken) this.replayFailed(e); }
    });
  }
  replayFailed(e) {
    this.closeReplay();
    this.setState({ notice: 'Záběr se nepodařilo přehrát: ' + (e.message || e.name) });
  }
  toggleSlow() {
    const r = this.state.replay; const v = this.replayRef.current; if (!r || !v) return;
    const slow = !r.slow; v.playbackRate = slow ? 0.5 : 1;
    this.setState({ replay: { ...r, slow } });
  }
  closeReplay() {
    this.playToken++;
    clearTimeout(this.reelTO); this.reelPlan = null;
    const v = this.replayRef.current;
    if (v) { v.pause(); v.onended = null; v.removeAttribute('src'); try { v.load(); } catch (e) {} }
    if (this.replayUrl) { URL.revokeObjectURL(this.replayUrl); this.replayUrl = null; }
    this.setState({ replay: null, reelText: '' });
  }

  // ---------- reel ----------
  async makeReel() {
    const pm = this.state.postMatch;
    if (!pm || this.state.reelBusy) return;
    const segs = this.recorder.segs;
    const evs = (pm.events || []).filter(e => pickSegment(segs, e.t - 3000, e.t, Date.now()));
    if (!evs.length) {
      this.setState({ commentary: { text: 'Sestřih není k dispozici – chybí záznam z kamery.', ts: Date.now() } });
      return;
    }
    this.setState({ reelBusy: true });
    const t0 = evs[0].t; // sekundy v plánu se počítají od první události
    const recSec = e => (e.t - t0) / 1000;
    let plan = null;
    try {
      const list = evs.map(e => Math.round(recSec(e)) + 's záznamu | ' + e.period + '. tř. ' + e.clock + ' | ' + e.label).join('\n');
      const raw = await complete({
        system: 'Jsi ' + this.personaDesc() + ' český TV komentátor rodinného stiga hokeje „ChristmasCup". Odpovídej POUZE platným JSON bez markdownu.',
        messages: [{ role: 'user', content: 'Zápas ' + pm.homeName + ' ' + pm.sh + ':' + pm.sa + ' ' + pm.awayName + ' skončil. Události záznamu:\n' + list + '\n\nVyber 3–6 nejzajímavějších momentů pro TV sestřih (góly mají přednost) a napiš k nim krátké hlášky (max 120 znaků). Vrať JSON: {"intro":"úvodní věta","segments":[{"sec":<sekunda záznamu>,"dur":<4-8>,"text":"hláška"}],"outro":"závěrečná věta"}' }],
        max_tokens: 1200,
      });
      plan = JSON.parse(raw.slice(raw.indexOf('{'), raw.lastIndexOf('}') + 1));
    } catch (e) { plan = null; }
    if (!plan || !Array.isArray(plan.segments) || !plan.segments.length) {
      const picks = evs.filter(e => e.type === 'goal').slice(0, 6);
      if (!picks.length && evs.length) picks.push(evs[evs.length - 1]);
      plan = {
        intro: 'Podívejme se na sestřih zápasu ' + pm.homeName + ' ' + pm.sh + ':' + pm.sa + ' ' + pm.awayName + '!',
        segments: picks.map(e => ({ sec: recSec(e), dur: 6, text: e.label })),
        outro: 'A to je z dnešního zápasu vše. ChristmasCup pokračuje!',
      };
    }
    plan.segments = plan.segments
      .filter(s => typeof s.sec === 'number' && isFinite(s.sec))
      .slice(0, 8)
      .map(s => ({ at: t0 + (s.sec - 3) * 1000, dur: Math.min(10, Math.max(3, Number(s.dur) || 6)), text: String(s.text || '').slice(0, 180) }));
    this.startReel(plan);
  }
  startReel(plan) {
    this.stopOverlays();
    const my = ++this.playToken;
    this.setState({ reelBusy: false, intermission: false, replay: { mode: 'reel', slow: false }, reelText: plan.intro || '', notice: null });
    this.speak(plan.intro);
    this.reelPlan = plan;
    this.reelTO = setTimeout(() => this.reelStep(0, my), 2600);
  }
  async reelStep(i, my) {
    const plan = this.reelPlan; const v = this.replayRef.current;
    if (!plan || !v || my !== this.playToken) return;
    if (i >= plan.segments.length) {
      v.pause();
      this.setState({ reelText: plan.outro || '' }); this.speak(plan.outro);
      this.reelTO = setTimeout(() => this.closeReplay(), 4000);
      return;
    }
    const s = plan.segments[i];
    try {
      const clip = await this.recorder.clip(s.at, s.at + s.dur * 1000);
      if (my !== this.playToken) return;
      if (clip) {
        await this.loadClip(v, clip, () => clip.offset);
        if (my !== this.playToken) return;
        this.setState({ reelText: s.text }); this.speak(s.text);
        await v.play();
      }
      this.reelTO = setTimeout(() => this.reelStep(i + 1, my), clip ? s.dur * 1000 : 0);
    } catch (e) { if (my === this.playToken) this.replayFailed(e); }
  }

  // ---------- AI commentary ----------
  personaDesc() {
    const p = this.state.persona || 'Mix';
    return {
      'Mix': 'vtipný, lehce ironický a občas přehnaně epický',
      'Ironik': 'suše ironický a vtipný',
      'Epik': 'přehnaně dramatický, epický',
      'Seriózní': 'seriózní profesionální',
    }[p] || 'vtipný';
  }
  async genComment(evt) {
    if (this.aiBusy) { if (evt && evt.type !== 'flow') this.pendingEvt = evt; return; }
    this.aiBusy = true; this.lastCommentTs = Date.now();
    let instant = null;
    if (evt && evt.type !== 'flow') {
      instant = this.fallbackLine(evt);
      if (instant) this.setState({ commentary: { text: instant, ts: Date.now() } });
    }
    let text = null;
    try { text = await this.aiText(evt); } catch (e) { text = null; }
    if (!text) text = instant || this.fallbackLine(evt);
    if (text) {
      text = text.trim().replace(/^["„']+|["“']+$/g, '');
      this.setState({ commentary: { text, ts: Date.now() } });
      this.speak(text);
    }
    this.aiBusy = false; this.lastCommentTs = Date.now();
    if (this.pendingEvt) { const p = this.pendingEvt; this.pendingEvt = null; this.genComment(p); }
  }
  async aiText(evt) {
    const st = this.state; const m = st.match; const pm = evt && evt.post;
    const hn = m ? this.tName(m.homeId) : (pm ? pm.homeName : '');
    const an = m ? this.tName(m.awayId) : (pm ? pm.awayName : '');
    let situ = '';
    if (m) situ = 'Stav: ' + hn + ' ' + m.sh + ':' + m.sa + ' ' + an + ', ' + m.period + '. třetina, na hodinách ' + this.fmtClock(m.clock) + ' (' + m.tag + ').';
    else if (pm) situ = 'Zápas skončil: ' + pm.homeName + ' ' + pm.sh + ':' + pm.sa + ' ' + pm.awayName + ' (' + pm.tag + ').';
    const evs = m ? m.events.slice(-6).map(e => e.clock + ' ' + e.label).join('; ') : '';
    const stand = this.standings().slice(0, 6).map((r, i) => (i + 1) + '. ' + r.name + ' ' + r.b + 'b').join(', ');
    const T = {
      start: 'Zápas právě začíná. Přivítej diváky a představ oba soupeře.',
      goal: 'PRÁVĚ PADL GÓL! Skóroval tým ' + (evt && evt.teamName) + '. Gólová hláška!',
      out: 'Puk vyletěl z hrací plochy. Okomentuj to.',
      injury: 'Na ledě leží zraněný hráč (figurka). Okomentuj to s nadsázkou.',
      save: 'Brankář předvedl fantastický zákrok. Okomentuj.',
      scrum: 'Před brankou vypukla šarvátka. Okomentuj.',
      timeout: 'Trenér si bere oddechový čas. Okomentuj.',
      post: 'Puk orazítkoval tyčku! Okomentuj.',
      periodEnd: 'Skončila třetina. Krátké shrnutí.',
      periodStart: 'Začíná další třetina. Navnaď diváky.',
      timeUp: 'Zápas skončil. Krátké zhodnocení vítěze.',
      tie: 'Konec hrací doby a je remíza! Naznač, že přijdou nájezdy.',
      soStart: 'Začínají samostatné nájezdy. Vybuduj napětí.',
      soGoal: 'Nájezd proměnil tým ' + (evt && evt.teamName) + '! Okomentuj.',
      soWin: 'Nájezdy rozhodnuty, vítězí ' + (evt && evt.teamName) + '! Velká hláška.',
      final: 'Zápas byl uložen do tabulky. Rozluč se a pozvi na další zápas.',
      flow: 'Okomentuj průběh hry jednou svěží hláškou, klidně se vrať k dřívějším momentům nebo tabulce.',
    };
    const task = T[(evt && evt.type) || 'flow'] || T.flow;
    const sys = 'Jsi ' + this.personaDesc() + ' český TV komentátor rodinného turnaje ve stolním (stiga) hokeji „ChristmasCup". Hráči jsou členové jedné rodiny a hrají v obýváku, ale ty to komentuješ jako velký hokejový přenos. Piš 1–2 krátké věty, max 160 znaků, česky, bez uvozovek a bez emoji. Používej jména týmů, přeháněj a buduj rivality.';
    const user = situ + (stand ? ' Tabulka: ' + stand + '.' : '') + (evs ? ' Poslední události: ' + evs + '.' : '') + ' ' + task;
    const out = await complete({ system: sys, messages: [{ role: 'user', content: user }], max_tokens: 200 });
    return (out || '').trim() || null;
  }
  fallbackLine(evt) {
    const m = this.state.match;
    const hn = m ? this.tName(m.homeId) : '', an = m ? this.tName(m.awayId) : '';
    const sc = m ? (m.sh + ':' + m.sa) : '';
    const t = (evt && evt.type) || 'flow';
    const pick = (a) => a[Math.floor(Math.random() * a.length)];
    const L = {
      start: ['A je to tady! ' + hn + ' proti ' + an + ' – ať začne bitva o ChristmasCup!', 'Puk je ve hře, ' + hn + ' a ' + an + ' jdou do boje!'],
      goal: ['GÓÓÓL! ' + (evt && evt.teamName) + ' skóruje a na kostce svítí ' + sc + '!', 'Fantastická trefa! ' + (evt && evt.teamName) + ' mění stav na ' + sc + '!'],
      out: ['Puk letí do hlediště! Diváci v první řadě se kryjí kávou.', 'Puk opustil hrací plochu – rozhodčí nařizuje vhazování.'],
      injury: ['Na ledě leží hráč! Lékařský tým (babička s náplastí) už spěchá.', 'Ošklivě to vypadá, hráč zůstává ležet. Snad to figurka rozdýchá.'],
      save: ['Neuvěřitelný zákrok brankáře! Tohle poletí do sestřihů.', 'Jaký zákrok! Betony jako stodola.'],
      scrum: ['Před brankou to vře! Strkanice, emoce, ChristmasCup jak má být.', 'Šarvátka před brankovištěm – rozhodčí uklidňuje vášně.'],
      timeout: ['Oddechový čas. Trenéři kreslí systémy, my doléváme pití.', 'Timeout! Taktická porada u kuchyňského stolu.'],
      post: ['TYČKA! O milimetry! ' + sc + ' zatím platí.', 'Puk orazítkoval tyč – štěstí ve hře.'],
      periodEnd: ['Siréna! Třetina končí za stavu ' + sc + '.', 'Konec třetiny, hráči jdou do kabin (na gauč).'],
      periodStart: ['A pokračujeme! Další třetina je tady.', 'Hráči jsou zpět na ledě, hrajeme dál!'],
      timeUp: ['KONEC! Utkání končí ' + sc + '!', 'Závěrečná siréna! ' + hn + ' ' + sc + ' ' + an + '.'],
      tie: ['Remíza ' + sc + '! Tohle rozhodnou až samostatné nájezdy!', 'Nerozhodně! Diváci se třesou, přijdou nájezdy.'],
      soStart: ['Nájezdy! Jeden na jednoho, nervy z oceli.', 'Samostatné nájezdy – drama vrcholí!'],
      soGoal: ['Proměněno! ' + (evt && evt.teamName) + ' udeřil v nájezdu!', 'Bekhendová klička a gól! ' + (evt && evt.teamName) + '!'],
      soWin: ['Rozhodnuto! ' + (evt && evt.teamName) + ' vítězí v nájezdech!', 'Hrdina nájezdů! ' + (evt && evt.teamName) + ' bere výhru!'],
      final: ['Výsledek je v tabulce. Díky za skvělou podívanou, ChristmasCup pokračuje!', 'Zápas zapsán. Kdo vyzve vítěze příště?'],
      flow: ['Hra se přelévá ze strany na stranu, ' + sc + ' zatím platí.', hn + ' i ' + an + ' hledají skulinku v obraně soupeře.', 'Tempo jak v NHL, jen led je z plastu a diváci mají bačkory.'],
    };
    return pick(L[t] || L.flow);
  }
  speak(t) {
    if (!this.state.tts || !t) return;
    const eng = this.state.ttsEngine || 'browser';
    if (eng === 'browser') this.speakBrowser(t);
    else this.speakCloud(t, eng);
  }
  async speakCloud(t, eng) {
    const my = (this._ttsSeq = (this._ttsSeq || 0) + 1);
    try {
      if (this.ttsEl) this.ttsEl.pause();
      let blob = null;
      if (eng === 'openai') {
        if (!this.state.oaiKey) throw new Error('chybí API klíč');
        const r = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + this.state.oaiKey.trim(), 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: 'gpt-4o-mini-tts', voice: this.state.oaiVoice || 'ash', input: t,
            instructions: 'Mluv česky jako nadšený televizní hokejový komentátor, energicky a s dramatem.',
            response_format: 'mp3',
          }),
        });
        if (!r.ok) throw new Error('OpenAI ' + r.status);
        blob = await r.blob();
      } else {
        if (!this.state.elKey) throw new Error('chybí API klíč');
        const vid = (this.state.elVoiceId || '').trim() || 'JBFqnCBsd6RMkjVDRZzb';
        const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + vid + '?output_format=mp3_44100_128', {
          method: 'POST',
          headers: { 'xi-api-key': this.state.elKey.trim(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: t, model_id: 'eleven_multilingual_v2' }),
        });
        if (!r.ok) throw new Error('ElevenLabs ' + r.status);
        blob = await r.blob();
      }
      if (my !== this._ttsSeq) return;
      const el = this.ttsEl || (this.ttsEl = new Audio());
      if (this._ttsUrl) URL.revokeObjectURL(this._ttsUrl);
      this._ttsUrl = URL.createObjectURL(blob);
      el.src = this._ttsUrl; el.volume = 1;
      if (el.setSinkId && this.state.outId) await el.setSinkId(this.state.outId).catch(() => {});
      el.play().catch(() => {});
      if (this.state.ttsErr) this.setState({ ttsErr: null });
    } catch (e) {
      this.setState({ ttsErr: 'TTS služba selhala (' + (e.message || e.name || e) + ') – použit hlas prohlížeče.' });
      this.speakBrowser(t);
    }
  }
  speakBrowser(t) {
    if (!t || !window.speechSynthesis) return;
    try {
      const u = new SpeechSynthesisUtterance(t);
      u.lang = 'cs-CZ';
      u.rate = this.state.ttsRate || 1.05;
      u.pitch = this.state.ttsPitch == null ? 1 : this.state.ttsPitch;
      const vs = speechSynthesis.getVoices();
      let v = null;
      if (this.state.voiceName) v = vs.find(x => x.name === this.state.voiceName);
      if (!v) v = vs.find(x => x.lang && x.lang.toLowerCase().indexOf('cs') === 0);
      if (v) u.voice = v;
      speechSynthesis.cancel(); speechSynthesis.speak(u);
    } catch (e) {}
  }

  // ---------- sounds ----------
  ac() { if (!this._ac) { const AC = window.AudioContext || window.webkitAudioContext; this._ac = new AC(); if (this.state.outId) this.applyOutput(); } if (this._ac.state === 'suspended') this._ac.resume(); return this._ac; }
  playSiren() {
    if (!this.state.siren) return;
    try {
      const ac = this.ac(); const t = ac.currentTime;
      const g = ac.createGain(); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.4, t + 0.12);
      g.gain.setValueAtTime(0.4, t + 2.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.9);
      [0, -35].forEach(det => {
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.detune.value = det;
        o.frequency.setValueAtTime(380, t);
        o.frequency.linearRampToValueAtTime(660, t + 0.9);
        o.frequency.linearRampToValueAtTime(430, t + 1.5);
        o.frequency.linearRampToValueAtTime(680, t + 2.3);
        o.connect(g); o.start(t); o.stop(t + 3);
      });
    } catch (e) {}
  }
  playBuzzer() {
    if (!this.state.siren) return;
    try {
      const ac = this.ac(); const t = ac.currentTime;
      const g = ac.createGain(); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.45, t + 0.05);
      g.gain.setValueAtTime(0.45, t + 1.1);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
      const o = ac.createOscillator(); o.type = 'square'; o.frequency.value = 185;
      const o2 = ac.createOscillator(); o2.type = 'square'; o2.frequency.value = 233;
      o.connect(g); o2.connect(g); o.start(t); o2.start(t); o.stop(t + 1.45); o2.stop(t + 1.45);
    } catch (e) {}
  }

  // ---------- music ----------
  addTracks(e) {
    const fs = Array.from((e.target && e.target.files) || []);
    if (!fs.length) return;
    const tracks = [...this.state.tracks, ...fs.map((f, i) => ({ id: 'tr' + Date.now() + i, name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }))];
    this.setState({ tracks });
    e.target.value = '';
  }
  playTrack(t) {
    clearInterval(this.fadeIv);
    this.musicEl.src = t.url; this.musicEl.volume = this.state.musicVol;
    this.musicEl.play().catch(() => {});
    this.setState({ nowPlaying: t.name });
    this._lastTrack = t.id;
  }
  playRandom() {
    const ts = this.state.tracks; if (!ts.length) return;
    let pool = ts.filter(t => t.id !== this._lastTrack); if (!pool.length) pool = ts;
    this.playTrack(pool[Math.floor(Math.random() * pool.length)]);
  }
  stopMusic() {
    const el = this.musicEl;
    if (!el.src || el.paused) { if (this.state.nowPlaying) this.setState({ nowPlaying: null }); return; }
    clearInterval(this.fadeIv);
    this.fadeIv = setInterval(() => {
      el.volume = Math.max(0, el.volume - 0.09);
      if (el.volume <= 0.01) { clearInterval(this.fadeIv); el.pause(); }
    }, 70);
    this.setState({ nowPlaying: null });
  }
  musicQuick() {
    if (this.state.nowPlaying) this.stopMusic();
    else this.playRandom();
  }

  // ---------- ad videos ----------
  addVids(e) {
    const fs = Array.from((e.target && e.target.files) || []);
    if (!fs.length) return;
    const vids = [...(this.state.vids || []), ...fs.map((f, i) => ({ id: 'v' + Date.now() + i, name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f) }))];
    this.setState({ vids });
    e.target.value = '';
  }
  playAd(ad) {
    this.stopMusic();
    this.stopOverlays();
    this.setState({ ad: { name: ad.name }, notice: null }, async () => {
      const el = this.adRef.current; if (!el) return;
      el.onended = () => this.closeAd();
      el.onerror = () => { if (el.getAttribute('src')) { this.closeAd(); this.setState({ notice: 'Video „' + ad.name + '“ nejde přehrát.' }); } };
      el.src = ad.url; el.volume = this.state.musicVol; el.muted = false;
      if (this.state.outId) await this.applyOutput();
      try { await el.play(); }
      catch (e) {
        if (e.name !== 'NotAllowedError') return;
        el.muted = true; el.play().catch(() => {});
        this.setState({ notice: 'Prohlížeč pustil video bez zvuku. Klikni jednou do TV okna, příště už zvuk půjde.' });
      }
    });
  }
  playRandomAd() {
    const vs = this.state.vids || [];
    if (!vs.length) {
      this.setState({ commentary: { text: 'Nejdřív nahraj MP4 videa v záložce Média.', ts: Date.now() }, tab: 'hudba' });
      return;
    }
    let pool = vs.filter(v => v.id !== this._lastAd); if (!pool.length) pool = vs;
    const v = pool[Math.floor(Math.random() * pool.length)];
    this._lastAd = v.id;
    this.playAd(v);
  }
  closeAd() {
    const el = this.adRef.current;
    if (el) { el.pause(); el.onended = null; el.onerror = null; el.removeAttribute('src'); try { el.load(); } catch (e) {} }
    this.setState({ ad: null });
  }

  // ---------- tournament data ----------
  standings() { return rules.standings(this.state.teams, this.state.history); }
  playerStats() { return rules.playerStats(this.state.teams, this.state.history, this.state.match); }
  resetData() {
    if (!this.state.resetArm) { this.setState({ resetArm: true }); setTimeout(() => this.setState({ resetArm: false }), 3000); return; }
    try { localStorage.removeItem(STORE); } catch (e) {}
    window.location.reload();
  }

  // ---------- renderVals ----------
  renderVals() {
    const st = this.state; const m = st.match;
    const hn = m ? this.tName(m.homeId) : '', an = m ? this.tName(m.awayId) : '';
    const abbr = (n) => (n || '???').replace(/\s/g, '').slice(0, 3).toUpperCase();
    let statusChip = '';
    if (m) {
      if (st.so && !st.so.done) statusChip = 'NÁJEZDY';
      else if (m.over) statusChip = 'KONEC';
      else if (m.breakAfter) statusChip = 'PŘESTÁVKA';
      else if (!m.running) statusChip = 'PŘERUŠENO';
    }
    const stand = this.standings().map((r, i) => ({
      pos: i + 1, name: r.name, color: r.color, z: r.z, v: r.v, r: r.r, p: r.p, sk: r.gf + ':' + r.ga, b: r.b,
    }));
    const lastH = st.history[st.history.length - 1];
    const tabs = [
      { key: 'zapas', label: 'Zápas', title: 'Řízení zápasu: časomíra, góly, rychlé situace, replaye a nájezdy' },
      { key: 'turnaj', label: 'Turnaj', title: 'Týmy a jejich barvy, tabulka skupiny, play-off pavouk, statistiky a historie' },
      { key: 'hudba', label: 'Média', title: 'Hudba do přestávek a reklamní MP4 videa' },
      { key: 'nastaveni', label: 'Další', title: 'Hlasový komentátor, zvuky a správa dat' },
    ].map(t => ({
      label: t.label, title: t.title,
      onClick: () => this.setState({ tab: t.key }),
      style: {
        flex: '1 1 0', padding: '11px 4px', border: 'none', cursor: 'pointer', background: 'transparent',
        borderBottom: st.tab === t.key ? '2px solid #D9A441' : '2px solid transparent',
        color: st.tab === t.key ? '#F4D998' : '#8FA3BC',
        fontFamily: "'Barlow',sans-serif", fontWeight: 700, fontSize: '13.5px', letterSpacing: '0.5px',
      },
    }));
    const QE = [
      { t: 'out', l: 'Puk mimo plochu', d: 'Puk vyletěl ze stolu: zastaví čas, zapíše se do logu a komentátor to okomentuje' },
      { t: 'injury', l: 'Zraněný hráč', d: 'Figurka zůstala ležet: zastaví čas a spustí dramatický komentář o zraněném hráči' },
      { t: 'save', l: 'Skvělý zákrok', d: 'Paráda brankáře: zapíše se do logu a komentátor ji pochválí' },
      { t: 'post', l: 'Tyčka!', d: 'Puk orazítkoval tyč: zastaví čas, zapíše se a okomentuje' },
      { t: 'scrum', l: 'Šarvátka', d: 'Strkanice před brankou: zastaví čas a komentátor přilévá olej do ohně' },
      { t: 'timeout', l: 'Oddechový čas', d: 'Taktická porada: zastaví čas, ideální chvíle pustit hudbu nebo reklamu' },
    ];
    const so = st.so;
    const soTurnSide = so ? (so.h.length <= so.a.length ? 'h' : 'a') : 'h';
    const soDots = (arr, total) => {
      let s = arr.map(g => g ? '●' : '○').join(' ');
      for (let i = arr.length; i < Math.max(3, total); i++) s += (s ? ' ' : '') + '·';
      return s;
    };
    const soW = this.soWinner();
    const bracket = ['Semifinále 1', 'Semifinále 2', 'O 3. místo', 'Finále'].map(tag => {
      const hh = [...st.history].reverse().find(x => x.tag === tag);
      return { title: tag.toUpperCase(), line: hh ? this.tName(hh.homeId) + ' ' + hh.sh + ':' + hh.sa + ' ' + this.tName(hh.awayId) : '— zatím neodehráno' };
    });
    const canReplay = this.canReplay();
    const saved = st.camId && !st.cams.some(x => x.id === st.camId) ? [{ id: st.camId, label: (st.camLabel || 'Uložená kamera') + ' (nepřipojeno)' }] : [];
    const evSrc = m ? m.events : (st.postMatch ? st.postMatch.events : []);

    return {
      replayRef: this.replayRef, adRef: this.adRef,
      // stage
      stream: st.stream,
      showStart: !st.stream && !m && !st.intermission,
      noCamBg: !st.stream,
      camErr: st.camErr, camInfo: this.camInfo(), notice: st.notice,
      onStartCam: () => this.startCamera(),
      tvOn: !!st.tvDoc, onOpenTv: () => this.openTv(),
      // score bug
      bugOn: !!m,
      homeAbbr: abbr(hn), awayAbbr: abbr(an),
      homeColor: m ? this.tColor(m.homeId) : '#94A3B8', awayColor: m ? this.tColor(m.awayId) : '#94A3B8',
      homeName: hn, awayName: an,
      scoreH: m ? m.sh : 0, scoreA: m ? m.sa : 0,
      clockDisplay: m ? this.fmtClock(m.clock) : '00:00',
      periodDisplay: m ? (m.period + '/' + m.periods + ' TŘETINA') : '',
      statusChip,
      // goal flash
      goalOn: !!st.goalFlash,
      goalTeamName: st.goalFlash ? st.goalFlash.name : '',
      goalScoreLine: st.goalFlash ? st.goalFlash.line : '',
      lastGoalOn: !!st.lastGoal, lastGoalLine: st.lastGoal ? st.lastGoal.line : '',
      // commentary
      commentLabel: 'KOMENTÁŘ · STUDIO CHRISTMASCUP',
      commentText: st.commentary.text,
      // replay
      replayOn: !!st.replay,
      replayBadge: st.replay && st.replay.mode === 'reel' ? 'SESTŘIH' : 'REPLAY',
      reelOn: !!st.replay && st.replay.mode === 'reel',
      reelText: st.reelText,
      slowLabel: st.replay && st.replay.slow ? 'Rychlost 1×' : 'Zpomalit 0,5×',
      onToggleSlow: () => this.toggleSlow(),
      onCloseReplay: () => this.closeReplay(),
      onReplay5: () => this.openReplay(5), onReplay10: () => this.openReplay(10), onReplay15: () => this.openReplay(15),
      replayDisabled: !canReplay,
      replayHint: canReplay ? '' : 'Dostupné pár sekund po spuštění kamery.',
      // intermission
      intermissionOn: st.intermission,
      onToggleIntermission: () => this.setState({ intermission: !st.intermission }),
      intermissionBtnLabel: st.intermission ? 'Skrýt tabulku z TV' : 'Ukázat tabulku na TV',
      standRows: stand,
      lastResultLine: lastH ? ('Poslední zápas: ' + this.tName(lastH.homeId) + ' ' + lastH.sh + ':' + lastH.sa + ' ' + this.tName(lastH.awayId) + (lastH.so ? ' po nájezdech' : '')) : '',
      // shootout
      soOn: !!so && !so.done,
      soRows: so && m ? [
        { name: hn, color: this.tColor(m.homeId), dots: soDots(so.h, so.a.length) },
        { name: an, color: this.tColor(m.awayId), dots: soDots(so.a, so.h.length) },
      ] : [],
      soAvailable: !!m && m.over && m.sh === m.sa && !so,
      onStartSO: () => this.startSO(),
      soTurnLabel: so && m ? ('jede ' + (soTurnSide === 'h' ? hn : an)) : '',
      onSOGoal: () => this.soShot(true), onSOMiss: () => this.soShot(false),
      soWinnerLine: soW && m ? ('Ukončit nájezdy – vítěz ' + this.tName(soW === 'h' ? m.homeId : m.awayId)) : '',
      onSOFinish: () => this.soFinish(),
      // tabs
      tabRows: tabs,
      isTabZapas: st.tab === 'zapas', isTabTurnaj: st.tab === 'turnaj',
      isTabHudba: st.tab === 'hudba', isTabDalsi: st.tab === 'nastaveni',
      // setup
      noMatch: !m, hasMatch: !!m,
      teamOpts: st.teams.map(t => ({ id: t.id, name: t.name })),
      tagOpts: this.TAGS,
      setupHome: st.setup.homeId, setupAway: st.setup.awayId, setupTag: st.setup.tag,
      setupPeriods: st.setup.periods, setupMin: st.setup.min,
      onSetupHome: (e) => this.setState({ setup: { ...st.setup, homeId: e.target.value } }),
      onSetupAway: (e) => this.setState({ setup: { ...st.setup, awayId: e.target.value } }),
      onSetupTag: (e) => this.setState({ setup: { ...st.setup, tag: e.target.value } }),
      onSetupPeriods: (e) => this.setState({ setup: { ...st.setup, periods: e.target.value } }),
      onSetupMin: (e) => this.setState({ setup: { ...st.setup, min: e.target.value } }),
      onStartMatch: () => this.startMatch(),
      startDisabled: st.setup.homeId === st.setup.awayId,
      startHint: st.setup.homeId === st.setup.awayId ? 'Vyber dva různé týmy.' : '',
      // post match
      postOn: !!st.postMatch,
      postLine: st.postMatch ? (st.postMatch.homeName + ' ' + st.postMatch.sh + ' : ' + st.postMatch.sa + ' ' + st.postMatch.awayName) : '',
      onMakeReel: () => this.makeReel(),
      reelDisabled: st.reelBusy,
      reelBtnLabel: st.reelBusy ? 'Střihač pracuje…' : 'Vytvořit sestřih zápasu',
      // controls
      clockBtnLabel: m && m.running ? 'Přerušit hru' : 'Spustit hru',
      clockBtnBg: m && m.running ? '#E5A13C' : '#2EBD85',
      onToggleClock: () => this.toggleClock(),
      onPlus10: () => this.adjustClock(10), onMinus10: () => this.adjustClock(-10),
      periodChips: m ? Array.from({ length: Math.max(3, m.periods) }, (x, i) => {
        const n = i + 1; const act = m.period === n;
        return {
          label: n + '.',
          onClick: () => this.setPeriod(n),
          style: {
            flex: '1 1 0', padding: '8px 4px', borderRadius: '7px', cursor: 'pointer',
            border: act ? '1px solid #D9A441' : '1px solid #26384F',
            background: act ? '#2A2313' : '#152435',
            color: act ? '#F4D998' : '#9FB1C6',
            fontWeight: 700, fontSize: '13px', fontFamily: "'Barlow',sans-serif",
          },
        };
      }) : [],
      periodBtnOn: !!m && m.breakAfter,
      onNextPeriod: () => this.nextPeriod(),
      onGoalH: () => this.goal('h'), onGoalA: () => this.goal('a'),
      quickEvents: QE.map(q => ({ label: q.l, title: q.d, onClick: () => this.quickEvent(q.t, q.l) })),
      onUndo: () => this.undo(),
      endLabel: st.endArm ? 'Opravdu uložit?' : 'Ukončit a uložit',
      onEnd: () => this.endMatch(),
      cancelLabel: st.cancelArm ? 'Opravdu zrušit?' : 'Zrušit zápas',
      onCancelMatch: () => this.cancelMatch(),
      // event log
      evLogOn: evSrc.length > 0,
      evRows: [...evSrc].reverse().map(e => ({ id: e.id, when: e.period + '. tř. ' + e.clock, label: e.label })),
      // teams
      teamRows: st.teams.map(t => ({
        name: t.name, color: t.color,
        onName: (e) => {
          const teams = st.teams.map(x => x.id === t.id ? { ...x, name: e.target.value } : x);
          this.setState({ teams }, () => this.persist());
        },
        onColor: () => {
          const i = this.PALETTE.indexOf(t.color);
          const c = this.PALETTE[(i + 1) % this.PALETTE.length];
          const teams = st.teams.map(x => x.id === t.id ? { ...x, color: c } : x);
          this.setState({ teams }, () => this.persist());
        },
        onDel: () => {
          if (st.teams.length <= 2) return;
          this.setState({ teams: st.teams.filter(x => x.id !== t.id) }, () => this.persist());
        },
      })),
      onAddTeam: () => {
        const id = 'tm' + Date.now();
        const color = this.PALETTE[st.teams.length % this.PALETTE.length];
        this.setState({ teams: [...st.teams, { id, name: 'Nový tým', color }] }, () => this.persist());
      },
      // bracket / stats / history
      bracketRows: bracket,
      statRows: this.playerStats().map(s => ({ name: s.name, color: s.color, z: s.z, v: s.v, g: s.g })),
      histEmpty: !st.history.length,
      histRows: [...st.history].reverse().map(h => ({
        line: this.tName(h.homeId) + ' ' + h.sh + ' : ' + h.sa + ' ' + this.tName(h.awayId) + (h.so ? ' (sn)' : ''),
        sub: h.tag + ' · ' + new Date(h.date).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }),
        onDel: () => this.setState({ history: st.history.filter(x => x.id !== h.id) }, () => this.persist()),
      })),
      // music
      onMusicFiles: (e) => this.addTracks(e),
      trackRows: st.tracks.map(t => ({
        name: t.name,
        onPlay: () => this.playTrack(t),
        onDel: () => { if (st.nowPlaying === t.name) this.stopMusic(); this.setState({ tracks: st.tracks.filter(x => x.id !== t.id) }); },
      })),
      nowPlaying: st.nowPlaying,
      onSkipTrack: () => this.playRandom(),
      musicQuickLabel: st.nowPlaying ? 'Zastavit hudbu' : 'Pustit hudbu',
      onMusicQuick: () => this.musicQuick(),
      autoDJLabel: 'Auto DJ při přerušení: ' + (st.autoDJ ? 'zapnuto' : 'vypnuto'),
      onAutoDJ: () => this.setState({ autoDJ: !st.autoDJ }, () => this.persist()),
      musicVol: st.musicVol,
      onMusicVol: (e) => {
        const v = parseFloat(e.target.value);
        this.setState({ musicVol: v }, () => this.persist());
        if (!this.musicEl.paused) this.musicEl.volume = v;
      },
      // settings
      camOpts: [...(st.camId ? [] : [{ id: '', label: 'Automaticky (GoPro, pokud je připojená)' }]), ...saved, ...st.cams],
      camId: st.camId,
      onCamPick: (e) => this.setState({ camId: e.target.value }, () => this.startCamera()),
      onRefreshCams: () => this.refreshCams(),
      commentSec: st.commentSec,
      onCommentSec: (e) => this.setState({ commentSec: parseInt(e.target.value, 10) }, () => this.persist()),
      outId: st.outId, outErr: st.outErr,
      outOpts: [{ id: '', label: 'Zvuk: výchozí výstup Windows' }, ...(st.outId && !st.outs.some(o => o.id === st.outId) ? [{ id: st.outId, label: 'Zvuk: uložený výstup' }] : []), ...st.outs.map(o => ({ id: o.id, label: 'Zvuk: ' + o.label }))],
      onOutPick: (e) => this.setState({ outId: e.target.value }, () => { this.persist(); this.applyOutput(); }),
      onRefreshOuts: () => this.refreshOuts(),
      ttsOn: !!st.tts,
      ttsEngine: st.ttsEngine || 'browser',
      onTtsEngine: (e) => this.setState({ ttsEngine: e.target.value, ttsErr: null }, () => this.persist()),
      engBrowser: (st.ttsEngine || 'browser') === 'browser',
      engOpenAI: st.ttsEngine === 'openai',
      engEleven: st.ttsEngine === 'eleven',
      oaiKey: st.oaiKey || '',
      onOaiKey: (e) => this.setState({ oaiKey: e.target.value, ttsErr: null }, () => this.persist()),
      oaiVoice: st.oaiVoice || 'ash',
      onOaiVoice: (e) => this.setState({ oaiVoice: e.target.value }, () => { this.persist(); this.speak('Tak tomuhle říkám hlas jako zvon!'); }),
      elKey: st.elKey || '',
      onElKey: (e) => this.setState({ elKey: e.target.value, ttsErr: null }, () => this.persist()),
      elVoiceId: st.elVoiceId || '',
      onElVoiceId: (e) => this.setState({ elVoiceId: e.target.value }, () => this.persist()),
      ttsErr: st.ttsErr,
      voiceOpts: (() => {
        let vs = [];
        try { vs = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) {}
        const opts = [...vs].sort((a, b) => {
          const ac = a.lang && a.lang.toLowerCase().indexOf('cs') === 0 ? 0 : 1;
          const bc = b.lang && b.lang.toLowerCase().indexOf('cs') === 0 ? 0 : 1;
          return ac - bc || a.name.localeCompare(b.name);
        }).map(v => ({ id: v.name, label: (v.lang && v.lang.toLowerCase().indexOf('cs') === 0 ? '★ ' : '') + v.name + ' (' + v.lang + ')' }));
        return [{ id: '', label: 'Automaticky (první český hlas)' }, ...opts];
      })(),
      voiceSel: st.voiceName || '',
      onVoicePick: (e) => this.setState({ voiceName: e.target.value }, () => { this.persist(); this.speak('Tak tomuhle říkám hlas jako zvon!'); }),
      ttsRate: st.ttsRate || 1.05,
      onTtsRate: (e) => this.setState({ ttsRate: parseFloat(e.target.value) }, () => this.persist()),
      ttsPitch: st.ttsPitch == null ? 1 : st.ttsPitch,
      onTtsPitch: (e) => this.setState({ ttsPitch: parseFloat(e.target.value) }, () => this.persist()),
      onTtsTest: () => { this.setState({ ttsErr: null }); this.speak('Vítejte u přenosu ChristmasCup! Puk je ve hře a my se máme na co těšit.'); },
      personaSel: st.persona || 'Mix',
      onPersona: (e) => this.setState({ persona: e.target.value }, () => this.persist()),
      ttsLabel: 'Hlasový komentátor (TTS): ' + (st.tts ? 'zapnuto' : 'vypnuto'),
      onTts: () => this.setState({ tts: !st.tts }, () => this.persist()),
      sirenLabel: 'Gólová siréna a buzzer: ' + (st.siren ? 'zapnuto' : 'vypnuto'),
      onSiren: () => this.setState({ siren: !st.siren }, () => this.persist()),
      resetLabel: st.resetArm ? 'Opravdu smazat vše?' : 'Smazat všechna data turnaje',
      onResetData: () => this.resetData(),
      // ads
      adOn: !!st.ad,
      onCloseAd: () => this.closeAd(),
      onVidFiles: (e) => this.addVids(e),
      onPlayAd: () => this.playRandomAd(),
      vidRows: (st.vids || []).map(v => ({
        name: v.name,
        onPlay: () => this.playAd(v),
        onDel: () => { if (st.ad && st.ad.name === v.name) this.closeAd(); this.setState({ vids: (st.vids || []).filter(x => x.id !== v.id) }); },
      })),
    };
  }

  render() {
    const v = this.renderVals();
    return html`<${Fragment}>
      <${Panel} v=${v} />
      ${this.state.tvRoot ? ReactDOM.createPortal(html`<${Stage} v=${v} main=${true} />`, this.state.tvRoot) : null}
    </>`;
  }
}

ReactDOM.createRoot(document.getElementById('app')).render(html`<${App} />`);
