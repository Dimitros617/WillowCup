// Mobil hosta: průběh zápasu, tabulka, pavouk a výsledky.
import { html, React } from './lib.js';
import { Ikona, Prazdno } from './ikony.js';

const { useState, useEffect } = React;
const ICONS = { goal: 'branka', save: 'stit', post: 'zvonek', scrum: 'hokejky', injury: 'kriz', timeout: 'presypky', moment: 'hvezda', out: 'vystrel', soStart: 'najezd', soGoal: 'najezd', soMiss: 'najezd', soWin: 'pohar', period: 'hodiny', end: 'vlajka', excuse: 'vymluva', argue: 'hadka', crawl: 'lupa', spill: 'kapka', swear: 'vykricnik', dance: 'nota' };
const NAMES = { goal: 'Gól', soGoal: 'Nájezd proměněn', soMiss: 'Nájezd neproměněn', soWin: 'Vítězný nájezd' };
const SCORED = new Set(['goal', 'soWin']);
const inSo = (e) => e.type.startsWith('so');
const day = (t) => new Date(t).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });

// Data turnaje se tahají, jen když je na ně host přepnutý.
function useCup(api, match) {
  const [cup, setCup] = useState(null);
  useEffect(() => {
    let stop = false, to;
    const loop = async () => {
      if (!document.hidden) try { const x = await api('GET', 'cup' + (match ? '?match=' + encodeURIComponent(match) : '')); if (!stop) setCup({ ...x, asked: match }); } catch (e) {} // výpadek hlásí hlavní smyčka
      if (!stop) to = setTimeout(loop, 2000);
    };
    loop();
    return () => { stop = true; clearTimeout(to); };
  }, [match]);
  return cup;
}

const Znak = ({ t }) => html`<i class="znak" style=${{ background: t.color }}></i>`;
const Vysledek = ({ m }) => html`<div class="konecny"><span><${Znak} t=${m.home} />${m.home.name}</span><b>${m.sh} : ${m.sa}</b><span><${Znak} t=${m.away} />${m.away.name}</span></div>`;

function Osa({ m }) {
  if (!m.events.length) return m.live ? html`<${Prazdno} icon="hokejky" title="Zatím se nic nestalo" text="Góly a další události se tu objeví hned, jak je režie zapíše." />`
    : html`<${Prazdno} icon="hodiny" title="Průběh není zapsaný" text="U tohohle zápasu známe jen výsledek." />`;
  // Při hře je nahoře to nejnovější, odehraný zápas se čte od začátku.
  const parts = [], thirds = m.events.some(e => e.period > 1); // starší zápasy se hrály na třetiny
  for (const e of m.events) {
    const name = inSo(e) ? 'Nájezdy' : thirds ? e.period + '. třetina' : 'Zápas', last = parts.at(-1);
    if (last && last.name === name) last.events.push(e); else parts.push({ name, events: [e] });
  }
  if (m.live) { parts.reverse(); parts.forEach(p => p.events.reverse()); }
  return parts.map((p, i) => html`<section class="osa" key=${p.name + (m.live ? parts.length - i : i)}>
    <h2>${p.name}</h2>
    <ol>${p.events.map(e => {
      const t = e.side === 'h' ? m.home : e.side === 'a' ? m.away : null;
      return html`<li key=${e.id} class=${(e.side || 'stred') + (SCORED.has(e.type) ? ' gol-osa' : '')} style=${t ? { '--b': t.color } : null}>
        <span class="osa-text"><strong>${t ? NAMES[e.type] || e.label.split(':')[0] : e.label}</strong>${t ? html`<small>${t.name}</small>` : null}</span>
        <span class="osa-bod"><${Ikona} id=${ICONS[e.type]} /></span>
        <span class="osa-cas">${SCORED.has(e.type) ? html`<b>${e.sh} : ${e.sa}</b>` : null}${inSo(e) || e.type === 'period' || e.type === 'end' ? null : e.clock}</span>
      </li>`;
    })}</ol>
  </section>`);
}

export function Prubeh({ api }) {
  const cup = useCup(api, null), m = cup && cup.detail;
  if (!cup) return html`<${Prazdno} ceka icon="hodiny" title="Načítám průběh…" />`;
  if (!m) return html`<${Prazdno} icon="hodiny" title="Ještě se nehrálo" text="Průběh se tu ukáže, jakmile začne první zápas." />`;
  return html`<div>${m.live ? null : html`<h2 class="nadpis">Poslední zápas</h2><${Vysledek} m=${m} />`}<${Osa} m=${m} /></div>`;
}

function Tabulka({ rows }) {
  return html`<table class="tabulka"><thead><tr><th scope="col">Tým</th>${[['Z', 'Zápasy'], ['V', 'Výhry'], ['R', 'Remízy'], ['P', 'Prohry'], ['Skóre', 'Skóre'], ['Body', 'Body']].map(([s, l]) => html`<th scope="col" key=${s} aria-label=${l}>${s}</th>`)}</tr></thead>
    <tbody>${rows.map((r, i) => html`<tr key=${i}><th scope="row"><span>${i + 1}.</span><${Znak} t=${r} />${r.name}</th><td>${r.z}</td><td>${r.v}</td><td>${r.r}</td><td>${r.p}</td><td>${r.gf}:${r.ga}</td><td><b>${r.b}</b></td></tr>`)}</tbody></table>`;
}

function Pavouk({ games, onOpen }) {
  const box = (g) => {
    const row = (t, score, side) => html`<span class=${'pav-tym' + (g.win === side ? ' vitez' : g.win ? ' porazeny' : '')}><${Znak} t=${t || { color: '#B9C9D6' }} /><span>${t ? t.name : 'Čeká se'}</span><b>${g.state === 'wait' ? '' : score}</b></span>`;
    return html`<button class=${'pav ' + g.state} key=${g.tag} disabled=${g.state === 'wait'} onClick=${() => onOpen(g.id)}><small>${g.tag}${g.state === 'live' ? ', hraje se' : ''}</small>${row(g.home, g.sh, 'h')}${row(g.away, g.sa, 'a')}</button>`;
  };
  const by = Object.fromEntries(games.map(g => [g.tag, g]));
  return html`<div class="pavouk"><div class="pav-semi">${box(by['Semifinále 1'])}${box(by['Semifinále 2'])}</div><div class="pav-finale">${box(by['Finále'])}</div></div>
    <div class="pav-bronz">${box(by['O 3. místo'])}</div>`;
}

// Celý program: odehrané zápasy s výsledkem, zbytek jak půjde za sebou.
function Rozpis({ rows, onOpen }) {
  const t = (x, hint) => html`<span class=${x ? '' : 'nevi'}><${Znak} t=${x || { color: '#B9C9D6' }} />${x ? x.name : hint}</span>`;
  return html`<ol class="rozpis">${rows.map(g => html`<li key=${g.n} class=${g.live ? 'hraje' : g.next ? 'dalsi' : g.id ? 'hotovo' : ''}><button disabled=${!g.id} onClick=${() => onOpen(g.id)}>
    <b>${g.n}.</b><div>${g.live || g.next || g.group || g.tag !== 'Skupina' ? html`<small>${[g.group ? 'Skupina ' + g.group : g.tag !== 'Skupina' && g.tag, g.live ? 'Hraje se' : g.next && 'Další na řadě'].filter(Boolean).join(', ')}</small>` : null}${t(g.home, g.homeHint)}${t(g.away, g.awayHint)}</div>${g.id ? html`<strong>${g.sh}<br />${g.sa}</strong>` : null}</button></li>`)}</ol>`;
}

export function Turnaj({ api }) {
  const [part, setPart] = useState('rozpis'), [open, setOpen] = useState(null), cup = useCup(api, open);
  const show = (id) => { setOpen(id); scrollTo(0, 0); };
  if (!cup) return html`<${Prazdno} ceka icon="pohar" title="Načítám turnaj…" />`;
  if (open) {
    const m = cup.detail && cup.detail.id === open ? cup.detail : null;
    return html`<div><button class="zpatky" onClick=${() => show(null)}><${Ikona} id="zpet" />Zpět na turnaj</button>
      ${m ? html`<h2 class="nadpis">${m.tag}${m.live ? ', hraje se' : ''}</h2><${Vysledek} m=${m} /><${Osa} m=${m} />` : cup.asked === open ? html`<${Prazdno} icon="lupa" title="Tenhle zápas už v turnaji není" text="Režie ho smazala." />` : html`<${Prazdno} ceka icon="hodiny" title="Načítám zápas…" />`}</div>`;
  }
  return html`<div>
    <div class="druhy ctyri">${[['rozpis', 'Rozpis'], ['tabulka', 'Tabulka'], ['pavouk', 'Pavouk'], ['vysledky', 'Výsledky']].map(([id, label]) => html`<button key=${id} class=${id === part ? 'on' : ''} aria-pressed=${id === part} onClick=${() => { setPart(id); scrollTo(0, 0); }}>${label}</button>`)}</div>
    ${part === 'rozpis' ? cup.program.length ? html`<${Rozpis} rows=${cup.program} onOpen=${show} />` : html`<${Prazdno} icon="kalendar" title="Rozpis ještě není" text="Ukáže se, jakmile budou v turnaji aspoň dva týmy." />`
      : part === 'tabulka' ? !cup.tables[0].rows.length ? html`<${Prazdno} icon="naskok" title="Tabulka je prázdná" text="Ukáže se, jakmile režie přidá týmy." />` : html`${cup.tables.map(t => html`<${React.Fragment} key=${t.name || ''}>${t.name ? html`<h2 class="nadpis">Skupina ${t.name}</h2>` : null}<${Tabulka} rows=${t.rows} /></>`)}<p>Výhra je za 2 body, remíza za 1. Počítají se jen zápasy ve skupině.${cup.tables.length > 1 ? ' Do semifinále postupují první dva z každé.' : ''}${cup.byHand ? ' Tabulku upravila režie.' : ''}</p>`
      : part === 'pavouk' ? html`<${Pavouk} games=${cup.bracket} onOpen=${show} /><p>Ťukni na odehraný zápas a uvidíš jeho průběh.</p>`
      : cup.matches.length ? cup.matches.map(m => html`<button class="zapas" key=${m.id} onClick=${() => show(m.id)}><small>${m.tag}, ${day(m.date)}${m.so ? ', po nájezdech' : ''}</small><${Vysledek} m=${m} /></button>`)
      : html`<${Prazdno} icon="vlajka" title="Zatím se nic neodehrálo" text="První výsledek se tu objeví po konci zápasu." />`}
  </div>`;
}
