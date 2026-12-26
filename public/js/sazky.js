// Mobil hosta: skóre, kurzy, sázky a pořadí. Všechno počítá server.
import { html, React, ReactDOM, ink as pismo, useFokus } from './lib.js';
import { Ikona, Prazdno } from './ikony.js';
import { Hokejista, HO, rekni } from './hokejista.js';
import { pickOf, mince } from './fun.js';
import { Prubeh, Turnaj } from './turnaj.js';
import { Tym } from './tym.js';

const { useState, useEffect, useLayoutEffect, useRef } = React;
// Přihlášení se pamatuje v mobilu: sázkař svým klíčem, tým svým kódem.
const memory = {};
const pamet = (key) => [() => { try { return localStorage.getItem(key); } catch (e) { return memory[key] || null; } }, (t) => { memory[key] = t; try { if (t) localStorage.setItem(key, t); else localStorage.removeItem(key); } catch (e) {} }];
const [getToken, setToken] = pamet('vrbcoin'), [getCode, setCode] = pamet('vrbcoin-tym');
// Odkaz z QR kódu týmu nese kód za křížkem.
if (/^#\d{4}$/.test(location.hash)) { setCode(location.hash.slice(1)); history.replaceState(null, '', location.pathname); }

const num = (n) => Math.round(n).toLocaleString('cs-CZ');
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
const kurz = (o) => '1 : ' + String(o).replace('.', ',');
// Na světlé barvě týmu tmavé písmo.
const ink = (hex) => pismo(hex, '#0E2238');
// Klávesa zavře obrazovku přes celý mobil stejně jako dotyk.
const useKlavesa = (close) => useEffect(() => { const k = (e) => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); close(); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
const tone = (n) => n > 0 ? 'plus' : n < 0 ? 'minus' : 'sede';
const time = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');

async function api(method, path, body) {
  const token = getToken(), code = getCode(), slow = method === 'POST' && path.startsWith('tym'); // logo a píseň se hledají na internetu
  let r;
  try { r = await fetch('api/' + path, { method, body: body instanceof Blob ? body : body && JSON.stringify(body), headers: { ...(token ? { Authorization: 'Bearer ' + token } : {}), ...(code ? { 'X-Tym': code } : {}) }, signal: AbortSignal.timeout(slow ? 45000 : 6000) }); }
  catch (e) { throw Object.assign(new Error('Spojení s turnajem vypadlo. Jsi na domácí Wi-Fi?'), { offline: true }); }
  const out = await r.json().catch(() => ({}));
  if (r.status === 401) setToken(null);
  if (r.status === 403 && getCode() === code) setCode(null);
  if (!r.ok) throw Object.assign(new Error(out.error || 'Něco se pokazilo.'), { code: r.status });
  return out;
}

function Hlava({ v, tym }) {
  const m = v.match, me = v.me;
  const state = m && (m.so ? 'Nájezdy' : m.over ? 'Konec' : `Zbývá ${time(m.clock)}`);
  const team = (t) => html`${t.logo ? html`<span class="logo-tymu"><img src=${'files/' + t.logo} alt="" /></span>` : null}<span>${t.name}</span>`;
  return html`<div class="hlava">
    ${m ? html`<div class="skore"><div>${team(m.home)}</div><div class="stav-hry"><b>${m.sh} : ${m.sa}</b><small>${state}</small></div><div>${team(m.away)}</div></div>` : html`<div class="skore nic">${v.next ? `Další zápas: ${v.next.home.name} – ${v.next.away.name}` : 'Teď se nehraje'}</div>`}
    ${me ? html`<div class="ucet"><span>${me.name}</span><span><b>${num(me.balance)}</b> ${mince(me.balance)}</span></div>` : tym ? html`<div class="ucet" style=${{ background: tym.color, color: ink(tym.color) }}><span>${tym.name}</span></div>` : null}
  </div>`;
}

function Vstup({ onJoin, err }) {
  const [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e) => { e.preventDefault(); setBusy(true); await onJoin(name); setBusy(false); };
  return html`<form class="vstup" onSubmit=${send}>
    <h1>Vsaď si na ChristmasCup</h1>
    <p>Do začátku dostaneš 1 000 VrbCoinů. Je to jen hra, za opravdové peníze se koupit ani vyměnit nedají.</p>
    <input value=${name} onChange=${(e) => setName(e.target.value)} placeholder="Tvoje přezdívka" aria-label="Přezdívka" maxLength="16" autoComplete="off" enterKeyHint="go" />
    ${err ? html`<div class="zprava" role="alert">${err}</div>` : null}
    <button class="hl" disabled=${busy || name.trim().length < 2}>Začít sázet</button>
  </form>`;
}

// Kód od režie přihlásí celý tým. Sázet se dá i bez něj.
function Kod({ onCode, err }) {
  const [code, setKod] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e) => { e.preventDefault(); setBusy(true); await onCode(code); setBusy(false); };
  return html`<form class="vstup kod-vstup" onSubmit=${send}>
    <h2>Hraješ za tým?</h2>
    <p>Napiš čtyřmístný kód od režie. Nastavíš fotku, barvu, logo, gólovou píseň a řekneš komentátorovi něco o vás.</p>
    <input class="cislice" value=${code} onChange=${(e) => setKod(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder="0000" aria-label="Kód týmu" autoComplete="off" enterKeyHint="go" />
    ${err ? html`<div class="zprava" role="alert">${err}</div>` : null}
    <button class="hl tmave" disabled=${busy || code.length < 4}>Přihlásit tým</button>
  </form>`;
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const OPEN = 'vrbcoin-ceka';
const waitingIds = () => { try { return new Set(JSON.parse(localStorage.getItem(OPEN)) || []); } catch (e) { return new Set(); } };
const saveWaiting = (ids) => { try { localStorage.setItem(OPEN, JSON.stringify([...ids])); } catch (e) {} };

// Číslo, které se doběhne na novou hodnotu.
function Nabihani({ from, to, wait }) {
  const [n, setN] = useState(calm() ? to : from);
  useEffect(() => {
    if (from === to || calm()) return setN(to);
    let id; const start = performance.now() + wait;
    const step = (now) => { const x = Math.min(1, Math.max(0, (now - start) / 1100)); setN(from + (to - from) * (1 - (1 - x) ** 3)); if (x < 1) id = requestAnimationFrame(step); };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
  }, [from, to]);
  return num(n);
}

const rnd = (a, b) => a + Math.random() * (b - a);
const paper = () => Array.from({ length: 46 }, (x, i) => ({ left: rnd(0, 100) + '%', width: rnd(7, 13), height: rnd(10, 20), background: ['#C8102E', '#0E2238', '#FFFFFF', '#1C7C54', '#3E7BFA'][i % 5], animationDuration: rnd(1.6, 3) + 's', animationDelay: rnd(0, 0.7) + 's', '--x': rnd(-70, 70) + 'px', '--r': rnd(360, 1100) + 'deg' }));
const coins = () => Array.from({ length: 14 }, (x, i) => ({ left: rnd(16, 74) + '%', bottom: 6 + (i % 5) * 9, animationDelay: 0.25 + i * 0.08 + 's' }));

// Výsledek sázky přes celou obrazovku. Dotyk ho hned schová a nic pod ním omylem nestiskne.
function Vysledek({ bets, balance, onClose }) {
  const won = bets.filter(b => b.state === 'won'), paid = won.reduce((s, b) => s + b.win, 0), net = paid - bets.reduce((s, b) => s + b.stake, 0), win = net > 0;
  const [bits] = useState(() => win && !calm() ? { paper: paper(), coins: coins() } : null);
  useEffect(() => { const to = setTimeout(onClose, win ? 4500 : 3200); return () => clearTimeout(to); }, []);
  useKlavesa(onClose);
  const up = () => setTimeout(onClose, 60); // až po kliknutí, jinak by propadlo na tlačítko pod tím
  return html`<div class=${'vysledek ' + (win ? 'vyhra' : 'prohra')} role="status" onPointerDown=${(e) => { e.currentTarget.style.opacity = 0; }} onPointerUp=${up} onPointerCancel=${onClose}>
    ${bits ? html`<div class="papirky">${bits.paper.map((s, i) => html`<i key=${i} style=${s}></i>`)}</div>` : null}
    <div class="vysledek-co">
      <h2>${win ? 'Výhra!' : 'Tentokrát ne'}</h2>
      <strong>${signed(net)}</strong>
      ${bets.slice(0, bets.length > 4 ? 3 : 4).map(b => html`<p key=${b.id}><span>${b.label}</span><b>${b.state === 'won' ? '+' + num(b.win - b.stake) : '−' + num(b.stake)}</b></p>`)}
      ${bets.length > 4 ? html`<p>A další sázky: ${bets.length - 3}</p>` : null}
    </div>
    <div class="branka">
      ${bits ? bits.coins.map((s, i) => html`<i class="mince" key=${i} style=${s}></i>`) : null}
      <svg viewBox="0 0 240 120" aria-hidden="true"><path class="sit" d="M10 24H230M10 44H230M10 64H230M10 84H230M10 104H230M32 6V116M54 6V116M76 6V116M98 6V116M120 6V116M142 6V116M164 6V116M186 6V116M208 6V116" /><path class="tyc" d="M6 118V6H234V118" /></svg>
      ${win ? null : html`<i class="puk-vedle"></i>`}
    </div>
    <div class="vysledek-stav">Máš <b><${Nabihani} from=${balance - paid} to=${balance} wait=${500} /></b> ${mince(balance)}</div>
  </div>`;
}

// Další VrbCoiny přiveze hokejista. Dotyk ho hned schová i umlčí.
function Nadilka({ from, to, onClose }) {
  useKlavesa(onClose);
  useEffect(() => {
    const talk = calm() ? 0 : 900; let stop = () => {};
    const say = setTimeout(() => { stop = rekni(HO); }, talk), end = setTimeout(onClose, 6000);
    return () => { clearTimeout(say); clearTimeout(end); stop(); };
  }, []);
  return html`<div class="vysledek nadilka" role="status" onPointerDown=${(e) => { e.currentTarget.style.opacity = 0; }} onPointerUp=${() => setTimeout(onClose, 60)} onPointerCancel=${onClose}>
    <div class="bublina"><strong>Ho ho ho!</strong>Tady jsou další VrbCoiny!</div>
    <div class="led"><div class="prijezd"><${Hokejista} /><div class="kupka">${[0, 1, 2, 3, 4, 5].map(i => html`<i key=${i}></i>`)}</div></div>
      <div class="snih">${[0, 1, 2, 3, 4, 5, 6].map(i => html`<i key=${i} style=${{ '--x': -30 - i * 16 + 'px', '--y': -20 - (i * 37) % 60 + 'px' }}></i>`)}</div></div>
    <div class="vysledek-stav">Máš <b><${Nabihani} from=${from} to=${to} wait=${1300} /></b> ${mince(to)}</div>
  </div>`;
}

function Tiket({ market, pick, from, me, min, delay, err, onBet, onClose }) {
  const card = useFokus(), cover = useRef(null);
  // Tiket vyroste z políčka, na které se ťuklo.
  useLayoutEffect(() => {
    const el = card.current; if (!from || !el.animate || calm()) return;
    const to = el.getBoundingClientRect(), ease = { duration: 340, easing: 'cubic-bezier(.2,.85,.25,1)' };
    el.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.w / to.width}, ${from.h / to.height})` }, { transform: 'none' }], ease);
    cover.current.animate([{ opacity: 1 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], ease);
  }, []);
  const [stake, setStake] = useState(String(Math.min(100, Math.max(min, me.balance)))), [busy, setBusy] = useState(false);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const n = /^\d+$/.test(stake) ? Number(stake) : 0, good = n >= min && n <= me.balance;
  const send = async (e) => { e.preventDefault(); setBusy(true); await onBet({ market: market.id, pick: pick.id, stake: n, odds: pick.odds }); setBusy(false); };
  const chip = (x, label) => html`<button key=${label} type="button" class=${n === x ? 'on' : ''} disabled=${x > me.balance || x < min} onClick=${() => setStake(String(x))}>${label}</button>`;
  return html`<div class="clona" onClick=${onClose}><form ref=${card} tabIndex="-1" class="tiket" role="dialog" aria-label="Tvoje sázka" style=${from ? { '--b': from.bg, '--i': from.ink } : {}} onClick=${(e) => e.stopPropagation()} onSubmit=${send}>
    <div class="tiket-co"><span>${market.title}<strong>${pick.label}</strong></span><b>${kurz(pick.odds)}</b></div>
    <div class="zetony">${chip(50, '50')}${chip(100, '100')}${chip(500, '500')}${chip(me.balance, 'Všechno')}</div>
    <div class="vklad"><input value=${stake} inputMode="numeric" aria-label="Kolik vsadit" onChange=${(e) => setStake(e.target.value.replace(/\D/g, '').slice(0, 9))} /><button type="button" class="vedle" onClick=${onClose}>Zrušit</button></div>
    ${err ? html`<div class="zprava" role="alert">${err}</div>` : null}
    <button class="hl" disabled=${!good || busy}>${good ? html`Vsadit ${num(n)}<small>Když to vyjde, dostaneš ${num(n * pick.odds)}</small>` : n > me.balance ? 'Tolik VrbCoinů nemáš' : `Vsaď aspoň ${min}`}</button>
    <span class="sede">Když se to stane do ${delay / 1000} sekund, vklad se vrátí.</span>
    <i ref=${cover} class="tiket-kryt"></i>
  </form></div>`;
}

const place = (el) => { const q = el.getBoundingClientRect(), s = getComputedStyle(el); return { x: q.x, y: q.y, w: q.width, h: q.height, bg: s.backgroundColor, ink: s.color }; };
// Přesný výsledek: host si ho naťuká sám, začíná od toho, co už padlo.
function Vysledkovka({ k, match, broke, onPick }) {
  const [more, setMore] = useState(null), at = [0, 1].map(i => Math.max(k.from[i], more ? more[i] : 0));
  const pick = pickOf(k, at.join('-')), max = k.odds.length - 1;
  const side = (i, t) => html`<div class="tip-tym" role="group" aria-label=${t.name} style=${{ '--b': t.color, '--i': ink(t.color) }}><span>${t.name}</span>
    <div><button aria-label=${t.name + ': o gól míň'} disabled=${at[i] <= k.from[i]} onClick=${() => setMore(at.map((n, j) => j === i ? n - 1 : n))}>−</button><b aria-live="polite">${at[i]}</b><button aria-label=${t.name + ': o gól víc'} disabled=${at[i] >= k.from[i] + max} onClick=${() => setMore(at.map((n, j) => j === i ? n + 1 : n))}>+</button></div></div>`;
  return html`<div class="tip"><div class="tip-tymy">${side(0, match.home)}${side(1, match.away)}</div>
    <button class="tip-vsadit" disabled=${broke || !pick} onClick=${(e) => onPick({ market: k.id, pick: pick.id, from: place(e.currentTarget) })}>Vsadit na ${at.join(' : ')}${pick ? html`<b>${kurz(pick.odds)}</b>` : null}</button></div>`;
}

const GROUPS = [['zapas', 'Zápas'], ['goly', 'Góly'], ['sranda', 'Pro zasmání']];
const COLORS = { y: 'ano', n: 'ne' };
const SHAPE = { 2: '', 3: ' tri', 4: ' vic', 5: ' vic sest', 6: ' vic sest' };
function Nabidka({ v, sel, onPick, onTab }) {
  const [group, setGroup] = useState('zapas');
  // Mimo zápas zbývají jen sázky vypsané režií, prázdné druhy se schovají.
  const has = (id) => v.markets.some(k => (k.group || 'zapas') === id), groups = v.markets.some(k => !k.id.startsWith('vlastni:')) ? GROUPS : GROUPS.filter(([id]) => has(id));
  const now = groups.some(([id]) => id === group) ? group : 'sranda', here = v.markets.filter(k => (k.group || 'zapas') === now);
  if (!v.markets.length) return !v.on ? html`<${Prazdno} icon="zamek" title="Sázky jsou teď vypnuté" text="Až je režie zapne, objeví se tady." />`
    : v.match ? html`<${Prazdno} icon="zamek" title="Na tenhle zápas už se nesází" text="Nové sázky se otevřou, až začne další zápas." action="Sledovat průběh" onAction=${() => onTab('prubeh')} />`
    : html`<${Prazdno} icon="hodiny" title="Zatím není na co sázet" text="Sázky se otevřou se začátkem zápasu." action="Kdo hraje příště" onAction=${() => onTab('turnaj')} />`;
  return html`<div class="druhy">${groups.map(([id, label]) => html`<button key=${id} class=${id === now ? 'on' : ''} aria-pressed=${id === now} onClick=${() => { setGroup(id); scrollTo(0, 0); }}>${label}</button>`)}</div>
    ${here.map(k => html`<section class="trh" key=${k.id}>
      <h2><${Ikona} id=${k.icon} />${k.title}</h2>
      ${k.odds ? html`<${Vysledkovka} k=${k} match=${v.match} broke=${v.me.balance < v.min} onPick=${onPick} />` : html`<div class=${'pruh' + (SHAPE[k.picks.length] ?? ' vic')}>${k.picks.map(p => html`<button key=${p.id} class=${(COLORS[p.id] || '') + (sel && sel.market === k.id && sel.pick === p.id ? ' on' : '')} style=${p.color ? { '--b': p.color, '--i': ink(p.color) } : {}} disabled=${v.me.balance < v.min} onClick=${(e) => onPick({ market: k.id, pick: p.id, from: place(e.currentTarget) })}>${p.label}<b>${kurz(p.odds)}</b></button>`)}</div>`}
    </section>`)}
    ${here.length ? null : html`<${Prazdno} icon="vlajka" title="Tady už je rozhodnuto" text="Zkus jiný druh sázek." />`}`;
}

const STATE = { open: ['čeká', 'sede'], void: ['vráceno', 'sede'] };
function Tikety({ me, onCancel, onTab }) {
  const [busy, setBusy] = useState(null);
  const cancel = async (b) => { setBusy(b.id); await onCancel(b); setBusy(null); };
  if (!me.bets.length) return html`<${Prazdno} icon="tiket" title="Zatím nemáš žádnou sázku" text="Až si vsadíš, uvidíš tady, jak to dopadlo." action="Jít sázet" onAction=${() => onTab('sazet')} />`;
  return me.bets.map(b => html`<div class="radek" key=${b.id}><span>${b.label}<small>vsazeno ${num(b.stake)}, kurz ${kurz(b.odds)}${b.why ? ', ' + b.why : b.state === 'open' ? `, můžeš dostat ${num(b.win)}` : ''}</small>${b.undo ? html`<button class="zrusit" disabled=${busy === b.id} onClick=${() => cancel(b)}>Zrušit sázku <i>ještě ${b.undo} s</i></button>` : null}</span><b class=${b.state === 'won' ? 'plus' : b.state === 'lost' ? 'minus' : 'sede'}>${b.state === 'won' ? '+' + num(b.win - b.stake) : b.state === 'lost' ? '−' + num(b.stake) : STATE[b.state][0]}</b></div>`);
}
function Poradi({ v }) {
  if (!v.table.length) return html`<${Prazdno} icon="naskok" title="Zatím nikdo nesází" text="Pořadí se ukáže, jakmile se přidá první sázkař." />`;
  return html`<p>Rozhoduje, kolik jsi vyhrál/a minus kolik prohrál/a. VrbCoiny přidané navíc se nepočítají.</p>
    ${v.table.map((r, i) => html`<div class=${'radek' + (v.me && r.name === v.me.name ? ' ja' : '')} key=${r.name}><span>${i + 1}. ${r.name}<small>vyhráno ${num(r.won)}, prohráno ${num(r.lost)}${r.loans ? `, navíc ${num(r.loans * 1000)}` : ''}</small></span><b class=${tone(r.net)}>${signed(r.net)}</b></div>`)}`;
}

// Trh, na který se ťuklo. Stejná sázka v dalším zápase už je jiná.
const trh = (v, sel) => sel && (sel.market.startsWith('vlastni:') || sel.match === v.match?.id) ? v.markets.find(k => k.id === sel.market) : undefined;

function App() {
  const [v, setV] = useState(null), [sel, setSel] = useState(null), [msg, setMsg] = useState(null), [off, setOff] = useState(null), [tab, setTab] = useState('sazet');
  const [result, setResult] = useState(null), [gift, setGift] = useState(null);
  const [tym, setTym] = useState(null), [kodErr, setKodErr] = useState(null), [zaTym, setZaTym] = useState(false);
  // Bez argumentu obnoví přihlášení z minula.
  const enter = async (code) => {
    if (code) setCode(code);
    if (!getCode()) return;
    try { setTym(await api('GET', 'tym')); setKodErr(null); if (code || !getToken()) { setTab('tym'); scrollTo(0, 0); } }
    catch (e) { if (code) { setCode(null); setKodErr(e.message); } else if (e.code !== 403) setTimeout(enter, 3000); }
  };
  useEffect(() => { enter(); }, []);
  const leave = () => { setCode(null); setTym(null); };
  const wait = useRef(null), seq = useRef(0);
  const take = (x) => { seq.current++; setV(x); setOff(null); };
  const load = async () => {
    const no = seq.current;
    try { const x = await api('GET', 'view'); if (no === seq.current) { setV(x); setOff(null); } } // odpověď starší než moje sázka se zahodí
    catch (e) { if (e.code === 401) load(); else setOff(e.message); }
  };
  useEffect(() => {
    let stop = false, to;
    const loop = async () => { if (!document.hidden) await load(); if (!stop) to = setTimeout(loop, 1000); };
    loop();
    return () => { stop = true; clearTimeout(to); };
  }, []);
  useEffect(() => { if (msg && msg.ok) { const t = setTimeout(() => setMsg(null), 4000); return () => clearTimeout(t); } }, [msg]);
  // Sázka, která ještě minule čekala a teď je rozhodnutá, spustí výsledek. Pamatuje si to i po načtení stránky.
  useEffect(() => {
    if (!v || !v.me) return;
    const was = wait.current || waitingIds(), fresh = v.me.bets.filter(b => was.has(b.id) && (b.state === 'won' || b.state === 'lost'));
    wait.current = new Set(v.me.bets.filter(b => b.state === 'open' || b.undecided).map(b => b.id)); saveWaiting(wait.current);
    if (fresh.length) setResult(r => ({ no: (r ? r.no : 0) + 1, balance: v.me.balance, bets: [...fresh, ...(r && r.on ? r.bets.filter(b => !fresh.some(x => x.id === b.id)) : [])], on: true }));
  }, [v]);
  // Zavřená sázka zavře i tiket, jinak by sám vyskočil, až se zase vypíše.
  useEffect(() => {
    if (!sel || !v || !v.me) return;
    const k = trh(v, sel);
    if (!k || !pickOf(k, sel.pick)) { setSel(null); setMsg({ text: 'Tahle sázka se mezitím zavřela.' }); }
  }, [v]);
  const act = async (path, body, good) => {
    try { const x = await api('POST', path, body); if (x.token) setToken(x.token); take(x); setMsg(good ? { ok: true, text: good } : null); return true; }
    catch (e) { setMsg({ text: e.message }); load(); return false; }
  };
  if (!v) return html`<div class="vstup"><h1>ChristmasCup</h1><p role="status">${off || 'Připojuji se…'}</p></div>`;
  const vstup = html`<${Vstup} err=${off || (msg && msg.text)} onJoin=${async (name) => { if (await act('join', { name })) setTab('sazet'); }} />`, kod = html`<${Kod} err=${kodErr} onCode=${enter} />`;
  // Většina lidí jen sází, přihlášení týmu se proto otevře až malým odkazem.
  if (!v.me && !tym) return html`<${Hlava} v=${v} />${zaTym ? kod : vstup}<button type="button" class="tiche" onClick=${() => { setZaTym(!zaTym); setKodErr(null); }}>${zaTym ? 'Zpět na sázení' : 'Hraju za tým'}</button>`;
  // Přihlášený tým bez sázkaře vidí všechno, jen místo sázek je přihláška.
  const me = v.me || { bets: [], balance: 0 }, market = trh(v, sel), pick = market && pickOf(market, sel.pick), waiting = me.bets.filter(b => b.state === 'open').length;
  const close = () => { setSel(null); setMsg(null); }, go = (id) => { setTab(id); scrollTo(0, 0); };
  return html`<div class="stranka">
    <${Hlava} v=${v} tym=${tym} />
    <div class="obsah">
      ${off ? html`<div class="zprava" role="alert">${off}</div>` : null}
      ${msg && !pick ? html`<div class=${'zprava' + (msg.ok ? ' ok' : '')} role="status">${msg.text}</div>` : null}
      ${me.broke ? html`<div class="pujcka"><p>Došly ti VrbCoiny. Dostaneš dalších 1 000, do pořadí se nepočítají.</p><button class="hl" onClick=${async () => { const from = me.balance; if (await act('loan', {}, 'Máš dalších 1 000 VrbCoinů.')) setGift({ from, to: from + 1000 }); }}>Chci další VrbCoiny</button></div>` : null}
      ${me.waits ? html`<div class="zprava" role="status">Všechno máš vsazené. Až se sázky rozhodnou, budeš zase ve hře.</div>` : null}
      ${tab === 'tym' ? tym ? html`<${Tym} key=${tym.id} api=${api} tym=${tym} onChange=${setTym} onLeave=${leave} />` : kod : !v.me && (tab === 'sazet' || tab === 'tikety') ? vstup : tab === 'sazet' ? html`<${Nabidka} v=${v} sel=${sel} onTab=${go} onPick=${(s) => { setMsg(null); setSel({ ...s, match: v.match?.id }); }} />` : tab === 'tikety' ? html`<${Tikety} me=${me} onTab=${go} onCancel=${(b) => act('cancel', { bet: b.id }, `Sázka je zrušená, máš zpátky ${num(b.stake)} ${mince(b.stake)}.`)} />` : tab === 'prubeh' ? html`<${Prubeh} api=${api} />` : tab === 'turnaj' ? html`<${Turnaj} api=${api} />` : html`<${Poradi} v=${v} />`}
    </div>
    <nav class="dole">${[['sazet', 'Sázet', 'terc'], ['tikety', 'Tikety', 'tiket'], ['prubeh', 'Průběh', 'hodiny'], ['turnaj', 'Turnaj', 'pohar'], ['poradi', 'Pořadí', 'naskok'], ['tym', 'Tým', 'stit']].map(([id, label, icon]) => html`<button key=${id} class=${tab === id ? 'on' : ''} aria-current=${tab === id ? 'page' : null} onClick=${() => go(id)}><${Ikona} id=${icon} />${label}${id === 'tikety' && waiting ? html`<em aria-label=${'čeká ' + waiting}>${waiting}</em>` : null}</button>`)}</nav>
    ${pick && me.balance >= v.min ? html`<${Tiket} key=${sel.market + sel.pick} market=${market} pick=${pick} from=${sel.from} me=${me} min=${v.min} delay=${v.delay} err=${off || (msg && !msg.ok && msg.text)} onClose=${close} onBet=${async (b) => { if (await act('bet', b, `Vsazeno ${num(b.stake)} ${mince(b.stake)}.`)) setSel(null); }} />` : null}
    ${gift ? html`<${Nadilka} from=${gift.from} to=${gift.to} onClose=${() => setGift(null)} />` : null}
    ${result && result.on ? html`<${Vysledek} key=${result.no} bets=${result.bets} balance=${result.balance} onClose=${() => setResult(r => ({ ...r, on: false }))} />` : null}
  </div>`;
}
// Chyba při kreslení nesmí nechat prázdnou obrazovku. Sázky jsou na serveru, obnovení nic neztratí.
class Pojistka extends React.Component {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true }; }
  render() {
    return this.state.bad ? html`<div class="vstup"><h1>ChristmasCup</h1><p>Něco se pokazilo. Tvoje VrbCoiny i sázky jsou v pořádku.</p><button class="hl" onClick=${() => location.reload()}>Načíst znovu</button></div>` : this.props.children;
  }
}
window.sazkyBezi = true;
ReactDOM.createRoot(document.getElementById('app')).render(html`<${Pojistka}><${App} /></>`);
