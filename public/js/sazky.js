// Mobil hosta: skóre, kurzy, sázky a pořadí. Všechno počítá server.
import { html, React, ReactDOM } from './lib.js';

const { useState, useEffect, useRef } = React;
const KEY = 'vrbcoin';
const memory = { token: null };
const getToken = () => { try { return localStorage.getItem(KEY); } catch (e) { return memory.token; } };
const setToken = (t) => { memory.token = t; try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch (e) {} };

const num = (n) => Math.round(n).toLocaleString('cs-CZ');
const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
const kurz = (o) => o.toFixed(2).replace('.', ',');
const tone = (n) => n > 0 ? 'plus' : n < 0 ? 'minus' : 'sede';
const time = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');

async function api(method, path, body) {
  const token = getToken();
  let r;
  try { r = await fetch('api/' + path, { method, body: body && JSON.stringify(body), headers: token ? { Authorization: 'Bearer ' + token } : {}, signal: AbortSignal.timeout(6000) }); }
  catch (e) { throw Object.assign(new Error('Spojení s turnajem vypadlo. Jsi na domácí Wi-Fi?'), { offline: true }); }
  const out = await r.json().catch(() => ({}));
  if (r.status === 401) setToken(null);
  if (!r.ok) throw Object.assign(new Error(out.error || 'Něco se pokazilo.'), { code: r.status });
  return out;
}

function Hlava({ v }) {
  const m = v.match, me = v.me;
  const state = m && (m.so ? 'nájezdy' : m.over ? 'konec' : m.pause ? 'přestávka' : `${m.period}. třetina · ${time(m.clock)}`);
  const team = (t) => html`${t.logo ? html`<span class="logo-tymu"><img src=${'files/' + t.logo} alt="" /></span>` : html`<i style=${{ background: t.color }}></i>`}<span>${t.name}</span>`;
  return html`<div class="hlava">
    ${m ? html`<div class="skore"><div>${team(m.home)}</div><div style=${{ display: 'block', textAlign: 'center' }}><b>${m.sh} : ${m.sa}</b><p>${state}</p></div><div>${team(m.away)}</div></div>` : html`<div class="skore" style=${{ display: 'block' }}>Teď se nehraje</div>`}
    ${me ? html`<div class="ucet"><span>${me.name}</span><span><b>${num(me.balance)}</b> VrbCoinů</span></div>` : null}
  </div>`;
}

function Vstup({ onJoin, err }) {
  const [name, setName] = useState(''), [busy, setBusy] = useState(false);
  const send = async (e) => { e.preventDefault(); setBusy(true); await onJoin(name); setBusy(false); };
  return html`<form onSubmit=${send}>
    <h1>Vsaď si na ChristmasCup</h1>
    <p>Do začátku dostaneš 1 000 VrbCoinů. Je to jen hra, za opravdové peníze se koupit ani vyměnit nedají.</p>
    <input value=${name} onChange=${(e) => setName(e.target.value)} placeholder="Tvoje přezdívka" aria-label="Přezdívka" maxLength="16" autoComplete="off" enterKeyHint="go" />
    ${err ? html`<div class="zprava" role="alert">${err}</div>` : null}
    <p><button class="hl" disabled=${busy || name.trim().length < 2}>Hrát</button></p>
  </form>`;
}

function Listek({ market, pick, me, min, onBet, onClose }) {
  const [stake, setStake] = useState(String(Math.min(100, Math.max(min, me.balance)))), [busy, setBusy] = useState(false), box = useRef(null);
  useEffect(() => { box.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, []);
  const n = /^\d+$/.test(stake) ? Number(stake) : 0, good = n >= min && n <= me.balance;
  const send = async (e) => { e.preventDefault(); setBusy(true); await onBet({ market: market.id, pick: pick.id, stake: n, odds: pick.odds }); setBusy(false); };
  return html`<form class="listek" ref=${box} onSubmit=${send}>
    <div><b>${pick.label}</b> · kurz ${kurz(pick.odds)}</div>
    <div class="zetony">${[50, 100, 250].map(x => html`<button key=${x} type="button" disabled=${x > me.balance} onClick=${() => setStake(String(x))}>${x}</button>`)}<button type="button" disabled=${me.balance < min} onClick=${() => setStake(String(me.balance))}>Všechno</button></div>
    <div class="vklad"><input value=${stake} inputMode="numeric" aria-label="Vklad" onChange=${(e) => setStake(e.target.value.replace(/\D/g, '').slice(0, 9))} /><button type="button" class="vedle" onClick=${onClose}>Zrušit</button></div>
    <button class="hl" disabled=${!good || busy}>${good ? `Vsadit ${num(n)}, výhra ${num(n * pick.odds)}` : n > me.balance ? 'Tolik VrbCoinů nemáš' : `Nejméně ${min}`}</button>
  </form>`;
}

const STATE = { open: ['čeká', 'sede'], won: ['výhra', 'plus'], lost: ['prohra', 'minus'], void: ['vráceno', 'sede'] };
function App() {
  const [v, setV] = useState(null), [sel, setSel] = useState(null), [msg, setMsg] = useState(null), [off, setOff] = useState(null);
  const seq = useRef(0);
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
  const act = async (path, body, good) => {
    try { const x = await api('POST', path, body); if (x.token) setToken(x.token); take(x); setMsg(good ? { ok: true, text: good } : null); return true; }
    catch (e) { setMsg({ text: e.message }); load(); return false; }
  };
  if (!v) return html`<h1>ChristmasCup</h1><p role="status">${off || 'Připojuji se…'}</p>`;
  if (!v.me) return html`<${Hlava} v=${v} /><${Vstup} err=${off || (msg && msg.text)} onJoin=${(name) => act('join', { name })} />`;
  const me = v.me, chosen = sel && v.markets.find(k => k.id === sel.market)?.picks.find(p => p.id === sel.pick);
  return html`<div>
    <${Hlava} v=${v} />
    ${off ? html`<div class="zprava" role="alert">${off}</div>` : null}
    ${msg ? html`<div class=${'zprava' + (msg.ok ? ' ok' : '')} role="status">${msg.text}</div>` : null}
    ${me.broke ? html`<div class="pujcka"><p>Došly ti VrbCoiny. Půjč si dalších 1 000, na konci turnaje se odečtou.</p><button class="hl" onClick=${() => act('loan', {}, 'Máš půjčeno 1 000 VrbCoinů.')}>Půjčit si 1 000</button></div>` : null}
    ${v.markets.map(k => html`<section class="trh" key=${k.id}>
      <h2>${k.title}</h2>
      <div class="kurzy">${k.picks.map(p => html`<button key=${p.id} class=${chosen && sel.market === k.id && sel.pick === p.id ? 'on' : ''} style=${p.color ? { '--b': p.color } : {}} disabled=${me.broke} onClick=${() => { setMsg(null); setSel({ market: k.id, pick: p.id }); }}><b>${kurz(p.odds)}</b>${p.label}</button>`)}</div>
      ${chosen && !me.broke && sel.market === k.id ? html`<${Listek} key=${sel.pick} market=${k} pick=${chosen} me=${me} min=${v.min} onClose=${() => setSel(null)} onBet=${async (b) => { if (await act('bet', b, `Vsazeno ${num(b.stake)} VrbCoinů.`)) setSel(null); }} />` : null}
    </section>`)}
    ${v.markets.length ? html`<p class="sede">Když do ${v.delay / 1000} sekund po sázce padne gól nebo vyletí puk, vklad se vrátí.</p>` : html`<p>${!v.on ? 'Sázky jsou teď vypnuté.' : v.match ? 'Na tenhle zápas už se nesází.' : 'Sázky se otevřou se začátkem zápasu.'}</p>`}
    ${me.bets.length ? html`<h2>Moje sázky</h2>${me.bets.map(b => html`<div class="radek" key=${b.id}><span>${b.label}<small>${num(b.stake)} × ${kurz(b.odds)}${b.why ? ' · ' + b.why : ''}</small></span><b class=${STATE[b.state][1]}>${b.state === 'won' ? '+' + num(b.win - b.stake) : b.state === 'lost' ? '−' + num(b.stake) : STATE[b.state][0]}</b></div>`)}` : null}
    <h2>Zúčtování</h2>
    ${v.table.map((r, i) => html`<div class=${'radek' + (r.name === me.name ? ' ja' : '')} key=${r.name}><span>${i + 1}. ${r.name}<small>vyhrál/a ${num(r.won)} · prohrál/a ${num(r.lost)}${r.loans ? ` · půjčky ${r.loans} ×` : ''}</small></span><b class=${tone(r.net)}>${signed(r.net)}</b></div>`)}
  </div>`;
}
ReactDOM.createRoot(document.getElementById('app')).render(html`<${App} />`);
