// Co právě běží na TV místo živé kamery: replay, souhrn, reklama, titulky, tabulka.
import { planSummary, bestGoals, clipText, frameTexts } from './summary.js';
import { aiSummary } from './commentary.js';
import * as store from './store.js';
import { podium, draw } from './rules.js';
import { TRACKS } from './music.js';

export const WIPE_MS = 420; // musí odpovídat délce animace v style.css
const READ_MS = 700; // jak dlouho pás stojí, aby šel nápis přečíst
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const TABLE = ['VÝSLEDKOVÁ TABULKA', 'pořadí turnaje'], AD = ['REKLAMA', 'hned jsme zpátky'];

export class Program {
  constructor(app) { this.app = app; this.run = 0; }

  set(patch) { return new Promise(r => this.app.setState(patch, r)); }
  start() { this.app.setState({ countdown: null, notice: null }); this.skipNow(); return ++this.run; }
  alive(run) { return run === this.run; }
  get summing() { return !!this.sumRun && this.sumRun === this.run; } // souhrn běží, nebo se právě rozjíždí
  // Přehrává se něco, co bez okna s videem nemůže pokračovat?
  get needsVideo() { const s = this.app.state; return !!(s.replay || s.reel || (s.ad && !s.ad.spot) || s.wipe === 'in'); }
  get busy() { const s = this.app.state; return !!(s.replay || s.ad || s.card || s.scene || s.intermission || s.wipe === 'in'); }

  // Pás překryje obraz, pod ním proběhne změna a pak odjede. Drží tak dlouho,
  // dokud není nový obraz připravený. Nápis title a sub říká, co přijde.
  async wipe(run, title, sub, change, read = READ_MS) {
    if (!this.alive(run)) return false;
    const wipeText = { title, sub };
    if (this.app.state.wipe !== 'in') { this.app.sound.whoosh(); await this.set({ wipe: 'in', wipeText }); await sleep(WIPE_MS); }
    else await this.set({ wipeText });
    await sleep(read); // až potom změna, ať pod pásem neutíká video
    let ok = this.alive(run);
    if (ok) {
      try { await change(); } catch (e) {
        ok = false;
        if (this.alive(run)) { await this.clear(); this.app.setState({ notice: 'Záběr se nepodařilo přehrát: ' + (e.message || e.name) }); }
      }
    }
    if (!this.alive(run)) return false; // převzal to jiný přechod, dokončí ho on
    await this.set({ wipe: 'out' });
    setTimeout(() => { if (this.app.state.wipe === 'out') this.app.setState({ wipe: null }); }, WIPE_MS);
    return ok;
  }

  // Ukončí videa a vrátí stav na živou kameru, bez animace.
  clear() {
    const { replayRef, adRef } = this.app;
    [replayRef.current, adRef.current].forEach(v => {
      if (!v) return;
      v.onended = v.onerror = null; v.pause(); v.removeAttribute('src'); try { v.load(); } catch (e) {}
    });
    if (this.url) { URL.revokeObjectURL(this.url); this.url = null; }
    if (this.spotOn) { this.spotOn = false; this.app.sound.hush(); this.app.sound.stopMusic(); }
    return this.set({ replay: null, reel: null, ad: null, card: null, scene: null, intermission: false });
  }
  // Tvrdé ukončení, když zmizí okno s videem.
  abort() { this.start(); if (this.app.state.ytMusic) this.app.sound.stopMusic(); this.app.sound.hush(); this.clear(); this.app.setState({ wipe: null }); }
  live() {
    const summary = !!this.app.state.reel;
    const run = this.start();
    if (summary) this.app.sound.hush();
    if (this.party) { this.party = false; this.app.sound.hush(); this.app.sound.stopMusic(); }
    const m = this.app.state.match;
    return this.wipe(run, 'ŽIVĚ', m && !m.over ? 'zpět do hry' : 'zpět ke stolu', () => this.clear(), 250); // hra nečeká
  }

  // Načte klip a nastaví ho na daný čas. Záznam nemá v hlavičce délku, proto se
  // nejdřív skočí na konec, aby ji prohlížeč zjistil.
  async load(blob, at) {
    this.end = null;
    const v = this.app.replayRef.current; if (!v) throw new Error('okno s videem je zavřené');
    if (this.url) URL.revokeObjectURL(this.url);
    this.url = URL.createObjectURL(blob);
    const once = (ev) => new Promise((ok, no) => {
      const done = (f, a) => { clearTimeout(to); v.removeEventListener(ev, yes); v.removeEventListener('error', bad); f(a); };
      const yes = () => done(ok), bad = () => done(no, new Error('video nejde přehrát'));
      const to = setTimeout(() => done(no, new Error('video se nenačetlo')), 8000);
      v.addEventListener(ev, yes); v.addEventListener('error', bad);
    });
    v.muted = true; v.onended = null;
    const meta = once('loadedmetadata'); v.src = this.url; await meta;
    let seek = once('seeked'); v.currentTime = 1e9; await seek;
    const end = isFinite(v.duration) ? v.duration : v.currentTime;
    seek = once('seeked'); v.currentTime = Math.max(0, Math.min(at(end), end - 0.5)); await seek;
    v.playbackRate = 1; this.end = end;
    return v;
  }
  // Kolik skutečných sekund replaye zbývá, zpomalený trvá déle.
  left() {
    const v = this.app.replayRef.current;
    return !v || !this.end ? null : v.ended ? 0 : Math.max(0, (this.end - v.currentTime) / v.playbackRate);
  }

  // ---------- replay ----------
  async replay(sec) {
    if (!this.app.camera.canReplay()) return;
    const run = this.start();
    const now = Date.now();
    const clip = this.app.camera.recorder.clip(now - sec * 1000, now);
    await this.wipe(run, 'REPLAY', `posledních ${sec} sekund`, async () => {
      await this.clear();
      const c = await clip; if (!c) throw new Error('záznam ještě není k dispozici');
      await this.set({ replay: { mode: 'live', slow: false } });
      const v = await this.load(c.blob, end => end - sec);
      if (!this.alive(run)) return;
      if (this.app.state.replay.slow) v.playbackRate = 0.5;
      v.onended = () => { if (this.alive(run)) this.live(); };
      await v.play();
    });
  }
  toggleSlow() {
    const r = this.app.state.replay, v = this.app.replayRef.current;
    if (!r || r.mode !== 'live' || !v) return;
    v.playbackRate = r.slow ? 1 : 0.5;
    this.app.setState({ replay: { ...r, slow: !r.slow } });
  }

  // ---------- titulky ----------
  async card(card, ms, then) {
    const run = this.start();
    if (!await this.wipe(run, card.title === 'ZAČÍNÁME' ? 'ZAČÍNÁ ZÁPAS' : card.title, card.h.name + ' – ' + card.a.name, async () => { await this.clear(); await this.set({ card }); })) return;
    await sleep(ms);
    if (this.alive(run)) { if (then) then(); else this.live(); }
  }
  table() {
    if (this.app.state.intermission) { this.live(); return; }
    this.wipe(this.start(), ...TABLE, async () => { await this.clear(); await this.set({ intermission: true }); });
  }

  bets() {
    if (this.app.state.scene?.kind === 'bets') { this.live(); return; }
    this.wipe(this.start(), 'SÁZKY', 'aktuální kurzy', async () => { await this.clear(); await this.set({ scene: { kind: 'bets' } }); });
  }

  // ---------- losování skupin ----------
  // Týmy se odhalují jeden po druhém, střídavě do A a B. Skupiny platí i po přerušení losu.
  async draw() {
    const { app } = this, { sound } = app;
    if (app.state.match) { app.toast('Losovat jde jen mezi zápasy'); return; }
    const list = draw(app.state.teams), teams = list.map(({ id, group }) => ({ id, group, name: app.tName(id), color: app.tColor(id), logo: app.tLogo(id) }));
    const run = this.start(), show = (shown) => this.set({ scene: { kind: 'draw', teams, shown } });
    sound.stopMusic(); this.party = true;
    const intro = 'Dámy a pánové, losujeme skupiny turnaje ChristmasCup!', lines = teams.map(t => `${t.name}, skupina ${t.group}!`);
    [intro, ...lines].forEach(t => sound.prepare(t));
    if (!await this.wipe(run, 'LOSOVÁNÍ SKUPIN', 'turnaj ChristmasCup', async () => { await this.clear(); await show(0); })) return;
    await this.orSkip(Promise.all([sound.speak(intro), sleep(2500)]));
    for (let shown = 1; shown <= teams.length && this.alive(run); shown++) {
      await show(shown);
      if (shown === teams.length) { app.setGroups(list); sound.fanfare(); await this.orSkip(sleep(1800)); }
      if (this.alive(run)) await this.orSkip(Promise.all([sound.speak(lines[shown - 1]), sleep(2600)]));
      if (!this.alive(run) && shown < teams.length) app.setGroups(list);
    }
  }

  // ---------- slavnostní vyhlášení ----------
  // Stupně vítězů odspodu, nejlepší góly turnaje a nakonec zúčtování sázkařů.
  async ceremony() {
    const { app } = this, { sound } = app, { teams, history, manual } = app.state;
    const ids = podium(teams, history, manual), places = ids.map(id => ({ name: app.tName(id), color: app.tColor(id), logo: app.tLogo(id), photo: app.tPhoto(id) }));
    if (!places.length) { app.toast('Nejdřív odehrajte aspoň jeden zápas'); return; }
    const run = this.start();
    sound.stopMusic(); this.party = true;
    const intro = 'Dámy a pánové, přichází slavnostní vyhlášení turnaje ChristmasCup!';
    const lines = places.map((p, i) => i === 0 ? `Vítězem turnaje ChristmasCup je ${p.name}! Gratulujeme!` : `${i + 1}. místo: ${p.name}!`);
    [intro, ...lines].forEach(t => sound.prepare(t));
    const show = (shown) => this.set({ scene: { kind: 'podium', places, shown } });
    if (!await this.wipe(run, 'VYHLÁŠENÍ VÍTĚZŮ', 'turnaj ChristmasCup', async () => { await this.clear(); await show(0); })) return;
    await this.orSkip(Promise.all([sound.speak(intro), sleep(3000)]));
    for (let shown = 1; shown <= places.length && this.alive(run); shown++) {
      const i = places.length - shown;
      await show(shown);
      if (i === 0) sound.fanfare();
      await this.orSkip((async () => { if (i === 0) await sleep(2600); await Promise.all([sound.speak(lines[i]), sleep(i ? 3500 : 6000)]); })());
    }
    if (!this.alive(run)) return;
    sound.play(TRACKS.find(t => t.id === 'v-oda'));
    const plan = bestGoals(history, ids[0], e => this.hasClip(e.id));
    if (plan.length && !await this.clips(run, plan, plan.map(p => clipText(p.ev)), 'NEJLEPŠÍ GÓLY')) return;
    // Zúčtování jen když někdo opravdu sázel.
    const table = ((app.state.guests || {}).table || []).filter(r => r.count);
    if (!table.length) { if (plan.length) this.wipe(run, 'STUPNĚ VÍTĚZŮ', 'turnaj ChristmasCup', async () => { await this.clear(); await show(places.length); }); return; }
    if (!await this.wipe(run, 'KRÁL SÁZKAŘŮ', 'velké zúčtování', async () => { await this.clear(); await this.set({ scene: { kind: 'king', table } }); })) return;
    sound.fanfare(); await sleep(2600);
    if (this.alive(run)) sound.speak(`Králem sázkařů je ${table[0].name}!`);
  }

  // ---------- reklama ----------
  ad(ad) {
    if (!ad.lines && !this.app.screenOn()) { this.app.toast('Pro reklamu otevři TV okno'); return; }
    this.app.sound.stopMusic();
    const run = this.start();
    if (ad.lines) { this.spot(run, ad); return; }
    if (ad.yt) { this.youtube(run, ad); return; }
    this.wipe(run, ...AD, async () => {
      await this.clear();
      await this.set({ ad: { name: ad.name } });
      const el = this.app.adRef.current; if (!el) return;
      const back = () => { if (this.alive(run)) this.live(); };
      el.src = ad.url; el.volume = this.app.state.musicVol; el.muted = false;
      if (this.app.state.outId) await this.app.sound.applyOutput(el);
      try { await el.play(); } catch (e) {
        if (!this.alive(run)) return;
        if (e.name !== 'NotAllowedError') throw new Error('video „' + ad.name + '“ nejde přehrát');
        el.muted = true; await el.play();
        this.app.setState({ notice: 'Prohlížeč pustil video bez zvuku. Klikni jednou do TV okna, příště už zvuk půjde.' });
      }
      el.onended = back; el.onerror = back;
    });
  }

  // Pás drží, dokud video nehraje, nejdéle ale 6 s: YouTube může začít vlastní reklamou.
  youtube(run, ad) {
    this.wipe(run, ...AD, async () => {
      await this.clear();
      let ready, fail; const playing = new Promise((ok, no) => { ready = ok; fail = no; });
      playing.catch(() => {});
      let shown = false;
      await this.set({ ad: {
        name: ad.name, video: ad.yt, onPlaying: ready, onEnd: () => { if (this.alive(run)) this.live(); },
        onError: (why) => {
          const text = '„' + ad.name + '“: ' + why;
          if (!shown) { fail(new Error(text)); return; }
          if (this.alive(run)) { this.live(); this.app.setState({ notice: 'Reklama nehraje: ' + text + '.' }); } // live() hlášky maže
        },
      } });
      try { await Promise.race([playing, sleep(6000)]); } finally { shown = true; }
    });
  }
  // Vestavěná reklama: věty jedna po druhé, pak značka se sloganem.
  async spot(run, spot) {
    const { sound } = this.app, end = spot.brand + '. ' + spot.slogan;
    [...spot.lines, end].forEach(t => sound.prepare(t));
    const show = (step) => this.set({ ad: { name: spot.name, spot, step } });
    if (!await this.wipe(run, ...AD, async () => { await this.clear(); this.spotOn = true; await show(0); })) return;
    sound.play(TRACKS.find(t => t.id === 'v-polka'));
    for (let i = 0; i <= spot.lines.length; i++) {
      await show(i);
      const last = i === spot.lines.length;
      await Promise.all([sleep(last ? 4200 : 2800), sound.speak(last ? end : spot.lines[i])]);
      if (!this.alive(run)) return;
    }
    this.live();
  }

  // ---------- souhrn ----------
  hasClip(id) { return this.app.state.clips.some(c => c.id === id); }
  canSummarize(rec) {
    return planSummary(rec.events || [], e => this.hasClip(e.id) || this.app.camera.jobs.has(e.id)).length > 0;
  }
  // Připraví výběr i texty. Volá se už při odpočtu, aby AI a hlas měly náskok.
  async prepare(rec) {
    await this.app.camera.settled();
    const plan = planSummary(rec.events || [], e => this.hasClip(e.id));
    const ctx = { home: rec.homeName, away: rec.awayName, sh: rec.sh, sa: rec.sa, persona: this.app.state.persona, teams: this.app.crews(rec) };
    const frame = frameTexts(ctx);
    let texts = { ...frame, clips: plan.map(p => clipText(p.ev)) };
    if (this.app.state.ai && plan.length) {
      const situ = 'Zápas ' + ctx.home + ' ' + ctx.sh + ':' + ctx.sa + ' ' + ctx.away + '.';
      const lines = plan.map(p => 'Na hodinách zbývalo ' + p.ev.clock + ': ' + p.ev.label);
      const ai = await Promise.race([
        aiSummary(frame, lines, { ...ctx, situ }).catch(e => { this.app.aiFailed(e); return null; }),
        sleep(15000).then(() => null),
      ]);
      if (ai) texts = { ...ai, clips: ai.clips.map((t, i) => t || texts.clips[i]) };
    }
    [texts.intro, ...texts.clips, texts.outro].forEach(t => this.app.sound.prepare(t));
    return { plan, texts };
  }
  // rec: rozehraný nebo uložený zápas
  async summary(rec, prepared) {
    const run = this.sumRun = this.start();
    const { app } = this, { sound } = app;
    const base = { h: { name: rec.homeName, color: rec.homeColor, logo: rec.homeLogo }, a: { name: rec.awayName, color: rec.awayColor, logo: rec.awayLogo }, score: rec.sh + ' : ' + rec.sa };
    const title = 'SOUHRN ZÁPASU';
    // Titulek naskočí hned a překryje čekání na texty.
    const ready = prepared || this.prepare(rec);
    if (!await this.wipe(run, title, base.h.name + ' – ' + base.a.name, async () => { await this.clear(); await this.set({ card: { ...base, title, sub: 'NEJLEPŠÍ MOMENTY' }, reel: { n: 0, of: 0 } }); })) return;
    const { plan, texts } = await ready;
    if (!this.alive(run)) return;
    if (!plan.length) { await this.live(); app.setState({ notice: 'Pro souhrn zatím není uložený žádný záběr.' }); return; }
    await this.orSkip(Promise.all([sound.speak(texts.intro), sleep(2500)]));

    if (!await this.clips(run, plan, texts.clips)) return;
    const last = rec.over === false ? 'PRŮBĚŽNÝ STAV' : 'KONEČNÝ STAV';
    if (!await this.wipe(run, last, base.h.name + ' – ' + base.a.name, async () => { await this.clear(); await this.set({ card: { ...base, title: last, sub: rec.tag }, reel: { n: plan.length, of: plan.length } }); })) return;
    await this.orSkip(Promise.all([sound.speak(texts.outro), sleep(3500)]));
    if (!this.alive(run)) return;
    this.wipe(run, ...TABLE, async () => { await this.clear(); await this.set({ intermission: true }); });
  }
  // Pustí záběry za sebou. Vrátí false, když je přerušil jiný program.
  async clips(run, plan, texts, badge = 'SOUHRN') {
    const { sound } = this.app;
    const fetchClip = (i) => { const p = plan[i] && store.clipBlob(plan[i].ev.id); if (p) p.catch(() => {}); return p; };
    let next = fetchClip(0);
    for (let i = 0; i < plan.length && this.alive(run); i++) {
      const { ev, pre, post, slow } = plan[i];
      const at = this.app.state.clips.find(c => c.id === ev.id)?.at ?? pre;
      const blob = next; next = fetchClip(i + 1);
      let v = null;
      const shown = await this.wipe(run, ev.label.toUpperCase(), `${badge === 'SOUHRN' ? 'záběr' : 'nejlepší góly, záběr'} ${i + 1} z ${plan.length}`, async () => {
        try {
          const b = await blob;
          await this.set({ card: null, ad: null, intermission: false, replay: { mode: 'reel', slow: false, mirror: !!ev.mirror }, scene: null, reel: { badge, n: i + 1, of: plan.length, label: ev.label, when: (plan[i].tag ? plan[i].tag.toUpperCase() + ' · ' : '') + ev.clock, text: texts[i] } });
          v = await this.load(b, () => at - pre);
        } catch (e) { v = null; console.warn('Záběr vynechán:', ev.label, e); } // jeden vadný záběr souhrn neukončí
      });
      if (!shown) return false;
      if (!v) continue;
      const no = this.clipNo = (this.clipNo || 0) + 1;
      const talk = sound.speak(texts[i]);
      const skipped = await this.orSkip((async () => {
        await this.playUntil(run, no, v, at + post);
        if (slow && this.alive(run) && no === this.clipNo) {
          await this.set({ replay: { mode: 'reel', slow: true, mirror: !!ev.mirror } });
          v.currentTime = Math.max(0, at - 2.5); v.playbackRate = 0.5;
          await this.playUntil(run, no, v, at + 0.5);
        }
        await talk; // když komentátor ještě mluví, poslední snímek počká
      })());
      if (skipped) { this.clipNo++; if (this.alive(run)) { v.pause(); sound.hush(); } }
    }
    return this.alive(run);
  }
  playUntil(run, no, v, end) {
    const mine = () => this.alive(run) && no === this.clipNo;
    return new Promise(resolve => {
      v.play().catch(() => resolve());
      const iv = setInterval(() => {
        if (mine() && !v.ended && v.currentTime < end) return;
        clearInterval(iv); if (mine()) v.pause(); resolve();
      }, 50);
    });
  }
  // Počká na konec, nebo na tlačítko „Další záběr“. Vrátí true při přeskočení.
  orSkip(p) {
    return Promise.race([p.then(() => false), new Promise(r => { this.skip = () => r(true); })]).finally(() => { this.skip = null; });
  }
  skipNow() { if (this.skip) this.skip(); }
}
