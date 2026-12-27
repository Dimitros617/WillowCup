// Kamera, průběžný záznam a ukládání záběrů z událostí na disk.
import { SegmentRecorder, BEFORE_MS, AFTER_MS } from './recorder.js';
import { WEIGHT } from './summary.js';
import * as store from './store.js';

export class Camera {
  constructor(app) {
    this.app = app;
    this.recorder = new SegmentRecorder(() => this.marks());
    this.jobs = new Map(); // id události → probíhající ukládání
  }

  async init() {
    if (!navigator.mediaDevices) return;
    navigator.mediaDevices.addEventListener('devicechange', () => this.devicesChanged());
    try {
      const p = await navigator.permissions.query({ name: 'camera' });
      if (p.state === 'granted') this.start();
    } catch (e) {}
  }
  open(id) {
    return navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 60 },
        ...(id ? { deviceId: { exact: id } } : {}),
      },
    });
  }
  async start() {
    if (this.busy) return;
    this.busy = true;
    this.stop();
    const app = this.app;
    try {
      const id = app.state.camId;
      let s = await this.open(id);
      const cams = await this.refresh();
      const gopro = cams.find(c => /gopro/i.test(c.label));
      const got = () => s.getVideoTracks()[0].getSettings().deviceId;
      // Při prvním spuštění dostane přednost GoPro před vestavěnou kamerou.
      if (!id && gopro && got() !== gopro.id) {
        s.getTracks().forEach(t => t.stop());
        s = await this.open(gopro.id);
      }
      const track = s.getVideoTracks()[0];
      track.onended = () => {
        this.stop();
        this.lost = true;
        app.setState({ camErr: 'Kamera se odpojila. Po připojení se spustí sama.' });
      };
      this.lost = false;
      app.setState({ stream: s, camErr: null, camId: got(), camLabel: track.label }, () => app.persist());
      this.recorder.start(s);
      this.startMic(s); // bez čekání: obraz se nahrává, i když mikrofon chybí nebo čeká na povolení
    } catch (e) {
      await this.refresh();
      const why = {
        NotAllowedError: 'prohlížeč nemá povolený přístup ke kameře.',
        NotFoundError: 'žádná kamera není připojená.',
        OverconstrainedError: 'vybraná kamera není připojená. Vyber jinou v Nastavení.',
        NotReadableError: 'kameru používá jiný program nebo se nehlásí.',
      }[e.name] || (e.message || e.name);
      this.lost = ['NotFoundError', 'OverconstrainedError'].includes(e.name); // připojí se později
      app.setState({ camErr: 'Kameru se nepodařilo spustit: ' + why });
    } finally { this.busy = false; }
  }
  // Zvuk z místnosti jde jen do záznamů. Na TV ani do replaye ne, jinak by v místnosti pískala zpětná vazba.
  // micId: '' = výchozí mikrofon, 'off' = bez zvuku, jinak konkrétní zařízení
  async startMic(cam = this.app.state.stream) { // hned po startu kamery ještě stream ve stavu není
    this.stopMic();
    const no = this.micNo, app = this.app, id = app.state.micId;
    if (id === 'off' || !cam) return;
    try {
      // Bez úprav prohlížeče: potlačení šumu a ozvěny by z nahrávky vymazalo jásot i hudbu.
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, ...(id ? { deviceId: { exact: id } } : {}) } });
      const track = mic.getAudioTracks()[0];
      if (no !== this.micNo) { // kamera se mezitím vypnula nebo se vybral jiný mikrofon
        track.stop(); return;
      }
      this.mic = track;
      track.onended = () => { this.stopMic(); this.micLost = true; this.recorder.start(cam); app.setState({ micErr: 'Mikrofon se odpojil, záznamy jsou bez zvuku.' }); };
      this.recorder.start(new MediaStream([...cam.getVideoTracks(), track]));
      app.setState({ micErr: null, micLabel: track.label || 'mikrofon' });
      this.refresh(); // názvy mikrofonů jsou vidět až po povolení
    } catch (e) {
      if (no !== this.micNo) return;
      this.micLost = ['NotFoundError', 'OverconstrainedError'].includes(e.name);
      app.setState({ micErr: 'Záznamy jsou bez zvuku: ' + ({ NotAllowedError: 'prohlížeč nemá povolený mikrofon.', NotFoundError: 'žádný mikrofon není připojený.', OverconstrainedError: 'vybraný mikrofon není připojený.' }[e.name] || (e.message || e.name)) });
    }
  }
  stopMic() {
    this.micNo = (this.micNo || 0) + 1; this.micLost = false;
    if (this.mic) { this.mic.onended = null; this.mic.stop(); this.mic = null; }
    this.app.setState({ micLabel: '', micErr: null });
  }
  pickMic() {
    if (!this.app.state.stream) return;
    if (this.mic) this.recorder.start(this.app.state.stream); // než se nový mikrofon ohlásí, nahrává se bez zvuku
    this.startMic();
  }
  stop() {
    this.recorder.stop();
    this.stopMic();
    const s = this.app.state.stream;
    if (s) s.getTracks().forEach(t => { t.onended = null; t.stop(); });
    this.app.setState({ stream: null });
  }
  async refresh() {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const cams = devs.filter(d => d.kind === 'videoinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || ('Kamera ' + (i + 1)) }));
      const mics = devs.filter(d => d.kind === 'audioinput' && d.deviceId && !['default', 'communications'].includes(d.deviceId)).map((d, i) => ({ id: d.deviceId, label: d.label || ('Mikrofon ' + (i + 1)) }));
      this.app.setState({ cams, mics });
      return cams;
    } catch (e) { return []; }
  }
  async devicesChanged() {
    const cams = await this.refresh();
    const id = this.app.state.camId;
    if (this.lost && (id ? cams.some(c => c.id === id) : cams.length)) this.start();
    else if (this.micLost && (this.app.state.micId ? this.app.state.mics.some(m => m.id === this.app.state.micId) : this.app.state.mics.length)) this.startMic();
  }
  info() {
    const s = this.app.state.stream;
    const t = s && s.getVideoTracks()[0]; if (!t) return '';
    const x = t.getSettings();
    return x.width + '×' + x.height + ' · ' + Math.round(x.frameRate || 0) + ' sn./s';
  }
  canReplay() { return !!this.app.state.stream && this.recorder.available() >= 3; }

  // ---------- záběry ----------
  marks() { return [...this.jobs.values()].map(j => ({ from: j.t - BEFORE_MS, to: j.t + AFTER_MS })); }
  saveEvent(ev, matchId) {
    if (!WEIGHT[ev.type]) return;
    if (!this.app.state.stream) { this.app.toast('Kamera neběží, záběr se neuložil'); return; }
    const job = { t: ev.t };
    job.done = this.store(ev, matchId, job).catch(e => {
      this.app.setState({ notice: 'Záběr „' + ev.label + '“ se nepodařilo uložit: ' + e.message });
    }).finally(() => this.jobs.delete(ev.id));
    this.jobs.set(ev.id, job);
  }
  async store(ev, matchId, job) {
    await new Promise(r => setTimeout(r, AFTER_MS));
    if (job.cancelled) return;
    const clip = await this.recorder.clip(ev.t - BEFORE_MS, ev.t + AFTER_MS - 500);
    if (!clip) throw new Error('kamera v tu chvíli nenahrávala');
    const saved = await store.saveClip(ev.id, matchId, (ev.t - clip.startedAt) / 1000, clip.blob);
    if (job.cancelled) { await store.deleteClip(ev.id); return; }
    this.app.setState(s => ({ clips: [...s.clips, saved] }));
  }
  drop(evId) {
    const job = this.jobs.get(evId); if (job) job.cancelled = true;
    if (this.app.state.clips.some(c => c.id === evId)) {
      this.app.setState(s => ({ clips: s.clips.filter(c => c.id !== evId) }));
      store.deleteClip(evId).catch(() => {});
    }
  }
  settled() { return Promise.all([...this.jobs.values()].map(j => j.done)); }
}
