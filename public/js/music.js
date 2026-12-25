// Vestavěná hudba: noty, které zahraje prohlížeč jako stadionové varhany.
// Melodie jsou lidové, dávno volné nebo vlastní, žádná nahrávka tu není.

// mel: noty oddělené mezerou, za dvojtečkou délka v dobách (jinak 1), "-" je pauza.
// chords: jeden akord na takt. Svislítka v mel oddělují takty.
export const TRACKS = [
  { id: 'v-skakal', name: 'Skákal pes (varhany)', bpm: 132, bar: 2,
    mel: 'g4:.5 g4:.5 e4 | g4:.5 g4:.5 e4 | g4:.5 g4:.5 a4:.5 g4:.5 | g4 f4 | f4:.5 f4:.5 d4 | f4:.5 f4:.5 d4 | f4:.5 f4:.5 g4:.5 f4:.5 | f4 e4',
    chords: 'C C C G G G G C' },
  { id: 'v-kocka', name: 'Kočka leze dírou (varhany)', bpm: 138, bar: 2,
    mel: 'c4:.5 d4:.5 e4:.5 f4:.5 | g4 g4 | a4 a4 | g4:2 | a4 a4 | g4:2 | f4:.5 f4:.5 f4:.5 f4:.5 | e4 e4 | d4 d4 | g4:2 | f4:.5 f4:.5 f4:.5 f4:.5 | e4 e4 | d4 d4 | c4:2',
    chords: 'C C F C F C G C G G G C G C' },
  { id: 'v-ovcaci', name: 'Ovčáci, čtveráci (varhany)', bpm: 134, bar: 2,
    mel: 'c4:.5 e4:.5 g4 | c4:.5 e4:.5 g4 | e4:.5 e4:.5 d4:.5 e4:.5 | f4 d4 | c4:.5 e4:.5 g4 | c4:.5 e4:.5 g4 | e4:.5 e4:.5 d4:.5 e4:.5 | d4 c4',
    chords: 'C C C G C C C C' },
  { id: 'v-vltava', name: 'Vltava, Bedřich Smetana (varhany)', bpm: 104, bar: 2,
    mel: 'a4:.67 b4:.33 c5:.67 d5:.33 | e5 e5 | f5 f5 | e5:2 | f5 f5 | e5:2 | d5:.67 d5:.33 d5:.67 d5:.33 | c5 c5 | b4 b4 | a4:2',
    chords: 'Am Am Dm Am Dm Am Dm Am E Am' },
  { id: 'v-rolnicky', name: 'Rolničky (varhany)', bpm: 176, bar: 4,
    mel: 'e4 e4 e4:2 | e4 e4 e4:2 | e4 g4 c4:1.5 d4:.5 | e4:4 | f4 f4 f4:1.5 f4:.5 | f4 e4 e4 e4:.5 e4:.5 | e4 d4 d4 e4 | d4:2 g4:2 | e4 e4 e4:2 | e4 e4 e4:2 | e4 g4 c4:1.5 d4:.5 | e4:4 | f4 f4 f4:1.5 f4:.5 | f4 e4 e4 e4:.5 e4:.5 | g4 g4 f4 d4 | c4:4',
    chords: 'C C C C F C G G C C C C F C G C' },
  { id: 'v-oda', name: 'Óda na radost (varhany)', bpm: 138, bar: 4,
    mel: 'e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | e4:1.5 d4:.5 d4:2 | e4 e4 f4 g4 | g4 f4 e4 d4 | c4 c4 d4 e4 | d4:1.5 c4:.5 c4:2',
    chords: 'C G C G C G C C' },
  { id: 'v-polka', name: 'Polka od mantinelu', bpm: 126, bar: 2,
    mel: 'g4:.5 c5:.5 e5 | d5:.5 c5:.5 g4 | a4:.5 c5:.5 f5 | e5:2 | d5:.5 b4:.5 g4 | f5:.5 d5:.5 b4 | e5:.5 d5:.5 c5:.5 b4:.5 | c5 g4 | g4:.5 c5:.5 e5 | g5:.5 e5:.5 c5 | a4:.5 c5:.5 f5 | a5 f5 | e5:.5 c5:.5 e5 | d5:.5 b4:.5 d5 | c5:.5 g4:.5 e4:.5 g4:.5 | c5:2',
    chords: 'C C F C G G G C C C F F C G C C' },
  { id: 'v-utok', name: 'Varhany do útoku', bpm: 150, bar: 4,
    mel: 'c4:.5 c4:.5 e4 g4:2 | c4:.5 c4:.5 e4 g4:2 | f4:.5 f4:.5 a4 c5:2 | g4:.5 g4:.5 b4 d5:2 | c5:.5 g4:.5 c5:.5 g4:.5 e5 - | d5:.5 b4:.5 d5:.5 b4:.5 f5 - | e5 d5 c5 b4 | c5:3 -',
    chords: 'C C F G C G G C' },
  { id: 'v-bubny', name: 'Bubny a tleskání kotle', bpm: 128, bar: 4, drums: true,
    mel: 'x x -:2 | x:.5 x:.5 x -:2 | x:.5 x:.5 x:.5 x:.5 -:2 | x x -:2', chords: '- - - -' },
];

const STEP = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
export const midi = (n) => STEP[n[0]] + 12 * (Number(n.at(-1)) + 1);
export function bars(track) {
  return track.mel.split('|').map(b => b.trim().split(/\s+/).map(x => { const [n, d] = x.split(':'); return { n, d: d ? Number(d) : 1 }; }));
}
const hz = (m) => 440 * 2 ** ((m - 69) / 12);

async function render(track) {
  const RATE = 32000, beat = 60 / track.bpm, tune = bars(track), chords = track.chords.split(' ');
  const pass = tune.length * track.bar * beat;
  const passes = Math.max(2, Math.round(32 / pass));
  const ac = new OfflineAudioContext(1, Math.ceil((pass * passes + 2) * RATE), RATE);
  const out = ac.createDynamicsCompressor(); out.threshold.value = -14; out.connect(ac.destination);
  // Ozvěna haly: doznívající šum.
  const hall = ac.createConvolver(), wet = ac.createGain(), ir = ac.createBuffer(1, RATE * 1.4, RATE), d = ir.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
  hall.buffer = ir; wet.gain.value = 0.3; hall.connect(wet).connect(out);
  const noise = ac.createBuffer(1, RATE, RATE), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  // Poměr rejstříků varhan.
  const organ = ac.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.7, 0.45, 0.4, 0.1, 0.25, 0, 0.2]));

  const tone = (m, t, len, vol, wave) => {
    const o = ac.createOscillator(), g = ac.createGain();
    if (wave) o.type = wave; else o.setPeriodicWave(organ);
    o.frequency.value = hz(m);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.setValueAtTime(vol, t + Math.max(0.02, len - 0.04)); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g); g.connect(out); g.connect(hall); o.start(t); o.stop(t + len);
  };
  const kick = (t, vol = 0.8) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.14);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(g); g.connect(out); g.connect(hall); o.start(t); o.stop(t + 0.3);
  };
  const clap = (t, vol = 0.35) => [0, 0.011, 0.023].forEach(dt => {
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    n.buffer = noise; f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.9;
    g.gain.setValueAtTime(vol, t + dt); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.12);
    n.connect(f).connect(g); g.connect(out); g.connect(hall); n.start(t + dt, dt * 9); n.stop(t + dt + 0.13);
  });

  const playBar = (p, i) => {
    const up = track.drums ? 0 : p; // každé opakování o půltón výš, jako na stadionu
    const start = (p * tune.length + i) * track.bar * beat, c = chords[i];
    let t = start;
    for (const { n, d: len } of tune[i]) {
      if (n === 'x') { kick(t); clap(t, 0.5); } else if (n !== '-') { tone(midi(n) + 12 + up, t, len * beat * 0.92, 0.16); tone(midi(n) + up, t, len * beat * 0.92, 0.1); }
      t += len * beat;
    }
    if (track.drums) { if (p % 2) for (let b = 0; b < track.bar; b++) kick(start + b * beat, 0.4); return; }
    const root = midi(c[0].toLowerCase() + '3') + up, chord = [0, c.endsWith('m') ? 3 : 4, 7];
    for (let b = 0; b < track.bar; b++) {
      const at = start + b * beat;
      if (b % 2 === 0) { tone(root - 12 + (b % 4 === 2 ? -5 : 0), at, beat * 0.8, 0.3, 'triangle'); kick(at, 0.5); }
      else { chord.forEach(x => tone(root + x, at, beat * 0.35, 0.07)); clap(at, 0.3); }
    }
  };
  // Noty se přidávají po taktech těsně předem. Všechny najednou by výrobu mnohonásobně zpomalily.
  playBar(0, 0);
  for (let n = 1; n < passes * tune.length; n++) {
    ac.suspend(n * track.bar * beat - 0.05).then(() => { playBar(Math.floor(n / tune.length), n % tune.length); ac.resume(); });
  }
  return wav(await ac.startRendering());
}

// Dorovná hlasitost a zabalí zvuk do WAV.
function wav(buf) {
  const s = buf.getChannelData(0); let peak = 0;
  for (const x of s) peak = Math.max(peak, Math.abs(x));
  const k = 0.85 / (peak || 1), v = new DataView(new ArrayBuffer(44 + s.length * 2));
  const put = (at, str) => [...str].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
  put(0, 'RIFF'); v.setUint32(4, 36 + s.length * 2, true); put(8, 'WAVEfmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, buf.sampleRate, true); v.setUint32(28, buf.sampleRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); put(36, 'data'); v.setUint32(40, s.length * 2, true);
  for (let i = 0; i < s.length; i++) v.setInt16(44 + i * 2, s[i] * k * 32767, true);
  return new Blob([v], { type: 'audio/wav' });
}

const urls = new Map(); // zahraje se jednou, pak už se jen přehrává
const ready = new Set();
export function trackUrl(track) {
  if (track.url) return track.url;
  if (!urls.has(track.id)) {
    const p = render(track).then(b => { ready.add(track.id); return URL.createObjectURL(b); });
    p.catch(() => urls.delete(track.id)); // příště se to zkusí znovu
    urls.set(track.id, p);
  }
  return urls.get(track.id);
}
export const isReady = (track) => !!(track.url || track.yt) || ready.has(track.id);
// Výroba skladby trvá i několik sekund, proto se po otevření režie připraví jedna po druhé.
export async function prepareTracks() {
  for (const t of TRACKS) try { await trackUrl(t); } catch (e) {}
}
