// Kamera, průběžný záznam a ukládání záběrů z událostí na disk.
import { SegmentRecorder } from './recorder.js';
import { WEIGHT } from './summary.js';
import * as store from './store.js';

const AFTER = 3500; // kolik ms po stisku tlačítka se ještě natáčí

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
  stop() {
    this.recorder.stop();
    const s = this.app.state.stream;
    if (s) s.getTracks().forEach(t => { t.onended = null; t.stop(); });
    this.app.setState({ stream: null });
  }
  async refresh() {
    try {
      const devs = await navigator.mediaDevices.enumerateDevices();
      const cams = devs.filter(d => d.kind === 'videoinput' && d.deviceId).map((d, i) => ({ id: d.deviceId, label: d.label || ('Kamera ' + (i + 1)) }));
      this.app.setState({ cams });
      return cams;
    } catch (e) { return []; }
  }
  async devicesChanged() {
    const cams = await this.refresh();
    const id = this.app.state.camId;
    if (this.lost && (id ? cams.some(c => c.id === id) : cams.length)) this.start();
  }
  info() {
    const s = this.app.state.stream;
    const t = s && s.getVideoTracks()[0]; if (!t) return '';
    const x = t.getSettings();
    return x.width + '×' + x.height + ' · ' + Math.round(x.frameRate || 0) + ' sn./s';
  }
  canReplay() { return !!this.app.state.stream && this.recorder.available() >= 3; }

  // ---------- záběry ----------
  marks() { return [...this.jobs.values()].map(j => ({ from: j.t - 9000, to: j.t + AFTER })); }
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
    await new Promise(r => setTimeout(r, AFTER));
    if (job.cancelled) return;
    const clip = await this.recorder.clip(ev.t - 9000, ev.t + AFTER - 500);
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
