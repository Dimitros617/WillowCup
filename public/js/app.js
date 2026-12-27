import { html, Fragment, React, ReactDOM, Pojistka } from './lib.js';
import * as rules from './rules.js';
import * as store from './store.js';
import { prepared, aiComment } from './commentary.js';
import { Camera } from './camera.js';
import { Sound } from './sound.js';
import { Program } from './program.js';
import { Panel } from './panel.js';
import { Stage } from './stage.js';
import { abbrOf, canRename, PALETTE, MAX, newCode, withCodes } from './teams.js';
import { TRACKS } from './music.js';
import { SPOTS } from './spots.js';
import { Remote, mediaItem } from './dalka.js';
import { HITS, HITS_VERSION, moveCuts, fillCuts, songGroups, toEnd, seconds, clock } from './hity.js';


const TAGS = ['Skupina', 'Semifinále 1', 'Semifinále 2', 'O 3. místo', 'Finále'];
const whole = (x, max) => Math.max(0, Math.min(max, Math.trunc(Number(x)) || 0));
const AUTO_MS = 5000; // odpočet před automatickým souhrnem

// Nastavení, která se ukládají do databáze, a jejich výchozí hodnoty.
const PREFS = {
  tts: false, siren: true, autoDJ: false, musicVol: 0.7, persona: 'Mix', commentSec: 30, zoom: 100, zoomX: 50, zoomY: 50, mirror: false, swap: false, autoSum: true, ai: false,
  voiceName: '', ttsRate: 1.05, ttsPitch: 1, ttsEngine: 'browser', oaiVoice: 'ash', elVoiceId: '',
  outId: '', camId: '', camLabel: '', packMusic: true, packAds: true, bets: true, qr: 'auto', tablet: false,
  manual: {}, // ruční zásahy do tabulky a pavouka, viz rules.js
  hitsVersion: 1, cuts: {}, // video na YouTube → { from, len }, když má hrát jen refrén
};
const pickPrefs = (o) => Object.fromEntries(Object.keys(PREFS).map(k => [k, o[k] == null ? PREFS[k] : o[k]]));

class App extends React.Component {
  constructor(props) {
    super(props);
    this.replayRef = React.createRef();
    this.adRef = React.createRef();
    const { boot } = props;
    const saved = boot.state || {}, live = saved.live || {}, keys = store.loadKeys();
    const media = (kind) => boot.media.filter(m => m.kind === kind).map(store.playable);
    // Rozehraný zápas přežije vypnutí, čas ale zůstane stát.
    const match = live.match ? { id: 'm' + Date.now(), ...live.match, periods: live.match.period || 1, running: false } : null;
    if (match && match.breakAfter) Object.assign(match, { breakAfter: false, over: true }); // uložený ještě se třetinami
    const prefs = pickPrefs(saved.prefs || {});
    if (prefs.hitsVersion < 2) prefs.cuts = moveCuts(prefs.cuts);
    if (prefs.hitsVersion < 4) {
      prefs.cuts = Object.fromEntries(Object.entries(prefs.cuts).map(([id, cut]) => [id, toEnd(cut)]));
      saved.teams = (saved.teams || []).map(t => t.song && t.song.cut ? { ...t, song: { ...t.song, cut: toEnd(t.song.cut) } } : t);
    }
    if (prefs.hitsVersion < HITS_VERSION) Object.assign(prefs, { hitsVersion: HITS_VERSION, cuts: fillCuts(prefs.cuts, media('music').map(t => t.yt)) });
    this.state = {
      ...prefs,
      micId: store.loadMic(), oaiKey: keys.oaiKey || '', elKey: keys.elKey || '',
      teams: withCodes((saved.teams && saved.teams.length) ? saved.teams : PALETTE.slice(0, 6).map((color, i) => ({ id: 't' + (i + 1), name: 'Tým ' + (i + 1), color }))),
      setup: saved.setup || { homeId: 't1', awayId: 't2', tag: 'Skupina', min: '5' },
      history: boot.matches, clips: boot.clips,
      match, so: live.so || null, postMatch: live.postMatch || null, lastGoal: live.lastGoal || null,
      tab: 'zapas', help: false, fun: false, edit: null, armed: null, toast: match ? 'Pokračujeme v rozehraném zápase' : null, notice: null, saveErr: null, aiErr: null, ttsErr: null,
      tvDoc: null, tvRoot: null,
      stream: null, camErr: null, cams: [], mics: [], micLabel: '', micErr: null, outs: [], outErr: null,
      commentary: { text: 'Vítejte u živého přenosu turnaje ChristmasCup!' }, goalFlash: null,
      // co běží na TV, viz program.js
      replay: null, reel: null, ad: null, card: null, scene: null, intermission: false, wipe: null, wipeText: null, countdown: null,
      tracks: media('music'), vids: media('ad'), nowPlaying: null, ytMusic: null, ytReady: [], songEdit: null, uploading: 0, ytBusy: null, ytErr: {},
      guests: { lan: false, err: null, urls: [], markets: [], table: [], pending: [], decided: [] }, guestUrl: null,
      backups: null, backupBusy: null,
    };
    this.sound = new Sound(this);
    this.camera = new Camera(this);
    this.program = new Program(this);
    this.remote = new Remote(this);
    this.lastComment = Date.now();
  }

  componentDidMount() {
    this.onKey = (e) => this.key(e);
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keydown', (e) => { if (e.key === 'Tab') this.tabbing = true; }, true);
    window.addEventListener('pointerdown', () => { this.tabbing = false; }, true);
    // Dlouhý dotyk nemá otevírat nabídku prohlížeče.
    window.addEventListener('contextmenu', (e) => { if (!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault(); });
    // Rozhraní pro tv.html, které se hlásí přes window.opener.
    window.WillowCup = {
      attachTv: (doc) => this.attachTv(doc),
      detachTv: (doc) => { if (this.state.tvDoc === doc) this.dropTv(); },
      onKey: this.onKey,
    };
    if (window.speechSynthesis) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => this.forceUpdate(); }
    store.onSaveStatus(err => { if (err !== this.state.saveErr) this.setState({ saveErr: err }); });
    this.lastT = Date.now();
    this.iv = setInterval(() => this.tick(), 250);
    this.guestIv = setInterval(() => this.loadGuests(), 1000);
    this.backupIv = setInterval(() => this.loadBackups(), 30000); this.loadBackups();
    if (this.state.outId) this.sound.applyOutput();
    if (this.state.toast) this.toast(this.state.toast);
    this.persist();
    this.camera.init();
    this.remote.start();
    this.keepAwake();
    document.addEventListener('visibilitychange', () => this.keepAwake());
  }
  componentDidUpdate(_, was) {
    // Bez TV okna hraje video v náhledu. Ten při přepnutí záložky i se začátkem a koncem zápasu zmizí.
    const { tvDoc, tab, match } = this.state;
    if (!tvDoc && !was.tvDoc && ((was.tab === 'zapas' && tab !== 'zapas') || !match !== !was.match)) {
      if (this.program.needsVideo) this.program.abort(); else if (this.state.ytMusic) this.sound.stopMusic();
    }
    this.remote.publish(this.vals); this.sound.prepareMusic();
  }
  // Režii otevřelo jiné okno. Tohle přestane hrát i ukládat, aby si zápas nepřepisovala navzájem.
  replaced() {
    clearInterval(this.iv); clearInterval(this.guestIv); clearInterval(this.backupIv);
    store.stopSaving(); window.removeEventListener('keydown', this.onKey);
    this.program.abort(); this.sound.stopMusic(); this.camera.stop();
    window.WillowCup = null; if (this.tvWin && !this.tvWin.closed) this.tvWin.close();
    this.setState({ gone: true, tvDoc: null, tvRoot: null });
  }
  // Soubor nahraný z tabletu.
  mediaAdded(m) { const key = m.kind === 'ad' ? 'vids' : 'tracks'; this.setState(s => ({ [key]: [...s[key], mediaItem(m)] })); }
  // Kurzy a pořadí sázkařů počítá server, sem se jen načítají.
  async loadGuests() {
    if (this.guestBusy) return;
    this.guestBusy = true;
    try {
      const g = await store.guests(), text = JSON.stringify(g);
      if (text !== this.guestText) { this.guestText = text; this.setState({ guests: g }); }
    } catch (e) {} // výpadek serveru hlásí ukládání
    this.guestBusy = false;
  }
  // Zálohy dělá server sám, režie je jen ukazuje a ohlásí, když se přestanou dařit.
  async loadBackups(get = store.backups) {
    try {
      const b = await get(), was = this.state.backups;
      this.setState({ backups: b, ...(b.err && !(was && was.err) ? { notice: 'Turnaj se nedaří zálohovat: ' + b.err } : {}) });
      return true;
    } catch (e) { return e; }
  }
  async backupNow() {
    if (this.state.backupBusy) return;
    this.setState({ backupBusy: 'Zálohuju…' });
    const ok = await this.loadBackups(store.backupNow);
    this.setState({ backupBusy: null });
    if (ok === true) this.toast('Záloha je hotová'); else { this.failed('Zálohu se nepodařilo uložit')(ok); this.loadBackups(); }
  }
  restoreBackup(b) {
    if (this.state.backupBusy) return;
    this.confirm('zaloha' + b.id, async () => {
      this.setState({ backupBusy: 'Obnovuju…' });
      try { await store.restoreBackup(b.id); window.location.reload(); }
      catch (e) { this.setState({ backupBusy: null }); this.failed('Zálohu se nepodařilo obnovit')(e); }
    });
  }
  // Úprava sázek na serveru a hned nový stav. Vrátí true, když se povedla.
  async betAction(what, act) {
    try { await act(); while (this.guestBusy) await new Promise(r => setTimeout(r, 40)); await this.loadGuests(); return true; }
    catch (e) { this.failed(what)(e); return false; }
  }
  removeGuest(name) {
    this.confirm('guest' + name, () => this.betAction('Sázkaře se nepodařilo smazat', () => store.removeGuest(name)));
  }
  clearGuests() {
    this.confirm('guests', () => { store.clearGuests().then(() => this.loadGuests()).catch(this.failed('Sázkaře se nepodařilo smazat')); });
  }
  // Tablet se během zápasu bez dotyku nesmí uspat.
  async keepAwake() {
    if (document.visibilityState !== 'visible' || !navigator.wakeLock) return;
    try { await navigator.wakeLock.request('screen'); } catch (e) {}
  }

  persist() {
    const s = this.state;
    store.saveState({ teams: s.teams, setup: s.setup, prefs: pickPrefs(s), live: { match: s.match, so: s.so, postMatch: s.postMatch, lastGoal: s.lastGoal } });
  }
  put(patch) { this.setState(patch, () => this.persist()); }
  failed(what) { return (e) => this.setState({ notice: what + ': ' + (e.message || e) }); }
  toast(text) {
    clearTimeout(this.toastTO);
    this.setState({ toast: text });
    this.toastTO = setTimeout(() => this.setState({ toast: null }), 2600);
  }
  // Nevratné akce se potvrzují druhým stiskem do 3 sekund.
  confirm(what, act) {
    clearTimeout(this.armTO);
    if (this.state.armed === what) { this.setState({ armed: null }); act(); return; }
    this.setState({ armed: what });
    this.armTO = setTimeout(() => this.setState({ armed: null }), 3000);
  }

  // ---------- klávesy ----------
  key(e) {
    const on = (e.target && e.target.tagName) || '';
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(on) || e.ctrlKey || e.altKey || e.metaKey) return;
    // Kdo chodí po tlačítkách Tabem, ten mezerníkem mačká je. Po kliknutí myší dál spouští čas.
    if (e.code === 'Space' && on === 'BUTTON' && this.tabbing) return;
    // Číslice podle polohy klávesy, na české klávesnici jsou v horní řadě písmena.
    const digit = /^(?:Digit|Numpad)([123])$/.exec(e.code);
    const k = e.code === 'Space' ? ' ' : e.key === 'F1' ? '?' : digit ? digit[1] : e.key.toLowerCase();
    const act = {
      ' ': () => this.mainAction(true),
      'a': () => this.goal(this.state.swap ? 'a' : 'h'), 'l': () => this.goal(this.state.swap ? 'h' : 'a'), // A je vždy levé tlačítko
      '1': () => this.program.replay(5), '2': () => this.program.replay(10), '3': () => this.program.replay(15),
      's': () => this.program.toggleSlow(), 'n': () => this.program.skipNow(),
      'x': () => this.moment(), 'z': () => this.undo(),
      'v': () => this.playSummary(), 't': () => this.program.table(), 'b': () => this.program.bets(), 'p': () => this.toggleFun(), 'r': () => this.randomAd(), 'm': () => this.sound.toggleMusic(),
      'escape': () => this.back(), '?': () => this.setState({ help: !this.state.help }),
    }[k];
    // Pod otevřeným oknem zkratky neplatí, zavřít ho jde i klávesou, která ho otevřela.
    const { edit, fun, help } = this.state;
    if (!act || ((edit || fun || help) && k !== 'escape' && !(fun && !edit && k === 'p') && !(help && !edit && k === '?'))) return;
    e.preventDefault();
    if (!e.repeat) act();
  }
  back() {
    if (this.state.edit) this.setState({ edit: null });
    else if (this.state.fun) this.setState({ fun: false });
    else if (this.state.help) this.setState({ help: false });
    else if (this.state.countdown) this.cancelCountdown();
    else if (this.program.busy) this.program.live();
  }

  // ---------- TV okno ----------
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
  // Přehrávaná videa patří jednomu z oken, při jeho změně se musí ukončit.
  attachTv(doc) {
    if (this.state.tvDoc === doc) return;
    this.program.abort();
    this.tvWin = doc.defaultView;
    // Čistý kořen: po obnovení režie v TV zůstává starý obsah.
    const root = doc.createElement('div');
    doc.getElementById('tv').replaceChildren(root);
    this.setState({ tvDoc: doc, tvRoot: root });
  }
  dropTv() { this.program.abort(); this.setState({ tvDoc: null, tvRoot: null }); }

  // ---------- čas ----------
  tick() {
    const now = Date.now(); const dt = (now - this.lastT) / 1000; this.lastT = now;
    if (this.tvWin && this.tvWin.closed && this.state.tvDoc) this.dropTv();
    const ready = this.camera.canReplay();
    if (ready !== this.wasReady) { this.wasReady = ready; this.forceUpdate(); }
    const cd = this.state.countdown;
    if (cd) { if (now >= cd.at) this.playSummary(); else this.forceUpdate(); }
    const m = this.state.match;
    if (!m || !m.running) return;
    m.clock -= dt;
    if (now - (this.savedAt || 0) > 3000) { this.savedAt = now; this.persist(); }
    if (m.clock <= 0) this.timeUp(m);
    else if (now - this.lastComment > this.state.commentSec * 1000) this.comment({ type: 'flow' });
    this.forceUpdate();
  }
  timeUp(m) {
    m.clock = 0; m.running = false; this.sound.buzzer();
    m.over = true; this.overAt = Date.now();
    const tie = m.sh === m.sa;
    this.addEvent('end', 'Konec hrací doby'); this.comment({ type: !tie ? 'timeUp' : this.playOff() ? 'tie' : 'draw' });
    if (!tie || !this.playOff()) this.offerSummary(); // v play-off se při remíze ještě hraje
    this.sound.dj();
  }
  toggleClock() {
    const m = this.state.match; if (!m || m.over) return;
    m.running = !m.running;
    if (m.running) {
      this.sound.quiet(); this.lastT = Date.now(); this.setState({ countdown: null });
      if (this.program.busy) this.program.live(); // hraje se, TV musí ukazovat hru
    } else this.sound.dj();
    this.persist(); this.forceUpdate();
  }
  // Jedno velké tlačítko: vždy nabízí krok, který právě dává smysl.
  mainStep() {
    const m = this.state.match, so = this.state.so; if (!m) return null;
    if (so && !so.done) return null;
    if (m.over && m.sh === m.sa && this.playOff()) return { label: 'Prodloužit o minutu', kind: 'gold', act: () => this.extend(), clickOnly: true };
    if (m.over) return { label: this.state.armed === 'end' ? 'Opravdu uložit?' : 'Ukončit a uložit zápas', kind: 'gold', act: () => this.endMatch(), clickOnly: true };
    return m.running ? { label: 'Přerušit hru', kind: 'amber', act: () => this.toggleClock() } : { label: 'Spustit hru', kind: 'green', act: () => this.toggleClock() };
  }
  mainAction(fromKey) { const s = this.mainStep(); if (s && !(fromKey && s.clickOnly)) s.act(); }
  adjustClock(d) {
    const m = this.state.match, so = this.state.so; if (!m || (m.over && (d < 0 || so))) return;
    m.clock = Math.max(0, m.clock + d); this.lastT = Date.now();
    if (m.over) this.reopen(m);
    this.persist(); this.forceUpdate();
  }
  // Konec odpískaný omylem: čas zase běží, zápis o konci už neplatí.
  reopen(m) {
    m.over = false; m.summarized = false;
    m.events = m.events.filter(e => e.type !== 'end');
    this.setState({ countdown: null });
  }
  tied() { const m = this.state.match; return !!m && m.sh === m.sa && this.playOff(); }
  // Ve skupině remíza platí, v play-off se musí rozhodnout.
  playOff() { const m = this.state.match; return !!m && m.tag !== 'Skupina'; }
  extend() {
    const m = this.state.match; if (!m || !m.over) return;
    if (Date.now() - (this.overAt || 0) < 1500) return; // ťuknutí na „Přerušit hru“ těsně po siréně
    m.over = false; m.clock = 60;
    this.setState({ countdown: null });
    this.addEvent('period', 'Prodloužení o minutu');
    this.program.card(this.matchCard('PRODLOUŽENÍ', true), 2600);
    this.comment({ type: 'extend' });
  }

  // ---------- zápas ----------
  tName(id) { const t = this.state.teams.find(t => t.id === id); return t ? t.name : '?'; }
  tColor(id) { const t = this.state.teams.find(t => t.id === id); return t ? t.color : '#94A3B8'; }
  tLogo(id) { const t = this.state.teams.find(t => t.id === id); return t ? t.logo : null; }
  setTeam(id, patch) {
    patch = { ...patch }; for (const k of Object.keys(MAX)) if (k in patch) patch[k] = String(patch[k]).slice(0, MAX[k]);
    if ('color' in patch && !(typeof patch.color === 'string' && /^#[0-9a-f]{6}$/i.test(patch.color))) return; // vadná barva by rozbila kreslení
    this.put({ teams: this.state.teams.map(t => t.id === id ? { ...t, ...patch } : t) });
  }
  // Úprava, kterou poslal tým z mobilu. Hodnoty už ověřil server.
  teamFromPhone({ id, patch }) {
    const t = this.state.teams.find(t => t.id === id); if (!t) return;
    if (patch.song && patch.song.video) this.sound.broken.delete('yt-music-' + patch.song.video);
    this.setTeam(id, patch);
    const what = { photo: 'fotku', logo: 'logo', color: 'barvu', song: 'gólovou píseň', name: 'jméno' }[Object.keys(patch)[0]] || 'popis';
    this.toast(`${t.name}: tým si z mobilu změnil ${what}`);
  }
  // Co o sobě napsaly dva týmy, podklad pro komentář.
  crews(m) { return [m.homeId, m.awayId].map(id => this.state.teams.find(t => t.id === id)).filter(Boolean).map(({ name, players, info }) => ({ name, players, info })); }
  // Odebraná fotka se smaže i z disku, pokud ji nemá jiný tým.
  dropPhoto(team) {
    if (team.photo && !this.state.teams.some(t => t.id !== team.id && t.photo === team.photo)) store.deleteMedia(team.photo).catch(this.failed('Fotku se nepodařilo smazat'));
  }
  tPhoto(id) { const t = this.state.teams.find(t => t.id === id); return t ? t.photo : null; }
  editTeam(id) { this.setState({ edit: { id, busy: false, err: null }, armed: null }); }
  // Logo se stáhne do databáze, takže na TV funguje i bez internetu.
  async setLogo(url, patch = {}) {
    const edit = { id: this.state.edit.id, busy: true, err: null };
    const mine = () => this.state.edit === edit;
    this.setState({ edit });
    try {
      const logo = await store.saveLogo(url);
      if (!mine()) return; // mezitím se editor zavřel nebo se vybralo jiné logo
      this.setTeam(edit.id, { ...patch, logo });
      this.setState({ edit: { ...edit, busy: false } });
    } catch (e) { if (mine()) this.setState({ edit: { ...edit, busy: false, err: 'Logo se nepodařilo stáhnout: ' + e.message + '.' } }); }
  }
  // Gólová píseň: u odkazu s časem hraje od něj, jinak od začátku.
  async setSong(id, url) {
    const songEdit = { id, busy: true, err: null };
    this.setState({ songEdit });
    let err = null;
    try {
      const { video, name, from } = await store.findSong(url);
      this.sound.broken.delete('yt-music-' + video);
      this.setTeam(id, { song: { video, name, cut: from ? { from } : undefined } });
    } catch (e) { err = 'Píseň se nepodařilo nastavit: ' + e.message + '.'; }
    if (this.state.songEdit === songEdit) this.setState({ songEdit: { id, busy: false, err } });
    return !err;
  }
  // Zápas doplněný o jména, barvy a loga, jak právě platí.
  rec(m) {
    const team = (id, name, color, logo) => this.state.teams.some(t => t.id === id) ? [this.tName(id), this.tColor(id), this.tLogo(id)] : [name || '?', color || '#94A3B8', logo];
    const [homeName, homeColor, homeLogo] = team(m.homeId, m.homeName, m.homeColor, m.homeLogo), [awayName, awayColor, awayLogo] = team(m.awayId, m.awayName, m.awayColor, m.awayLogo);
    return { ...m, homeName, homeColor, homeLogo, awayName, awayColor, awayLogo };
  }
  matchCard(title, score) {
    const r = this.rec(this.state.match);
    return { title, sub: r.tag, h: { name: r.homeName, color: r.homeColor, logo: r.homeLogo, photo: this.tPhoto(r.homeId) }, a: { name: r.awayName, color: r.awayColor, logo: r.awayLogo, photo: this.tPhoto(r.awayId) }, score: score ? r.sh + ' : ' + r.sa : 'VS' };
  }
  // Délka v minutách, nebo null, když nejde použít.
  length() { const min = String(this.state.setup.min).trim(); return /^\d{1,2}$/.test(min) && Number(min) >= 1 && Number(min) <= 30 ? Number(min) : null; }
  startMatch() {
    const su = this.setup(), min = this.length();
    if (su.homeId === su.awayId || !min) return;
    const match = {
      id: 'm' + Date.now(), homeId: su.homeId, awayId: su.awayId, sh: 0, sa: 0, tag: su.tag,
      periods: 1, periodMin: min, period: 1,
      clock: min * 60, running: false, events: [], over: false, startedAt: Date.now(),
    };
    this.setState({ match, setup: { ...su, own: false }, postMatch: null, so: null, goalFlash: null, lastGoal: null, armed: null }, () => {
      this.persist();
      this.program.card(this.matchCard('ZAČÍNÁME', false), 4000);
      this.comment({ type: 'start' });
    });
  }
  // extra: { side } u událostí jednoho týmu
  addEvent(type, label, extra = {}) {
    const m = this.state.match; if (!m) return null;
    type = String(type).slice(0, 20); label = String(label).slice(0, 200);
    const teamId = extra.side ? (extra.side === 'h' ? m.homeId : m.awayId) : null;
    const ev = {
      id: 'e' + Date.now() + Math.floor(Math.random() * 1e4), t: Date.now(), clock: this.fmt(m.clock), period: m.period,
      type, label, teamId, teamName: teamId ? this.tName(teamId) : null, sh: m.sh, sa: m.sa, ...extra,
    };
    if (this.state.mirror) ev.mirror = true; // záběr se obrátí stejně i po pozdějším přesunu kamery
    m.events.push(ev);
    this.camera.saveEvent(ev, m.id);
    this.persist(); this.forceUpdate(); return ev;
  }
  fmt(s) { return rules.fmtClock(s); }
  quickEvent(type, label, extra) {
    const m = this.state.match; if (!m) return;
    const stopped = m.running; m.running = false;
    this.addEvent(type, label, extra);
    this.comment({ type, label });
    if (stopped) this.sound.dj();
  }
  toggleFun() { if (this.state.match) this.setState({ fun: !this.state.fun }); }
  funEvent(f, side) {
    const m = this.state.match; if (!m) return;
    const teamName = this.tName(side === 'h' ? m.homeId : m.awayId);
    this.addEvent(f.type, f.name + ': ' + teamName, { side });
    this.setState({ fun: false }); this.toast(f.name + ': ' + teamName);
    this.comment({ type: f.type, teamName });
  }
  moment() {
    if (!this.state.match) return;
    if (!this.state.stream) { this.toast('Kamera neběží, moment nejde uložit'); return; }
    this.addEvent('moment', 'Zajímavý moment');
    this.toast('Moment uložen do souhrnu');
  }
  goal(side) {
    const m = this.state.match; if (!m || (this.state.so && !this.state.so.done)) return;
    const now = Date.now();
    if (now - (this.goalAt || 0) < 1000) return; // dvojité ťuknutí není druhý gól
    this.goalAt = now;
    m.running = false; m.summarized = false; // souhrn bez posledního gólu neplatí
    if (side === 'h') m.sh += 1; else m.sa += 1;
    const name = this.tName(side === 'h' ? m.homeId : m.awayId);
    this.addEvent('goal', 'Gól – ' + name + ' (' + m.sh + ':' + m.sa + ')', { side });
    this.sound.goal(this.state.teams.find(t => t.id === (side === 'h' ? m.homeId : m.awayId)));
    if (this.program.busy) this.program.live();
    clearTimeout(this.goalTO);
    this.setState({
      countdown: null,
      goalFlash: { name, photo: this.tPhoto(side === 'h' ? m.homeId : m.awayId), logo: this.tLogo(side === 'h' ? m.homeId : m.awayId), color: this.tColor(side === 'h' ? m.homeId : m.awayId), line: this.tName(m.homeId) + '\u2003' + m.sh + ' : ' + m.sa + '\u2003' + this.tName(m.awayId) },
      lastGoal: { line: name + ' · ' + this.fmt(m.clock) },
    }, () => this.persist());
    this.goalTO = setTimeout(() => this.setState({ goalFlash: null }), 4600);
    this.comment({ type: 'goal', teamName: name });
  }
  undo() {
    // Konec hrací doby zapsala siréna, ne režie. Vrací se zápis před ním.
    const m = this.state.match, so = this.state.so, at = m ? m.events.findLastIndex(e => e.type !== 'end') : -1; if (at < 0) return;
    const [ev] = m.events.splice(at, 1);
    this.camera.drop(ev.id);
    m.summarized = false;
    if (ev.type === 'period') { // zrušené prodloužení: zápas je zase na konci
      m.events.splice(at); this.setState({ countdown: null });
      Object.assign(m, { over: true, running: false, clock: 0 });
      if (this.program.busy) this.program.live();
    }
    if (ev.type === 'goal' || ev.type === 'soWin') {
      if (ev.side === 'h' || ev.teamId === m.homeId) m.sh = Math.max(0, m.sh - 1); else m.sa = Math.max(0, m.sa - 1);
      this.sound.cancelGoal();
      this.setState({ goalFlash: null, countdown: null });
      if (ev.type === 'goal') { const g = m.events.findLast(e => e.type === 'goal'); this.setState({ lastGoal: g ? { line: g.teamName + ' · ' + g.clock } : null }); }
    }
    if (ev.type === 'soWin' && so) so.done = false;
    if ((ev.type === 'soGoal' || ev.type === 'soMiss') && so) so[ev.side].pop();
    if (ev.type === 'soStart') this.setState({ so: null });
    this.setState({ commentary: { text: 'Rozhodčí ruší poslední zápis: ' + ev.label + '.' } }, () => this.persist());
    this.toast('Zrušeno: ' + ev.label);
  }
  endMatch() {
    if (this.tied()) { this.toast('V play-off musí někdo vyhrát, remíza uložit nejde'); return; }
    this.confirm('end', () => {
      const m = this.state.match; if (!m || this.tied()) return;
      // Bez TV okna zmizí náhled i s běžícím souhrnem, proto se nabídne znovu.
      const summarized = m.summarized && !(this.program.summing && !this.state.intermission && !this.state.tvDoc);
      const { running, clock, over, ...rest } = this.rec(m);
      const rec = { ...rest, date: Date.now(), so: !!this.state.so };
      store.saveMatch(rec).catch(this.failed('Zápas se nepodařilo uložit'));
      this.setState({ history: [...this.state.history, rec], match: null, so: null, postMatch: rec, lastGoal: null, goalFlash: null }, () => {
        this.persist();
        this.comment({ type: 'final', post: rec });
        if (!summarized && this.offerSummary()) return;
        if (!this.program.summing && !this.state.intermission) this.program.table();
      });
    });
  }
  cancelMatch() {
    this.confirm('cancel', () => {
      const m = this.state.match; if (!m) return;
      m.events.forEach(e => this.camera.drop(e.id));
      this.setState({ clips: this.state.clips.filter(c => c.matchId !== m.id) });
      store.deleteClipsOf(m.id).catch(() => {});
      this.put({ match: null, so: null, goalFlash: null, lastGoal: null, countdown: null });
      if (this.program.busy) this.program.live();
    });
  }
  deleteMatch(id) {
    this.confirm('match' + id, () => {
      store.deleteMatch(id).catch(this.failed('Zápas se nepodařilo smazat'));
      const post = this.state.postMatch;
      this.put({ history: this.state.history.filter(x => x.id !== id), clips: this.state.clips.filter(c => c.matchId !== id), postMatch: post && post.id === id ? null : post });
    });
  }

  // ---------- souhrn ----------
  summaryRec() { const m = this.state.match || this.state.postMatch; return m ? this.rec(m) : null; }
  // Odpočet na TV i v režii. Texty a hlas se připravují už během něj.
  offerSummary() {
    const rec = this.summaryRec();
    if (!this.state.autoSum || !rec || !this.program.canSummarize(rec)) return false;
    this.setState({ countdown: { at: Date.now() + AUTO_MS, prepared: this.program.prepare(rec) } });
    return true;
  }
  // Zrušený odpočet se po uložení zápasu sám nevrátí.
  cancelCountdown() { const m = this.state.match; if (m) m.summarized = true; this.setState({ countdown: null }); }
  playSummary() {
    const rec = this.summaryRec(); if (!rec) return;
    const cd = this.state.countdown, m = this.state.match;
    if (!this.program.canSummarize(rec)) { this.setState({ countdown: null }); this.toast('Pro souhrn zatím není žádný záběr'); return; }
    if (m && m.over) m.summarized = true;
    this.program.summary(rec, cd && cd.prepared);
  }

  // ---------- nájezdy ----------
  startSO() {
    if (!this.state.match) return;
    this.setState({ so: { h: [], a: [], done: false } }, () => { this.addEvent('soStart', 'Začínají samostatné nájezdy'); });
    if (this.program.busy) this.program.live();
    this.comment({ type: 'soStart' });
  }
  soShot(scored) {
    const so = this.state.so; const m = this.state.match; if (!so || so.done || !m) return;
    const side = so.h.length <= so.a.length ? 'h' : 'a';
    so[side].push(scored);
    const name = this.tName(side === 'h' ? m.homeId : m.awayId);
    this.addEvent(scored ? 'soGoal' : 'soMiss', 'Nájezd: ' + name + (scored ? ', gól!' : ', bez gólu'), { side });
    if (scored) this.comment({ type: 'soGoal', teamName: name });
  }
  soFinish() {
    const so = this.state.so, m = this.state.match, side = rules.soWinner(so); if (!side || !m || so.done) return;
    if (side === 'h') m.sh += 1; else m.sa += 1;
    const name = this.tName(side === 'h' ? m.homeId : m.awayId);
    so.done = true;
    this.addEvent('soWin', 'Vítězný nájezd – ' + name + ' (' + m.sh + ':' + m.sa + ')', { side });
    this.sound.goal(this.state.teams.find(t => t.id === (side === 'h' ? m.homeId : m.awayId)));
    this.comment({ type: 'soWin', teamName: name });
    this.offerSummary();
  }

  // ---------- komentář ----------
  commentCtx(evt) {
    const m = this.state.match || (evt && evt.post); if (!m) return null;
    const r = this.rec(m), sc = r.sh + ':' + r.sa;
    return {
      home: r.homeName, away: r.awayName, sc, persona: this.state.persona,
      teams: this.crews(m),
      situ: this.state.match ? 'Stav: ' + r.homeName + ' ' + sc + ' ' + r.awayName + ', na hodinách zbývá ' + this.fmt(m.clock) + ' (' + m.tag + ').' : 'Zápas skončil: ' + r.homeName + ' ' + sc + ' ' + r.awayName + '.',
      evs: m.events.slice(-6).map(e => e.clock + ' ' + e.label).join('; '),
      stand: this.standings().slice(0, 6).map((x, i) => (i + 1) + '. ' + x.name + ' ' + x.b + 'b').join(', '),
    };
  }
  say(text, quiet) {
    this.setState({ commentary: { text } });
    if (!this.state.reel && !quiet) this.sound.speak(text); // do souhrnu se nemluví
  }
  // Události dostanou připravenou hlášku hned. AI píše jen průběžné komentáře,
  // kde pár sekund čekání nevadí.
  async comment(evt) {
    const ctx = this.commentCtx(evt); if (!ctx) return;
    this.lastComment = Date.now();
    const seq = this.commentSeq = (this.commentSeq || 0) + 1;
    let text = null;
    if (this.state.ai && evt.type === 'flow') {
      try { text = await aiComment(evt, ctx); } catch (e) { this.aiFailed(e); }
      if (seq !== this.commentSeq) return; // mezitím se něco stalo
    }
    this.say(text || prepared(evt, ctx), evt.type === 'goal' || evt.type === 'soWin'); // gól má vlastní výkřik
  }
  // Po chybě se AI vypne, aby se při každé hlášce nečekalo na další neúspěch.
  aiFailed(e) { this.put({ ai: false, aiErr: 'AI texty se vypnuly: ' + (e.message || e) }); }
  async toggleAi() {
    if (this.state.ai) { this.put({ ai: false, aiErr: null }); return; }
    this.setState({ aiErr: null, aiTest: true });
    try {
      const text = await store.askAi({ system: 'Jsi český hokejový komentátor. Odpověz jednou krátkou větou bez uvozovek.', user: 'Přivítej diváky turnaje ChristmasCup.' });
      this.put({ ai: true }); this.say(text.trim());
    } catch (e) { this.setState({ aiErr: 'AI texty nejdou zapnout: ' + e.message }); }
    this.setState({ aiTest: false });
  }

  // ---------- média ----------
  async upload(e, kind, key) {
    const files = Array.from(e.target.files || []); e.target.value = '';
    for (const f of files) {
      this.setState(s => ({ uploading: s.uploading + 1 }));
      try {
        const r = await store.saveMedia(kind + Date.now() + Math.floor(Math.random() * 1e4), kind, f);
        this.setState(s => ({ [key]: [...s[key], { id: r.id, name: r.name, url: store.fileUrl(r.id) }] }));
      } catch (err) { this.failed('Soubor „' + f.name + '“ se nepodařilo uložit')(err); }
      this.setState(s => ({ uploading: s.uploading - 1 }));
    }
  }
  async addYoutube(what, kind, key) {
    if (this.state.ytBusy) return false;
    this.setState({ ytBusy: kind, ytErr: {} });
    try {
      const { added, skipped, from } = await store.saveYoutube(what, kind);
      if (kind === 'music') {
        const cuts = { ...this.state.cuts }, starts = Object.fromEntries((what.songs || []).map(s => [s.video, s.from]));
        // Co si režie už nastavila sama, připravená sada nepřepíše.
        for (const { yt } of added.map(store.playable)) if (from) cuts[yt] = { from }; else if (starts[yt] && !cuts[yt]) cuts[yt] = { from: starts[yt] };
        this.put({ cuts });
      }
      const ids = new Set(added.map(m => m.id));
      this.setState(s => ({ [key]: [...s[key].filter(x => !ids.has(x.id)), ...added.map(store.playable)] }));
      this.toast('Přidáno videí: ' + added.length + (skipped ? ', nejde přehrát: ' + skipped : ''));
      return true;
    } catch (e) { this.setState({ ytErr: { [kind]: 'Nepodařilo se přidat: ' + e.message + '.' } }); return false; }
    finally { this.setState({ ytBusy: null }); }
  }
  // Prázdný začátek znamená celou písničku (undefined), prázdná délka do konce, null chybu.
  readCut(start, length) {
    if (!String(start).trim()) return undefined;
    const from = seconds(start), whole = !String(length).trim(), len = seconds(length);
    if (from === null || (!whole && (len === null || len < 5 || len > 300))) { this.toast('Začátek napiš jako 1:05, délku 5 až 300 sekund, nebo ji nech prázdnou'); return null; }
    return whole ? { from } : { from, len };
  }
  setCut(video, start, length) {
    const cut = this.readCut(start, length); if (cut === null) return false;
    const { [video]: old, ...cuts } = this.state.cuts;
    if (cut) cuts[video] = cut;
    this.put({ cuts }); this.toast(cut ? 'Začátek písničky uložený' : 'Hraje se celá písnička');
    return true;
  }
  // Seznam k vyťukání v okně týmu. Kousek z YouTube se převezme tak, jak je nastavený v Médiích.
  songGroups() {
    return songGroups(this.state.tracks, this.state.cuts, TRACKS);
  }
  pickSong(id, group, n) {
    const g = this.songGroups().find(g => g.id === group), song = g && g.songs[n]; if (!song) return;
    if (song.video) this.sound.broken.delete('yt-music-' + song.video);
    this.setTeam(id, { song }); this.setState({ songEdit: null });
  }
  setSongCut(team, start, length) {
    const cut = this.readCut(start, length); if (cut === null) return false;
    this.setTeam(team.id, { song: { ...team.song, cut } }); this.toast('Gólová píseň uložená');
    return true;
  }
  // Soubor zmizí i z disku, proto až na druhé ťuknutí. before uklidí, co z něj právě hraje.
  removeMedia(key, x, before) {
    this.confirm('media' + x.id, () => {
      before();
      this.setState(s => ({ [key]: s[key].filter(y => y.id !== x.id) }));
      store.deleteMedia(x.id).catch(this.failed('Soubor se nepodařilo smazat'));
    });
  }
  // Je kde ukázat video: v TV okně, nebo v náhledu na záložce Zápas.
  screenOn() { return !!this.state.tvDoc || this.state.tab === 'zapas'; }
  allTracks() { return [...this.state.tracks, ...(this.state.packMusic ? TRACKS : [])]; }
  allAds() { return [...this.state.vids, ...(this.state.packAds ? SPOTS : [])]; }
  randomAd() {
    const vs = this.screenOn() ? this.allAds() : this.state.packAds ? SPOTS : this.allAds();
    if (!vs.length) { this.toast('Nejdřív nahraj video v záložce Média'); return; }
    const pool = vs.length > 1 ? vs.filter(v => v.id !== this.lastAd) : vs;
    const v = pool[Math.floor(Math.random() * pool.length)];
    this.lastAd = v.id;
    this.program.ad(v);
  }

  // ---------- turnaj ----------
  standings() { return rules.standings(this.state.teams, this.state.history, this.state.manual); }
  setManual(patch) { this.put({ manual: { ...this.state.manual, ...patch } }); }
  // rows: { id, o kolik se která hodnota změnila }. order je ruční pořadí, null řadí podle bodů.
  fixTable(rows, order) {
    let fix = this.state.manual.fix;
    const known = (id) => this.state.teams.some(t => t.id === id);
    for (const r of rows) if (known(r.id)) fix = rules.addFix(fix, r.id, r.diff);
    this.setManual({ fix, order: order ? order.filter(known) : null });
    this.toast('Tabulka uložená'); return true;
  }
  plan(manual = this.state.manual) { return rules.schedule(this.state.teams, this.state.history, this.state.match, manual); }
  games() { return rules.bracket(this.state.history, this.state.match, this.plan().slots); }
  // Další zápas se předvyplní podle rozpisu. own znamená, že režie vybrala jiný.
  setup(next = this.plan().next) {
    const su = this.state.setup, same = next && ['homeId', 'awayId', 'tag'].every(k => su[k] === next[k]);
    const own = !!su.own && !same && [su.homeId, su.awayId].every(id => this.state.teams.some(t => t.id === id));
    return next && !own ? { min: su.min, homeId: next.homeId, awayId: next.awayId, tag: next.tag, own: false } : { ...su, own };
  }
  // Připraví libovolný zápas z rozpisu, třeba když tým zrovna chybí.
  prepare({ homeId, awayId, tag }) { if (!this.state.match && homeId && awayId) this.put({ setup: { ...this.state.setup, homeId, awayId, tag, own: true }, tab: 'zapas' }); }
  setSlot(tag, side, id) {
    const slots = this.state.manual.slots || {};
    this.setManual({ slots: { ...slots, [tag]: { ...slots[tag], [side]: id || null } } });
  }
  // Z jedné skupiny první se čtvrtým a druhý s třetím, ze dvou vítěz jedné s druhým z té druhé.
  seed() {
    const [a, b, c, d] = rules.semifinalists(this.state.teams, this.state.history, this.state.manual); if (![a, b, c, d].every(Boolean)) return;
    this.setManual({ slots: { ...this.state.manual.slots, 'Semifinále 1': { homeId: a, awayId: b }, 'Semifinále 2': { homeId: c, awayId: d } } });
    this.toast('Semifinále nasazené podle tabulky');
  }
  // ---------- skupiny ----------
  tagName(g) { const x = rules.groupOf(rules.split(this.state.teams, this.state.manual), g); return x ? 'Skupina ' + x : g.tag; }
  // list: [{ id, group }], null vrátí každý s každým.
  setGroups(list) { this.setManual({ groups: list ? Object.fromEntries(list.map(x => [x.id, x.group])) : null }); }
  groupVals(plan) {
    const st = this.state, { teams, history, match } = st, parts = rules.split(teams, st.manual), on = parts.length > 1, n = teams.length;
    const pace = rules.matchPace(history, st.setup.min), half = Math.ceil(n / 2);
    const about = (games) => { const t = Math.round(games * pace / 300000) * 5, h = Math.floor(t / 60), min = t % 60; return `${games} ${games === 1 ? 'zápas' : games < 5 ? 'zápasy' : 'zápasů'}, asi ${[h && h + ' h', (min || !h) && min + ' min'].filter(Boolean).join(' ')}`; };
    const left = plan.games.length + (match ? 1 : 0), end = new Date(Math.round((Date.now() + left * pace) / 300000) * 300000);
    // Jakmile se hraje skupina, změna přehází tabulku, proto se potvrzuje.
    const played = [...history, match].some(g => g && g.tag === 'Skupina');
    const safe = (key, label, act) => ({ label: st.armed === key ? 'Opravdu? Už se hrálo' : label, act: () => played ? this.confirm(key, act) : act() });
    const list = parts.flatMap((ids, i) => ids.map(id => ({ id, group: 'AB'[i] })));
    return {
      on, can: n >= 6, played, one: about(rules.gameCount([n])), two: about(rules.gameCount([half, n - half])),
      left: left && n > 1 ? `Zbývá ${about(left)}. Konec kolem ${end.toLocaleTimeString('cs-CZ', { hour: 'numeric', minute: '2-digit' })}.` : '',
      toOne: safe('g-one', 'Každý s každým', () => { if (on) this.setGroups(null); }),
      toTwo: safe('g-two', 'Dvě skupiny', () => { if (!on) this.setGroups(rules.draw(teams)); }),
      draw: safe('g-draw', 'Vylosovat skupiny na TV', () => this.program.draw()),
      parts: on ? parts.map((ids, i) => ({ name: 'AB'[i], teams: ids.map(id => ({ id, name: this.tName(id), color: this.tColor(id), logo: this.tLogo(id), stuck: ids.length < 3, move: safe('g-' + id, 'Do ' + 'BA'[i], () => this.setGroups(list.map(x => x.id === id ? { id, group: 'BA'[i] } : x))) })) })) : [],
    };
  }
  // Připraví zápas z pavouka na záložce Zápas, kde se ještě vybere délka.
  prepareGame(tag) {
    const g = this.games().find(x => x.tag === tag); if (g) this.prepare(g);
  }
  checkResult(p) {
    const known = (id) => this.state.teams.some(t => t.id === id) || this.state.history.some(h => h.homeId === id || h.awayId === id);
    if (!TAGS.includes(p.tag) || !known(p.homeId) || !known(p.awayId) || p.homeId === p.awayId) return null;
    return { homeId: p.homeId, awayId: p.awayId, tag: p.tag, sh: whole(p.sh, 99), sa: whole(p.sa, 99) };
  }
  // Oprava uloženého výsledku, bez id nový ručně dopsaný.
  saveResult(id, p) {
    const base = this.checkResult(p), old = id && this.state.history.find(h => h.id === id);
    if (!base || (id && !old) || (base.sh === base.sa && base.tag !== 'Skupina')) return false;
    const now = Date.now(), blank = { id: 'm' + now, date: now, startedAt: now, periods: 1, periodMin: 5, period: 1, events: [], manual: true };
    const rec = this.rec(rules.correct(old || blank, { ...base, so: p.so === true }, x => this.tName(x))), { history, postMatch } = this.state;
    store.saveMatch(rec).catch(this.failed('Zápas se nepodařilo uložit'));
    this.put({ history: old ? history.map(h => h.id === id ? rec : h) : [...history, rec], postMatch: postMatch && postMatch.id === rec.id ? rec : postMatch });
    this.setState({}, () => { if (this.state.countdown) this.offerSummary(); }); // připravený text mluví o starém skóre
    this.toast('Výsledek uložený'); return true;
  }
  // Oprava rozehraného zápasu. Přijde jen to, co se změnilo, čas a skóre mezitím běží dál.
  fixLive(p) {
    const m = this.state.match, base = m && this.checkResult({ ...m, ...p }); if (!base) return false;
    Object.assign(m, rules.correct(m, base, x => this.tName(x)));
    if (Object.keys(p).some(k => k !== 'clock')) m.summarized = false;
    if ('clock' in p) {
      m.clock = whole(p.clock, 5999); this.lastT = Date.now();
      if (m.clock > 0 && m.over) this.reopen(m);
    }
    this.setState({ lastGoal: 'homeId' in p || 'awayId' in p ? null : this.state.lastGoal }, () => {
      this.persist();
      if (this.state.countdown && (this.tied() || !this.offerSummary())) this.setState({ countdown: null }); // připravený text mluví o starém skóre
    });
    this.toast('Zápas opravený'); return true;
  }
  resetData() {
    this.confirm('reset', async () => {
      try { await store.resetTournament(); window.location.reload(); } catch (e) { this.failed('Data se nepodařilo smazat')(e); }
    });
  }
  lastMatchId() { const s = this.state; return s.match ? s.match.id : s.history.findLast(h => !h.manual)?.id || ''; } // ručně dopsaný výsledek záběry nemá
  pruneClips() {
    this.confirm('prune', async () => {
      const keep = this.lastMatchId();
      try { await store.deleteClipsExcept(keep); this.setState({ clips: this.state.clips.filter(c => c.matchId === keep) }); this.toast('Staré záběry jsou smazané'); } catch (e) { this.failed('Záběry se nepodařilo smazat')(e); }
    });
  }

  // ---------- hodnoty pro obrazovky ----------
  renderVals() {
    const st = this.state; const m = st.match; const so = st.so;
    const { program, sound, camera } = this;
    const hn = m ? this.tName(m.homeId) : '', an = m ? this.tName(m.awayId) : '';
    const edited = st.edit && st.teams.find(t => t.id === st.edit.id);
    const pref = (k, parse = x => x) => (e) => this.put({ [k]: parse(e.target.value) });
    const flip = (k) => () => this.put({ [k]: !st[k] });
    const setKey = (k) => (e) => this.setState({ [k]: e.target.value, ttsErr: null }, () => store.saveKeys({ oaiKey: this.state.oaiKey, elKey: this.state.elKey }));
    const plan = this.plan(), su = this.setup(plan.next);
    const setSetup = (k) => (e) => this.put({ setup: { ...su, own: su.own || k !== 'min', [k]: e.target.value } });
    let statusChip = '';
    if (m) {
      if (so && !so.done) statusChip = 'NÁJEZDY';
      else if (m.over) statusChip = 'KONEC';
      else if (!m.running) statusChip = 'PŘERUŠENO';
    }
    const tables = rules.tables(st.teams, st.history, st.manual).map(t => ({ name: t.name, rows: t.rows.map((r, i) => ({ id: r.id, group: t.name, gf: r.gf, ga: r.ga, pos: i + 1, name: r.name, color: r.color, logo: r.logo, z: r.z, v: r.v, r: r.r, p: r.p, sk: r.gf + ':' + r.ga, b: r.b })) }));
    const lastH = st.history[st.history.length - 1];
    const soTurnSide = so ? (so.h.length <= so.a.length ? 'h' : 'a') : 'h';
    const soDots = (arr, total) => {
      let s = arr.map(g => g ? '●' : '○').join(' ');
      for (let i = arr.length; i < Math.max(3, total); i++) s += (s ? ' ' : '') + '·';
      return s;
    };
    const soW = rules.soWinner(so);
    const slots = st.manual.slots || {}, auto = rules.bracket(st.history, m, this.plan({ ...st.manual, slots: {} }).slots), name = (id) => id ? this.tName(id) : null;
    const plainMatch = ({ id, homeId, awayId, tag, sh, sa, so }) => ({ id, homeId, awayId, tag, sh, sa, so: !!so });
    const saved = st.camId && !st.cams.some(x => x.id === st.camId) ? [{ id: st.camId, label: (st.camLabel || 'Uložená kamera') + ' (nepřipojeno)' }] : [];
    const evSrc = m ? m.events : (st.postMatch ? st.postMatch.events : []);
    const last = m && m.events.findLast(e => e.type !== 'end');
    const rec = this.summaryRec();
    const keep = this.lastMatchId();
    const oldClips = st.clips.filter(c => c.matchId !== keep);
    const guests = { ...st.guests, table: st.guests.table.map(r => ({ ...r, delLabel: st.armed === 'guest' + r.name ? 'Smazat?' : '×', onDel: () => this.removeGuest(r.name) })), url: st.guests.lan ? (st.guests.urls.includes(st.guestUrl) ? st.guestUrl : st.guests.urls[0]) : null };
    const win = guests.markets.find(k => k.id === 'win');
    const gb = (cs) => (cs.reduce((n, c) => n + c.size, 0) / 1e9).toFixed(1).replace('.', ',') + ' GB';

    return {
      replayRef: this.replayRef, adRef: this.adRef,
      // obraz
      stream: st.stream, noCamBg: !st.stream,
      showStart: !st.stream && !m && !program.busy,
      camErr: st.camErr, camInfo: camera.info(), notice: st.notice, toast: st.toast, saveErr: st.saveErr,
      onCloseNotice: () => this.setState({ notice: null }),
      onStartCam: () => camera.start(),
      tvOn: !!st.tvDoc, onOpenTv: () => this.openTv(),
      bugOn: !!m, homeAbbr: abbrOf(hn), awayAbbr: abbrOf(an), homeLogo: m && this.tLogo(m.homeId), awayLogo: m && this.tLogo(m.awayId), homeName: hn, awayName: an,
      homeColor: m ? this.tColor(m.homeId) : '#94A3B8', awayColor: m ? this.tColor(m.awayId) : '#94A3B8',
      scoreH: m ? m.sh : 0, scoreA: m ? m.sa : 0,
      clockDisplay: m ? this.fmt(m.clock) : '00:00', phase: m ? this.tagName(m) : '', statusChip,
      goalOn: !!st.goalFlash, goal: st.goalFlash || {},
      lastGoalOn: !!st.lastGoal, lastGoalLine: st.lastGoal ? st.lastGoal.line : '',
      commentLabel: 'KOMENTÁŘ · STUDIO CHRISTMASCUP', commentText: st.commentary.text,
      wipe: st.wipe, wipeText: st.wipeText, card: st.card, reel: st.reel, adOn: !!st.ad,
      replayOn: !!st.replay, replayBadge: (st.reel ? st.reel.badge || 'SOUHRN' : 'REPLAY') + (st.replay && st.replay.slow ? ' · ZPOMALENĚ' : ''),
      intermissionOn: st.intermission,
      countdown: st.countdown ? Math.max(1, Math.ceil((st.countdown.at - Date.now()) / 1000)) : 0,
      tables, standRows: tables.flatMap(t => t.rows), groups: this.groupVals(plan),
      lastResultLine: lastH ? ('Poslední zápas: ' + this.tName(lastH.homeId) + ' ' + lastH.sh + ':' + lastH.sa + ' ' + this.tName(lastH.awayId) + (lastH.so ? ' po nájezdech' : '')) : '',
      // sázky a vyhlášení
      guests, scene: st.scene, strip: win && guests.table.length ? win.picks : null,
      // Kód v rohu. Na obrazovce sázek je velký a vyhlášení patří vítězům.
      qrCorner: !!guests.url && (st.qr === 'on' ? !st.scene : st.qr === 'auto' && st.bets && !(m && m.running) && !(so && !so.done) && !st.goalFlash && !program.busy),
      tablet: st.tablet, onTablet: flip('tablet'), tablets: this.remote.count,
      qrMode: st.qr, onQrMode: (qr) => this.put({ qr }),
      onBets: () => program.bets(), betsOn: st.bets, onBetsOn: flip('bets'), onGuestUrl: (e) => this.setState({ guestUrl: e.target.value }),
      onDecide: (k, pick) => this.betAction('Sázku se nepodařilo rozhodnout', () => store.decideBet({ match: k.match, market: k.market, pick })),
      onUndecide: (id) => this.betAction('Rozhodnutí se nepodařilo vrátit', () => store.undecideBet(id)),
      onCustom: (c) => this.betAction('Sázku se nepodařilo vypsat', () => store.addCustomBet(c)),
      onCloseCustom: (k) => this.betAction('Sázku se nepodařilo upravit', () => store.closeCustomBet(k.custom, !k.closed)),
      onClearGuests: () => this.clearGuests(), clearGuestsLabel: st.armed === 'guests' ? 'Opravdu smazat sázkaře i sázky?' : 'Smazat všechny sázkaře',
      funOn: st.fun && !!m, onFun: () => this.toggleFun(), onFunPick: (f, side) => this.funEvent(f, side),
      onOut: (side) => this.quickEvent('out', 'Puk mimo: ' + (side === 'h' ? hn : an), { side }),
      onCeremony: () => program.ceremony(), finalDone: !!lastH && lastH.tag === 'Finále',
      // ovládání programu
      onAir: st.reel ? 'SOUHRN' + (st.reel.of ? ' ' + Math.max(1, st.reel.n) + '/' + st.reel.of : '') : st.replay ? 'REPLAY' : st.ad ? 'REKLAMA' : st.intermission ? 'TABULKA' : st.scene ? (st.scene.kind === 'bets' ? 'SÁZKY' : st.scene.kind === 'draw' ? 'LOSOVÁNÍ' : 'VYHLÁŠENÍ') : st.card ? 'TITULEK' : '',
      replayLeft: () => program.left(), liveReplay: !!st.replay && st.replay.mode === 'live', slow: !!st.replay && st.replay.slow, reelOn: !!st.reel,
      onSlow: () => program.toggleSlow(), onSkip: () => program.skipNow(), onLive: () => program.live(),
      onReplay: (s) => program.replay(s), canReplay: camera.canReplay(),
      onSummary: () => this.playSummary(), canSummary: !!rec && program.canSummarize(rec),
      onCancelCountdown: () => this.cancelCountdown(),
      onTable: () => program.table(), onAd: () => this.randomAd(), hasAds: this.allAds().length > 0, spot: st.ad && st.ad.spot ? st.ad : null,
      ytAd: st.ad && st.ad.video ? { ...st.ad, volume: st.musicVol, bind: () => {} } : null,
      // Pořadí podle čísla: přesunutý rám by prohlížeč načetl znovu.
      ytFrames: [
        st.ytMusic && { ...st.ytMusic, name: st.nowPlaying, volume: sound.level(), bind: (f) => { sound.ytVolume = f; }, onPlaying: () => { sound.waiting = false; }, onEnd: () => sound.ended(), onError: (why, offline) => sound.ytFailed(why, offline) },
        ...st.ytReady.map(f => ({ ...f, waiting: true, name: '', volume: 0, bind: () => {}, onPlaying: () => {}, onEnd: () => {}, onError: (why, offline) => sound.readyFailed(f, offline) })),
      ].filter(Boolean).sort((a, b) => a.no - b.no),
      // zápas
      mainStep: this.mainStep(), onMoment: () => this.moment(), onUndo: () => this.undo(), lastEvent: last ? last.label : '',
      onGoalH: () => this.goal('h'), onGoalA: () => this.goal('a'), onQuick: (t, l) => this.quickEvent(t, l),
      onPlus10: () => this.adjustClock(10), onMinus10: () => this.adjustClock(-10),
      canSO: !!m && !!m.over && !so && m.sh === m.sa && this.playOff(), onSO: () => this.startSO(),
      canEnd: !!m && !m.over, endLabel: st.armed === 'end' ? 'Opravdu uložit?' : 'Ukončit dřív', onEnd: () => this.endMatch(),
      cancelLabel: st.armed === 'cancel' ? 'Opravdu zahodit?' : 'Zahodit zápas', onCancelMatch: () => this.cancelMatch(),
      soOn: !!so && !so.done,
      soRows: so && m ? [
        { name: hn, color: this.tColor(m.homeId), dots: soDots(so.h, so.a.length) },
        { name: an, color: this.tColor(m.awayId), dots: soDots(so.a, so.h.length) },
      ] : [],
      soTurn: so && m ? (soTurnSide === 'h' ? hn : an) : '',
      onSOGoal: () => this.soShot(true), onSOMiss: () => this.soShot(false),
      soWinner: soW && m ? this.tName(soW === 'h' ? m.homeId : m.awayId) : '', onSOFinish: () => this.soFinish(),
      // navigace
      tab: st.tab, tabs: [['zapas', 'Zápas'], ['turnaj', 'Turnaj'], ['sazky', 'Sázky'], ['hudba', 'Média'], ['nastaveni', 'Nastavení']].map(([k, label]) => ({ k, label, on: st.tab === k, act: () => this.setState({ tab: k }) })),
      help: st.help, onHelp: () => this.setState({ help: !st.help }),
      // nový zápas
      hasMatch: !!m,
      program: plan.program.map(({ match: g, homeId, awayId, homeHint, awayHint, tag, live, group, n }) => ({
        n, tag, group, live: !!live, done: !!g && !live, next: !m && !g && su.homeId === homeId && su.awayId === awayId && su.tag === tag,
        home: g ? this.rec(g).homeName : name(homeId), away: g ? this.rec(g).awayName : name(awayId), homeHint, awayHint, homeColor: homeId ? this.tColor(homeId) : '#3A4E66', awayColor: awayId ? this.tColor(awayId) : '#3A4E66',
        sh: g && g.sh, sa: g && g.sa, ready: !g && !m && !!homeId && !!awayId && homeId !== awayId, onPrepare: () => this.prepare({ homeId, awayId, tag }),
      })),
      nextLine: su.own || plan.next ? `${name(su.homeId)} – ${name(su.awayId)}` : '', nextTag: this.tagName(su),
      planLine: plan.next ? `${name(plan.next.homeId)} – ${name(plan.next.awayId)}` : '', planTag: plan.next ? plan.next.tag : '', planOver: plan.over, groupLeft: plan.left, groupTotal: plan.total,
      onPlan: () => this.put({ setup: { ...st.setup, own: false } }),
      teamOpts: st.teams, tagOpts: TAGS, setup: su,
      onSetupHome: setSetup('homeId'), onSetupAway: setSetup('awayId'), onSetupTag: setSetup('tag'), onSetupMin: setSetup('min'), onLength: (min) => this.put({ setup: { ...st.setup, min: String(min) } }),
      onStartMatch: () => this.startMatch(), sameTeams: su.homeId === su.awayId, badLength: !this.length(),
      postLine: st.postMatch ? (r => r.homeName + ' ' + r.sh + ' : ' + r.sa + ' ' + r.awayName)(this.rec(st.postMatch)) : '',
      evLogOn: evSrc.length > 0, evRows: [...evSrc].reverse().map(e => ({ when: e.clock, label: e.label })),
      // turnaj
      teamRows: st.teams.map(t => ({ id: t.id, code: t.code, name: t.name, color: t.color, logo: t.logo, onName: (e) => this.setTeam(t.id, { name: e.target.value }), onEdit: () => this.editTeam(t.id) })),
      onAddTeam: () => {
        const id = 'tm' + Date.now();
        // Do vylosovaných skupin přibude do té menší a zůstane tam.
        if (st.manual.groups) { const parts = rules.split([...st.teams, { id }], st.manual); this.setGroups(parts.flatMap((ids, i) => ids.map(x => ({ id: x, group: 'AB'[i] })))); }
        this.put({ teams: [...st.teams, { id, name: 'Nový tým', color: PALETTE[st.teams.length % PALETTE.length], code: newCode(st.teams) }] });
        this.editTeam(id);
      },
      edit: edited ? {
        ...edited, busy: st.edit.busy, err: st.edit.err, palette: PALETTE,
        onClose: () => this.setState({ edit: null }),
        onName: (e) => this.setTeam(edited.id, { name: e.target.value }),
        onColor: (color) => this.setTeam(edited.id, { color }),
        onPick: (c) => this.setLogo(c.logo, { color: c.color, ...(canRename(edited.name) ? { name: c.name } : {}) }),
        onUrl: (url) => this.setLogo(url),
        onNoLogo: () => this.setTeam(edited.id, { logo: null }),
        onNoPhoto: () => { this.setTeam(edited.id, { photo: null }); this.dropPhoto(edited); },
        onPlayers: (e) => this.setTeam(edited.id, { players: e.target.value }), onInfo: (e) => this.setTeam(edited.id, { info: e.target.value }),
        codeUrl: guests.url ? guests.url + '#' + edited.code : null,
        codeLabel: st.armed === 'code' ? 'Opravdu? Tým se odhlásí' : 'Nový kód', onNewCode: () => this.confirm('code', () => this.setTeam(edited.id, { code: newCode(this.state.teams) })),
        songBusy: !!st.songEdit && st.songEdit.id === edited.id && st.songEdit.busy, songErr: st.songEdit && st.songEdit.id === edited.id ? st.songEdit.err : null,
        songs: this.songGroups().map(g => ({ id: g.id, label: g.label, songs: g.songs.map(s => ({ name: s.name, on: !!edited.song && (s.video ? s.video === edited.song.video : s.track === edited.song.track) })) })),
        onPickSong: (group, n) => this.pickSong(edited.id, group, n),
        onSong: (url) => this.setSong(edited.id, url),
        songRow: edited.song ? {
          name: edited.song.name, yt: !!edited.song.video, cut: edited.song.cut ? { from: clock(edited.song.cut.from), len: String(edited.song.cut.len || '') } : null,
          onCut: (from, len) => this.setSongCut(edited, from, len), playing: !!st.nowPlaying && sound.role === edited.id,
          onPlay: () => {
            if (st.nowPlaying && sound.role === edited.id) { sound.stopMusic(); return; }
            const t = sound.goalSong(edited);
            if (t) sound.play(t, edited.id, edited.song.cut); else this.toast(edited.song.video && !this.screenOn() ? 'Pro YouTube otevři TV okno' : 'Tahle píseň teď nejde přehrát, vyber jinou');
          },
          onDel: () => this.setTeam(edited.id, { song: null }),
        } : null,
        delLabel: st.armed === 'team' ? 'Opravdu smazat?' : 'Smazat tým', canDel: st.teams.length > 2 && !(m && [m.homeId, m.awayId].includes(edited.id)),
        onDel: () => this.confirm('team', () => {
          this.dropPhoto(edited);
          const free = (id) => id === edited.id ? null : id, old = this.state.manual.slots || {};
          this.put({ teams: this.state.teams.filter(x => x.id !== edited.id), edit: null, manual: { ...this.state.manual, slots: Object.fromEntries(Object.entries(old).map(([k, s]) => [k, { homeId: free(s.homeId), awayId: free(s.awayId) }])) } });
        }),
      } : null,
      onToggleIntermission: () => program.table(), intermissionBtnLabel: st.intermission ? 'Skrýt tabulku z TV' : 'Ukázat tabulku na TV',
      games: this.games().map((g, i) => {
        const r = g.match && this.rec(g.match), s = slots[g.tag] || {};
        return {
          tag: g.tag, state: g.state, win: g.win, homeId: g.homeId, awayId: g.awayId, ready: !!g.homeId && !!g.awayId && g.homeId !== g.awayId,
          home: r ? r.homeName : name(g.homeId), away: r ? r.awayName : name(g.awayId), sh: r && r.sh, sa: r && r.sa, matchId: g.state === 'done' ? r.id : null,
          slotH: s.homeId || '', slotA: s.awayId || '', autoH: name(auto[i].homeId), autoA: name(auto[i].awayId),
          onHome: (e) => this.setSlot(g.tag, 'homeId', e.target.value), onAway: (e) => this.setSlot(g.tag, 'awayId', e.target.value), onPrepare: () => this.prepareGame(g.tag),
        };
      }),
      canSeed: st.teams.length >= 4, onSeed: () => this.seed(),
      seeded: Object.values(slots).some(s => s.homeId || s.awayId), onUnseed: () => this.confirm('slots', () => this.setManual({ slots: {} })), unseedLabel: st.armed === 'slots' ? 'Opravdu zrušit?' : 'Zrušit nasazení',
      tableFix: {
        order: !!st.manual.order, on: !!st.manual.order || Object.keys(st.manual.fix || {}).length > 0,
        onSave: (rows, order) => this.fixTable(rows, order), resetLabel: st.armed === 'fix' ? 'Opravdu zrušit úpravy?' : 'Zrušit ruční úpravy', onReset: () => this.confirm('fix', () => { this.setManual({ fix: {}, order: null }); this.toast('Tabulka se zase počítá sama'); }),
      },
      onAddResult: (p) => this.saveResult(null, p),
      liveFix: m ? { ...plainMatch(m), clock: Math.ceil(m.clock), onSave: (p) => this.fixLive(p) } : null,
      statRows: rules.playerStats(st.teams, st.history, m),
      histEmpty: !st.history.length,
      histRows: [...st.history].reverse().map(h => {
        const r = this.rec(h);
        return {
          fix: plainMatch(h), homeName: r.homeName, awayName: r.awayName, onFix: (p) => this.saveResult(h.id, p),
          line: r.homeName + ' ' + h.sh + ' : ' + h.sa + ' ' + r.awayName + (h.so ? ' (sn)' : ''),
          sub: h.tag + (h.manual ? ' · dopsáno ručně' : '') + ' · ' + new Date(h.date).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }),
          canPlay: !(m && m.running) && program.canSummarize(r), onPlay: () => program.summary(r),
          delLabel: st.armed === 'match' + h.id ? 'Smazat?' : '×', onDel: () => this.deleteMatch(h.id),
        };
      }),
      // média
      uploading: st.uploading,
      ytBusy: st.ytBusy, ytErr: st.ytErr, onYtMusic: (url) => this.addYoutube({ url }, 'music', 'tracks'), onYtAd: (url) => this.addYoutube({ url }, 'ad', 'vids'),
      hits: HITS.length, hasHits: HITS.every(h => st.tracks.some(t => t.yt === h.video)), onHits: () => this.addYoutube({ songs: HITS }, 'music', 'tracks'),
      onMusicFiles: (e) => this.upload(e, 'music', 'tracks'), onVidFiles: (e) => this.upload(e, 'ad', 'vids'),
      trackRows: st.tracks.map(t => ({ id: t.id, name: t.name, yt: !!t.yt, cut: st.cuts[t.yt] ? { from: clock(st.cuts[t.yt].from), len: String(st.cuts[t.yt].len || '') } : null, onCut: (from, len) => this.setCut(t.yt, from, len), onPlay: () => sound.play(t), delLabel: st.armed === 'media' + t.id ? 'Smazat?' : '×', onDel: () => this.removeMedia('tracks', t, () => { if (this.state.nowPlaying === t.name) sound.stopMusic(); }) })),
      vidRows: st.vids.map(v => ({ name: v.name, yt: !!v.yt, onPlay: () => program.ad(v), delLabel: st.armed === 'media' + v.id ? 'Smazat?' : '×', onDel: () => this.removeMedia('vids', v, () => { if (this.state.ad && this.state.ad.name === v.name) program.live(); }) })),
      nowPlaying: st.nowPlaying, onSkipTrack: () => sound.playRandom(), hasMusic: this.allTracks().length > 0,
      packMusic: st.packMusic, onPackMusic: flip('packMusic'), packTracks: TRACKS.map(t => ({ name: t.name, onPlay: () => sound.play(t) })),
      packAds: st.packAds, onPackAds: flip('packAds'), packSpots: SPOTS.map(s => ({ name: s.name, onPlay: () => program.ad(s) })),
      musicQuickLabel: st.nowPlaying ? 'Zastavit hudbu' : 'Pustit hudbu', onMusicQuick: () => sound.toggleMusic(),
      autoDJLabel: 'Auto DJ při přerušení: ' + (st.autoDJ ? 'zapnuto' : 'vypnuto'), onAutoDJ: flip('autoDJ'),
      musicVol: st.musicVol, onMusicVol: (e) => this.setState({ musicVol: parseFloat(e.target.value) }, () => { sound.setLevel(); this.persist(); }),
      // nastavení
      camOpts: [...(st.camId ? [] : [{ id: '', label: 'Automaticky (GoPro, pokud je připojená)' }]), ...saved, ...st.cams],
      camId: st.camId, onCamPick: (e) => this.setState({ camId: e.target.value }, () => camera.start()), onRefreshCams: () => camera.refresh(),
      micId: st.micId, micLabel: st.micLabel, micErr: st.micErr, onMicPick: (e) => this.setState({ micId: e.target.value }, () => { store.saveMic(this.state.micId); camera.pickMic(); }),
      micOpts: [{ id: '', label: 'Zvuk do záznamů: výchozí mikrofon' }, { id: 'off', label: 'Zvuk do záznamů: vypnuto' }, ...(st.micId && st.micId !== 'off' && !st.mics.some(m => m.id === st.micId) ? [{ id: st.micId, label: 'Zvuk do záznamů: uložený mikrofon (nepřipojeno)' }] : []), ...st.mics.map(m => ({ id: m.id, label: 'Zvuk do záznamů: ' + m.label }))],
      commentSec: st.commentSec, onCommentSec: pref('commentSec', Number),
      zoom: st.zoom, zoomX: st.zoomX, zoomY: st.zoomY, onZoom: pref('zoom', Number), onZoomX: pref('zoomX', Number), onZoomY: pref('zoomY', Number), onZoomOff: () => this.put({ zoom: 100, zoomX: 50, zoomY: 50 }),
      mirror: st.mirror, replayMirror: st.replay && st.replay.mode === 'reel' ? !!st.replay.mirror : st.mirror,
      onMirror: () => this.put({ mirror: !st.mirror, zoomX: 100 - st.zoomX }), // výřez zůstane na stejném místě stolu
      swap: st.swap, onSwap: () => this.put({ swap: !st.swap }),
      autoSum: st.autoSum, onAutoSum: flip('autoSum'),
      ai: st.ai, aiErr: st.aiErr, aiTest: !!st.aiTest, onAi: () => this.toggleAi(),
      clipInfo: st.clips.length + ' (' + gb(st.clips) + ')', oldClips: oldClips.length,
      pruneLabel: st.armed === 'prune' ? 'Opravdu smazat ' + 'staré záběry: ' + oldClips.length + ' (' + gb(oldClips) + ')?' : 'Smazat záběry starších zápasů', onPrune: () => this.pruneClips(),
      outId: st.outId, outErr: st.outErr,
      outOpts: [{ id: '', label: 'Zvuk: výchozí výstup Windows' }, ...(st.outId && !st.outs.some(o => o.id === st.outId) ? [{ id: st.outId, label: 'Zvuk: uložený výstup' }] : []), ...st.outs.map(o => ({ id: o.id, label: 'Zvuk: ' + o.label }))],
      onOutPick: (e) => this.setState({ outId: e.target.value }, () => { this.persist(); sound.applyOutput(); }), onRefreshOuts: () => sound.refreshOuts(),
      ttsOn: st.tts, ttsLabel: 'Hlasový komentátor: ' + (st.tts ? 'zapnuto' : 'vypnuto'), onTts: () => { if (st.tts) sound.hush(); this.put({ tts: !st.tts }); },
      ttsEngine: st.ttsEngine, onTtsEngine: (e) => { sound.voices.clear(); this.put({ ttsEngine: e.target.value, ttsErr: null }); },
      engBrowser: st.ttsEngine === 'browser', engOpenAI: st.ttsEngine === 'openai', engEleven: st.ttsEngine === 'eleven',
      oaiKey: st.oaiKey, onOaiKey: setKey('oaiKey'), elKey: st.elKey, onElKey: setKey('elKey'),
      oaiVoice: st.oaiVoice, onOaiVoice: pref('oaiVoice'), elVoiceId: st.elVoiceId, onElVoiceId: pref('elVoiceId'), ttsErr: st.ttsErr,
      voiceOpts: (() => {
        let vs = [];
        try { vs = window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) {}
        const opts = [...vs].sort((a, b) => {
          const ac = a.lang && a.lang.toLowerCase().indexOf('cs') === 0 ? 0 : 1;
          const bc = b.lang && b.lang.toLowerCase().indexOf('cs') === 0 ? 0 : 1;
          return ac - bc || a.name.localeCompare(b.name);
        }).map(v => ({ id: v.name, label: v.name + ' (' + v.lang + ')' }));
        return [{ id: '', label: 'Automaticky (první český hlas)' }, ...opts];
      })(),
      voiceSel: st.voiceName, onVoicePick: pref('voiceName'),
      ttsRate: st.ttsRate, onTtsRate: pref('ttsRate', parseFloat), ttsPitch: st.ttsPitch, onTtsPitch: pref('ttsPitch', parseFloat),
      onTtsTest: () => { this.setState({ ttsErr: null }); sound.voices.clear(); sound.speak('Vítejte u přenosu ChristmasCup! Puk je ve hře a my se máme na co těšit.'); },
      personaSel: st.persona, onPersona: pref('persona'),
      sirenLabel: 'Výkřik při gólu, buzzer a přechody: ' + (st.siren ? 'zapnuto' : 'vypnuto'), onSiren: flip('siren'),
      backupDir: st.backups && st.backups.dir,
      backups: { err: st.backups && st.backups.err, busy: st.backupBusy, onNow: () => this.backupNow(),
        rows: ((st.backups && st.backups.list) || []).map(b => ({ id: b.id, at: b.at, why: b.why, teams: b.teams, matches: b.matches, guests: b.guests, missing: b.missing, label: st.armed === 'zaloha' + b.id ? 'Opravdu?' : 'Obnovit', onRestore: () => this.restoreBackup(b) })) },
      resetLabel: st.armed === 'reset' ? 'Opravdu smazat týmy, zápasy, záběry i sázky?' : 'Smazat všechna data turnaje', onResetData: () => this.resetData(),
    };
  }

  render() {
    if (this.state.gone) return html`<div class="spojeni"><div><h1>Režie běží v jiném okně</h1><p>Tohle okno můžeš zavřít. Zápas pokračuje v tom druhém.</p><button class="b gold" onClick=${() => location.reload()}>Řídit odsud</button></div></div>`;
    const v = this.vals = this.renderVals();
    return html`<${Fragment}>
      <${Pojistka}><${Panel} v=${v} /></>
      ${this.state.tvRoot ? ReactDOM.createPortal(html`<${Pojistka} text=${null}><${Stage} v=${v} main=${true} /></>`, this.state.tvRoot) : null}
    </>`;
  }
}

const mount = document.getElementById('app');
store.load()
  .then(boot => ReactDOM.createRoot(mount).render(html`<${Pojistka}><${App} boot=${boot} /></>`))
  .catch(e => { mount.textContent = 'Nepodařilo se načíst databázi: ' + e.message + '. Zavři okno a spusť znovu start.bat.'; });
