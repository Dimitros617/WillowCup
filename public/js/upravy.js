// Ruční opravy turnaje: tabulka, výsledky a rozehraný zápas. Rozepsané hodnoty
// drží dialog u sebe a uloží se najednou, aby se tabulka pod rukama nepřerovnávala.
import { html, React, useFokus } from './lib.js';
import { Logo } from './stage.js';
import { Ikona } from './ikony.js';

const { useState, useEffect } = React;
const COLS = [['z', 'Z', 'Zápasy'], ['v', 'V', 'Výhry'], ['r', 'R', 'Remízy'], ['p', 'P', 'Prohry'], ['gf', 'Dané', 'Dané góly'], ['ga', 'Dostané', 'Dostané góly'], ['b', 'Body', 'Body']];

// Dokud je dialog otevřený, zkratky režie neplatí, jinak by třeba A zapsalo gól.
function Okno({ label, onClose, children }) {
  useEffect(() => {
    const key = (e) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') onClose();
    };
    addEventListener('keydown', key, true); return () => removeEventListener('keydown', key, true);
  });
  return html`<div class="napoveda"><div class="oprava" ref=${useFokus()} tabIndex="-1" role="dialog" aria-label=${label}><h2>${label}</h2>${children}</div></div>`;
}
const Tl = ({ cls = '', children, ...rest }) => html`<button type="button" class=${'b ' + cls} ...${rest}>${children}</button>`;

export function OpravaTabulky({ v, onClose }) {
  const t = v.tableFix;
  const [start] = useState(() => v.standRows), [rows, setRows] = useState(start), [byHand, setByHand] = useState(t.order);
  const set = (id, k, x) => setRows(rows.map(r => r.id === id ? { ...r, [k]: x } : r));
  const move = (i, d) => { const next = [...rows]; next.splice(i + d, 0, ...next.splice(i, 1)); setRows(next); setByHand(true); };
  const save = async () => {
    const changed = rows.map(r => {
      const was = start.find(s => s.id === r.id), diff = {};
      // Prázdné pole nic nemění.
      for (const [k] of COLS) if (String(r[k]).trim() !== '' && Number(r[k]) !== was[k]) diff[k] = Number(r[k]) - was[k];
      return { id: r.id, diff };
    }).filter(r => Object.keys(r.diff).length);
    if (await t.onSave(changed, byHand ? rows.map(r => r.id) : null)) onClose();
  };
  return html`<${Okno} label="Upravit tabulku" onClose=${onClose}>
    <div class="volby dve" role="group" aria-label="Pořadí">
      <${Tl} cls=${byHand ? '' : 'on'} aria-pressed=${!byHand} onClick=${() => setByHand(false)}>Řadit podle bodů</>
      <${Tl} cls=${byHand ? 'on' : ''} aria-pressed=${byHand} onClick=${() => setByHand(true)}>Pořadí určím ručně</>
    </div>
    <div class="oprava-tab"><table><thead><tr><th></th><th>Tým</th>${COLS.map(([k, s]) => html`<th key=${k}>${s}</th>`)}</tr></thead>
      <tbody>${rows.map((r, i) => html`<tr key=${r.id}>
        <td class="posun"><${Tl} disabled=${!i || rows[i - 1].group !== r.group} onClick=${() => move(i, -1)} aria-label=${r.name + ' výš'}><${Ikona} id="nahoru" /></><${Tl} disabled=${i === rows.length - 1 || rows[i + 1].group !== r.group} onClick=${() => move(i, 1)} aria-label=${r.name + ' níž'}><${Ikona} id="dolu" /></></td>
        <th scope="row"><span><b>${r.group ? r.group + (rows.slice(0, i).filter(x => x.group === r.group).length + 1) : i + 1 + '.'}</b><${Logo} id=${r.logo} color=${r.color} size=${28} />${r.name}</span></th>
        ${COLS.map(([k, , l]) => html`<td key=${k}><input type="number" inputmode="numeric" value=${r[k]} class=${Number(r[k]) !== start.find(s => s.id === r.id)[k] ? 'zmena' : ''} onFocus=${(e) => e.target.select()} onChange=${(e) => set(r.id, k, e.target.value)} aria-label=${l + ', ' + r.name} /></td>`)}
      </tr>`)}</tbody></table></div>
    <p>${byHand ? 'Pořadí zůstane, jak ho tu složíš, ani další zápasy ho nezmění.' : 'Po uložení se týmy seřadí podle bodů, pak podle skóre.'} Další odehrané zápasy se k upraveným číslům přičtou.</p>
    <div class="oprava-pata">
      ${t.on ? html`<${Tl} cls="nebezpeci" onClick=${() => { t.onReset(); if (t.resetLabel.startsWith('Opravdu')) onClose(); }}>${t.resetLabel}</>` : null}
      <${Tl} onClick=${onClose}>Zavřít bez uložení</><${Tl} cls="gold" onClick=${save}>Uložit tabulku</>
    </div>
  </>`;
}

function Pocet({ name, value, onChange }) {
  const n = Number(value) || 0;
  return html`<div class="pocet"><span>${name}</span><div><${Tl} disabled=${n <= 0} onClick=${() => onChange(n - 1)} aria-label=${name + ': ubrat gól'}>−</>
    <input type="number" inputmode="numeric" min="0" max="99" value=${value} onFocus=${(e) => e.target.select()} onChange=${(e) => onChange(e.target.value)} aria-label=${name + ': góly'} />
    <${Tl} disabled=${n >= 99} onClick=${() => onChange(n + 1)} aria-label=${name + ': přidat gól'}>+</></div></div>`;
}
const mmss = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
function seconds(text) {
  const m = /^\s*(\d{1,2})(?::([0-5]?\d))?\s*$/.exec(text);
  return m ? Number(m[1]) * 60 + Number(m[2] || 0) : null;
}

// game: zápas k opravě, nebo předvyplněný nový. live znamená rozehraný.
export function OpravaZapasu({ v, label, game, names = {}, live, onSave, onClose }) {
  const [start] = useState(() => ({ ...game, clock: live ? mmss(game.clock) : '' })), [g, setG] = useState(start), [err, setErr] = useState(null);
  const set = (k, x) => { setG({ ...g, [k]: x }); setErr(null); };
  const team = (id, side) => v.teamOpts.find(t => t.id === id)?.name || names[side] || 'Vyber tým';
  // Smazaný tým v seznamu není, zápas ale zůstává jeho.
  const opts = (id, side) => html`${v.teamOpts.some(t => t.id === id) ? null : html`<option value=${id || ''}>${team(id, side)}</option>`}${v.teamOpts.map(t => html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}`;
  const save = async () => {
    if (!g.homeId || !g.awayId || g.homeId === g.awayId) return setErr('Vyber dva různé týmy.');
    const score = { sh: Number(g.sh) || 0, sa: Number(g.sa) || 0 };
    if (!live && score.sh === score.sa && g.tag !== 'Skupina') return setErr('V play-off musí někdo vyhrát. Uprav skóre, nebo změň fázi na Skupinu.');
    let out = { homeId: g.homeId, awayId: g.awayId, tag: g.tag, ...score, so: g.so && score.sh !== score.sa };
    if (live) {
      const clock = seconds(g.clock);
      if (clock === null) return setErr('Čas napiš jako minuty a sekundy, třeba 04:30.');
      out = Object.fromEntries(['homeId', 'awayId', 'tag', 'sh', 'sa'].filter(k => out[k] !== start[k]).map(k => [k, out[k]]));
      if (g.clock !== start.clock) out.clock = clock;
      if (!Object.keys(out).length) return onClose();
    }
    if (await onSave(out)) onClose(); else setErr('Uložit se to nepovedlo. Zavři okno a zkus to znovu.');
  };
  const h = team(g.homeId, 'home'), a = team(g.awayId, 'away');
  return html`<${Okno} label=${label} onClose=${onClose}>
    <div class="dva">
      <label>Domácí<select value=${g.homeId || ''} onChange=${(e) => set('homeId', e.target.value)}>${opts(g.homeId, 'home')}</select></label>
      <label>Hosté<select value=${g.awayId || ''} onChange=${(e) => set('awayId', e.target.value)}>${opts(g.awayId, 'away')}</select></label>
      <${Pocet} name=${h} value=${g.sh} onChange=${(x) => set('sh', x)} /><${Pocet} name=${a} value=${g.sa} onChange=${(x) => set('sa', x)} />
      <label>Fáze turnaje<select value=${g.tag} onChange=${(e) => set('tag', e.target.value)}>${v.tagOpts.map(o => html`<option key=${o} value=${o}>${o}</option>`)}</select></label>
      ${live ? html`<label>Zbývající čas<input value=${g.clock} inputmode="numeric" onFocus=${(e) => e.target.select()} onChange=${(e) => set('clock', e.target.value)} /></label>`
        : html`<label>Rozhodlo se<select value=${g.so ? 'so' : 'hra'} onChange=${(e) => set('so', e.target.value === 'so')}><option value="hra">Ve hře</option><option value="so">Po nájezdech</option></select></label>`}
    </div>
    ${err ? html`<div class="chyba" role="alert">${err}</div>` : null}
    <p>${live ? 'Změna skóre tady nespustí gól na TV ani písničku. Sázky na další gól se řídí jen góly zapsanými tlačítkem GÓL.' : game.id ? 'Po uložení se samy přepočítají tabulka, pavouk i sázky na vítěze a výsledek.' : 'Výsledek se započítá do tabulky nebo pavouka. Záběry ani průběh nemá a kurzy neovlivní.'}</p>
    <div class="oprava-pata"><${Tl} onClick=${onClose}>Zavřít bez uložení</><${Tl} cls="gold" onClick=${save}>Uložit zápas</></div>
  </>`;
}

// Pavouk: dokud se zápas nehrál, jde vybrat, kdo v něm nastoupí.
export function PavoukRezie({ v, onFix, onAdd }) {
  const pick = (g, value, auto, onChange, side) => html`<select value=${value} onChange=${onChange} aria-label=${g.tag + ', ' + side}>
    <option value="">${auto ? auto + ' (automaticky)' : 'Čeká se na tým'}</option>${v.teamOpts.map(t => html`<option key=${t.id} value=${t.id}>${t.name}</option>`)}</select>`;
  return html`<div class="karta pavouk-rezie">
    <h2>Play-off</h2>
    <div class="rada"><${Tl} disabled=${!v.canSeed} onClick=${v.onSeed}>${v.canSeed ? 'Nasadit semifinále podle tabulky' : 'Na semifinále je potřeba aspoň čtyři týmy'}</>
      ${v.seeded ? html`<${Tl} onClick=${v.onUnseed}>${v.unseedLabel}</>` : null}</div>
    ${v.games.map(g => html`<section key=${g.tag}><h3>${g.tag}${g.state === 'live' ? ', hraje se' : ''}</h3>
      ${g.state === 'wait' ? html`<div class="dva">${pick(g, g.slotH, g.autoH, g.onHome, 'domácí')}${pick(g, g.slotA, g.autoA, g.onAway, 'hosté')}</div>
        <div class="rada"><${Tl} disabled=${!g.ready || v.hasMatch} onClick=${async () => { await g.onPrepare(); v.tabs.find(t => t.k === 'zapas').act(); }}>${g.homeId && g.homeId === g.awayId ? 'Vyber dva různé týmy' : 'Připravit zápas'}</>
          <${Tl} onClick=${() => onAdd({ homeId: g.homeId, awayId: g.awayId, tag: g.tag, sh: 0, sa: 0, so: false })}>Zapsat výsledek</></div>`
      : html`<div class="pav-vysledek"><span class=${g.win === 'h' ? 'vitez' : ''}>${g.home}</span><b>${g.sh} : ${g.sa}</b><span class=${g.win === 'a' ? 'vitez' : ''}>${g.away}</span>
        ${g.matchId ? html`<${Tl} onClick=${() => onFix(g.matchId)}>Opravit</>` : null}</div>`}
    </section>`)}
    <${Tl} cls=${v.finalDone ? 'gold' : ''} disabled=${v.histEmpty} onClick=${v.onCeremony}>Spustit vyhlášení vítězů na TV</>
  </div>`;
}
