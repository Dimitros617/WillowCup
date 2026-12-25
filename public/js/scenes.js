// Celoplošné obrazovky pro TV: sázky a slavnostní vyhlášení.
import { html } from './lib.js';
import { Logo } from './stage.js';
import { qrPath, QR_SIZE } from './qr.js';

const num = (n) => Math.round(n).toLocaleString('cs-CZ');
export const signed = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(Math.abs(n));
export const kurz = (o) => '1 : ' + String(o).replace('.', ',');
const tone = (n) => n > 0 ? 'plus' : n < 0 ? 'minus' : '';

export function Qr({ url, size }) {
  return html`<svg class="qr" width=${size} height=${size} viewBox=${`-3 -3 ${QR_SIZE + 6} ${QR_SIZE + 6}`} shapeRendering="crispEdges" role="img" aria-label=${'QR kód ' + url}><path d=${qrPath(url)} fill="#000" /></svg>`;
}
export const short = (url) => url.replace(/^http:\/\/|\/$/g, '');

// Malý kód v rohu, když se zrovna nehraje.
export function QrRoh({ url, ram }) {
  return html`<div class=${'qr-roh' + (ram ? ' v-ramu' : '')}><${Qr} url=${url} size=${190} /><b>VSAĎ SI</b></div>`;
}

// Na TV se vejde šest sázek: tři hlavní a tři pro zasmání, které se střídají.
function onTv(all) {
  const two = all.filter(k => k.picks.length === 2), main = ['win', 'goal', 'total', 'far', 'so'].map(id => two.find(k => k.id === id)).filter(Boolean).slice(0, 3);
  const own = two.filter(k => k.id.startsWith('vlastni:')), fun = own.length > 2 ? own : [...own, ...two.filter(k => k.group === 'sranda' && !own.includes(k))], from = Math.floor(Date.now() / 12000) * 3;
  return [...main, ...[0, 1, 2].slice(0, fun.length).map(i => fun[(from + i) % fun.length])];
}

// Jedna sázka na řádek: tým vlevo, tým vpravo, poměr mezi nimi. Stejný kurz stačí napsat jednou.
function Kurz({ picks: [l, r] }) {
  return html`<div class="sc-kurz" style=${{ borderLeftColor: l.color || '#D9A441', borderRightColor: r.color || '#D9A441' }}>
    <span>${l.label}</span>${l.odds === r.odds ? html`<b>${kurz(l.odds)}</b>` : html`<b class="dva"><i>${kurz(l.odds)}</i><i>${kurz(r.odds)}</i></b>`}<span>${r.label}</span>
  </div>`;
}

function Sazky({ g }) {
  const rows = g.table.slice(0, 8);
  return html`<div class="sc sc-sazky">
    <div class="sc-vlevo">
      <h1>VSAĎ SI</h1>
      ${g.url ? html`<${Qr} url=${g.url} size=${430} /><p>Naskenuj mobilem na domácí Wi-Fi</p><p class="adresa">${short(g.url)}</p>` : html`<p>Mobily zatím nejsou povolené</p>`}
    </div>
    <div class="sc-vpravo">
      ${g.markets.length ? html`<h2>AKTUÁLNÍ KURZY</h2><div class="sc-trhy">${onTv(g.markets).map(k => html`<div key=${k.id}><h3>${k.title}</h3><${Kurz} picks=${k.picks} /></div>`)}</div>` : null}
      <h2>POŘADÍ SÁZKAŘŮ</h2>
      ${rows.length ? html`<div class="sc-poradi">${rows.map((r, i) => html`<div key=${r.name}><i>${i + 1}</i><span>${r.name}</span><b class=${tone(r.net)}>${signed(r.net)}</b></div>`)}</div>` : html`<p>Každý začíná s 1 000 VrbCoiny. Buď první!</p>`}
    </div>
  </div>`;
}

// Konfety se rozhází jednou, aby při překreslení neposkakovaly.
const CONFETTI = Array.from({ length: 90 }, (x, i) => ({
  left: Math.random() * 100 + '%', background: ['#D9A441', '#F4D998', '#E5484D', '#3E7BFA', '#2EBD85', '#F2F6FB'][i % 6],
  animationDelay: -Math.random() * 7 + 's', animationDuration: 4 + Math.random() * 3 + 's', width: 10 + i % 9, height: 16 + i % 11,
}));
const Konfety = () => html`<div class="konfety">${CONFETTI.map((s, i) => html`<i key=${i} style=${s}></i>`)}</div>`;

// shown: kolik míst už je odhalených, od posledního.
function Stupne({ places, shown }) {
  const order = [1, 0, 2].filter(i => places[i]);
  return html`<div class="sc sc-stupne">
    <h1>SLAVNOSTNÍ VYHLÁŠENÍ</h1>
    <div class="stupne">${order.map(i => {
      const t = places[i], on = i >= places.length - shown;
      return html`<div key=${i} class=${'stupen s' + (i + 1) + (on ? ' on' : '')}>
        <div class="stupen-tym">${on ? html`${t.logo ? html`<${Logo} id=${t.logo} size=${i ? 150 : 200} />` : html`<div class="medaile" style=${{ background: t.color }}></div>`}<b>${t.name}</b>` : null}</div>
        <div class="stupen-blok" style=${on ? { borderTopColor: t.color } : {}}>${i + 1}</div>
      </div>`;
    })}</div>
    ${shown === places.length ? html`<${Konfety} />` : null}
  </div>`;
}

function Kral({ table }) {
  const rows = table.slice(0, 10), king = rows[0];
  return html`<div class="sc sc-kral">
    <h1>KRÁL SÁZKAŘŮ</h1>
    <div class="kral">${king.name}<b class=${tone(king.net)}>${signed(king.net)}</b></div>
    <div class="uctovani">
      <div class="hlavicka"><i></i><span>SÁZKAŘ</span><b>VYHRÁNO</b><b>PROHRÁNO</b><b>NAVÍC</b><b>VÝSLEDEK</b></div>
      ${rows.map((r, i) => html`<div key=${r.name}><i>${i + 1}</i><span>${r.name}</span><b>${num(r.won)}</b><b>${num(r.lost)}</b><b>${r.loans ? num(r.loans * 1000) : '–'}</b><b class=${tone(r.net)}>${signed(r.net)}</b></div>`)}
    </div>
    ${table.length > rows.length ? html`<p>Další sázkaři: ${table.length - rows.length}. Svůj výsledek vidí každý na mobilu.</p>` : null}
    ${king.net > 0 ? html`<${Konfety} />` : null}
  </div>`;
}

export function Scene({ s, guests }) {
  if (s.kind === 'bets') return html`<${Sazky} g=${guests} />`;
  if (s.kind === 'podium') return html`<${Stupne} ...${s} />`;
  return html`<${Kral} table=${s.table} />`;
}
