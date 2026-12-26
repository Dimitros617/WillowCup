// Stránka týmu na mobilu: fotka, barva, logo, gólová píseň a popis pro komentátora.
import { html, React } from './lib.js';
import { Prazdno } from './ikony.js';
import { CATALOG, PALETTE, MAX, findTeams, plain } from './teams.js';

const { useState, useEffect, useRef } = React;

// Zmenší obrázek už v mobilu. Přenese se rychle a zmizí z něj i údaje o místě a telefonu.
async function shrink(file, max, type) {
  const img = new Image(), url = URL.createObjectURL(file);
  try {
    img.src = url; await img.decode();
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'), g = c.getContext('2d');
    c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
    g.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise(ok => c.toBlob(ok, type, 0.85));
    if (!out) throw new Error();
    return out;
  } catch (e) { throw new Error('Tenhle obrázek mobil neumí otevřít, zkus jiný.'); } finally { URL.revokeObjectURL(url); }
}

function Loga({ busy, onPick }) {
  const [group, setGroup] = useState('nhl'), [text, setText] = useState(''), found = findTeams(group, text);
  return html`<div>
    <div class="druhy">${CATALOG.map(g => html`<button key=${g.id} type="button" class=${g.id === group ? 'on' : ''} aria-pressed=${g.id === group} onClick=${() => setGroup(g.id)}>${g.id === 'elh' ? 'Extraliga' : g.id === 'staty' ? 'Národní' : g.label}</button>`)}</div>
    <input class="hledat" value=${text} onChange=${(e) => setText(e.target.value)} placeholder="Hledat klub" aria-label="Hledat klub" />
    <div class="loga">${found.map(c => html`<button key=${c.abbr} type="button" disabled=${busy} onClick=${() => onPick(c)}><img src=${c.logo} alt="" loading="lazy" referrerPolicy="no-referrer" />${c.name}</button>`)}</div>
    ${found.length ? null : html`<${Prazdno} maly icon="lupa" title="Takový klub tu není" text="Zkus jinou skupinu." />`}
  </div>`;
}

function Pisne({ api, now, busy, onPick, onUrl }) {
  const [groups, setGroups] = useState(null), [text, setText] = useState(''), [url, setUrl] = useState('');
  useEffect(() => { let on = true; api('GET', 'pisne').then(g => on && setGroups(g), () => on && setGroups([])); return () => { on = false; }; }, []);
  const list = (groups || []).map(g => ({ ...g, songs: g.songs.filter(s => plain(s.name).includes(plain(text))) })).filter(g => g.songs.length);
  return html`<div>
    <form class="odkaz" onSubmit=${(e) => { e.preventDefault(); onUrl(url.trim()); }}><input value=${url} onChange=${(e) => setUrl(e.target.value)} placeholder="Odkaz z YouTube, klidně s časem" aria-label="Odkaz z YouTube" /><button class="vedle" disabled=${busy || !url.trim()}>Použít</button></form>
    <input class="hledat" value=${text} onChange=${(e) => setText(e.target.value)} placeholder="Hledat písničku" aria-label="Hledat písničku" />
    ${!groups ? html`<${Prazdno} maly ceka icon="nota" title="Načítám písničky…" />` : list.length ? list.map(g => html`<section key=${g.id}><h3>${g.label}</h3>${g.songs.map(s => html`<button key=${s.key} type="button" class=${'pisen' + (s.key === now ? ' on' : '')} aria-pressed=${s.key === now} disabled=${busy} onClick=${() => onPick(s.key)}>${s.name}</button>`)}</section>`) : html`<${Prazdno} maly icon="nota" title="Tuhle píseň tu nemáme" text="Vlož na ni odkaz z YouTube." />`}
  </div>`;
}

export function Tym({ api, tym, onChange, onLeave }) {
  const [busy, setBusy] = useState(null), [msg, setMsg] = useState(null), [open, setOpen] = useState(null);
  const [text, setText] = useState({ name: tym.name, players: tym.players, info: tym.info });
  const alive = useRef(true), saved = useRef(tym);
  useEffect(() => { if (msg && msg.ok) { const t = setTimeout(() => setMsg(null), 3500); return () => clearTimeout(t); } }, [msg]);
  // Tým může upravit i režie nebo druhý mobil. Rozepsaný text se nepřepíše.
  const take = (t, all) => {
    const was = saved.current; saved.current = t; onChange(t);
    setText(x => Object.fromEntries(Object.keys(x).map(k => [k, all || x[k] === was[k] ? t[k] : x[k]])));
  };
  useEffect(() => {
    alive.current = true;
    const iv = setInterval(async () => {
      if (document.hidden || working.current) return;
      try { const t = await api('GET', 'tym'); if (alive.current && !working.current) take(t); } catch (e) { if (e.code === 403 && alive.current) onLeave(); }
    }, 3000);
    return () => { alive.current = false; clearInterval(iv); };
  }, []);
  const working = useRef(false);
  const run = async (what, good, act) => {
    if (working.current) return;
    working.current = true; setBusy(what); setMsg(null);
    try { const t = await act(); if (!alive.current) return; take(t, what === 'text'); setMsg({ ok: true, text: good }); setOpen(null); }
    catch (e) { if (e.code === 403) onLeave(); else if (alive.current) setMsg({ text: e.message }); }
    finally { working.current = false; if (alive.current) setBusy(null); }
  };
  const save = (what, good, patch) => run(what, good, () => api('POST', 'tym', patch));
  const image = (what) => (e) => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    run(what, what === 'foto' ? 'Fotka je uložená, uvidíte ji na televizi.' : 'Logo je uložené.', async () => api('POST', 'tym/obrazek?co=' + what, await shrink(f, what === 'foto' ? 1600 : 500, what === 'foto' ? 'image/jpeg' : 'image/png')));
  };
  const dirty = Object.keys(text).some(k => text[k].trim() !== tym[k]);
  const field = (k) => ({ value: text[k], maxLength: MAX[k], onChange: (e) => setText({ ...text, [k]: e.target.value }) });
  const more = (id, label) => html`<button type="button" class="vedle" aria-expanded=${open === id} onClick=${() => setOpen(open === id ? null : id)}>${open === id ? 'Zavřít' : label}</button>`;
  return html`<div class="muj-tym" style=${{ '--b': tym.color }}>
    <label class=${'foto' + (tym.photo ? '' : ' prazdna')}>
      ${tym.photo ? html`<img src=${'files/' + tym.photo} alt=${'Fotka týmu ' + tym.name} />` : null}
      <span>${busy === 'foto' ? 'Nahrávám fotku…' : tym.photo ? 'Změnit fotku' : 'Vyfoťte se spolu'}</span>
      <input type="file" accept="image/*" disabled=${!!busy} onChange=${image('foto')} />
    </label>
    ${msg ? html`<div class=${'zprava hlaska-tymu' + (msg.ok ? ' ok' : '')} role=${msg.ok ? 'status' : 'alert'}>${msg.text}</div>` : null}
    ${tym.photo ? null : html`<p>Fotka se ukáže na televizi před zápasem, po vašem gólu a na stupních vítězů.</p>`}

    <h2>Barva</h2>
    <div class="barvy-tymu">${PALETTE.map(c => html`<button key=${c} type="button" class=${c.toLowerCase() === tym.color.toLowerCase() ? 'on' : ''} aria-label=${'Barva ' + c} aria-pressed=${c.toLowerCase() === tym.color.toLowerCase()} disabled=${!!busy} style=${{ background: c }} onClick=${() => save('barva', 'Barva je změněná.', { color: c })}></button>`)}</div>

    <h2>Logo</h2>
    <div class="ted">${tym.logo ? html`<img src=${'files/' + tym.logo} alt="Logo týmu" />` : html`<span>Zatím bez loga</span>`}${more('logo', 'Vybrat logo')}</div>
    ${open === 'logo' ? html`<div class="vyber">
      <label class="vedle vlastni-logo">${busy === 'logo' ? 'Ukládám…' : 'Nahrát vlastní obrázek'}<input type="file" accept="image/*" disabled=${!!busy} onChange=${image('logo')} /></label>
      ${tym.logo ? html`<button type="button" class="vedle" disabled=${!!busy} onClick=${() => save('logo', 'Logo je pryč.', { logo: null })}>Bez loga</button>` : null}
      <${Loga} busy=${!!busy} onPick=${(c) => save('logo', 'Logo je uložené.', { logo: c.logo, color: c.color })} /></div>` : null}

    <h2>Gólová píseň</h2>
    <div class="ted"><span>${tym.song ? tym.song.name : 'Zatím bez písně'}</span>${more('pisen', 'Vybrat píseň')}</div>
    ${open === 'pisen' ? html`<div class="vyber"><${Pisne} api=${api} now=${tym.song && tym.song.key} busy=${!!busy} onPick=${(song) => save('pisen', 'Píseň zazní po vašem gólu.', { song })} onUrl=${(songUrl) => save('pisen', 'Píseň zazní po vašem gólu.', { songUrl })} /></div>` : null}

    <form class="o-tymu" onSubmit=${(e) => { e.preventDefault(); save('text', 'Uloženo, komentátor už to ví.', Object.fromEntries(Object.keys(text).filter(k => text[k].trim() !== tym[k]).map(k => [k, text[k]]))); }}>
      <h2>Pro komentátora</h2>
      <label>Jméno týmu<input ...${field('name')} /></label>
      <label>Kdo hraje<input ...${field('players')} placeholder="Děda, Petr a Jana" /></label>
      <label>Něco o vás<textarea rows="4" ...${field('info')} placeholder="Přezdívky, rivalové, slavné prohry. Trénujeme tajně v garáži."></textarea></label>
      <p>Komentátor to může říct nahlas. Text dostane i umělá inteligence, která mu píše hlášky.</p>
      <button class="hl" disabled=${!!busy || !dirty || text.name.trim().length < 2}>${busy === 'text' ? 'Ukládám…' : dirty ? 'Uložit' : 'Uloženo'}</button>
    </form>
    ${tym.photo ? html`<button type="button" class="tiche" disabled=${!!busy} onClick=${() => save('foto', 'Fotka je smazaná.', { photo: null })}>Smazat fotku</button>` : null}
    <button type="button" class="tiche" onClick=${onLeave}>Odhlásit tým z tohohle mobilu</button>
  </div>`;
}
