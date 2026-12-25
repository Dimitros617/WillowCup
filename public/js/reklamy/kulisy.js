// Společné kulisy animovaných reklam. Plátno má 1600×900.
import { html } from '../lib.js';

// Hráč ze stolního hokeje: plochá figurka na táhle. Počátek je dole u ledu, výška asi 300.
// tvar: 'klid' | 'usmev' | 'krik' | 'unava'
const MOUTHS = { klid: 'M-12-196h24', usmev: 'M-15-200q15 16 30 0', krik: 'M-11-192a11 13 0 1 0 22 0a11 13 0 1 0-22 0z', unava: 'M-13-190q13-12 26 0' };
export const Figurka = ({ dres = '#C8102E', pruh = '#FFF', cislo = '', tvar = 'usmev' }) => html`<g class="figurka" stroke-linecap="round" stroke-linejoin="round">
  <rect x="-5" y="-14" width="10" height="34" fill="#9FB1C6" />
  <path d="M-30-90L-40-18M28-90L40-18" stroke="#0E2238" stroke-width="30" /><path d="M-58-8h34M24-8h34" stroke="#111" stroke-width="16" />
  <path d="M44-140L92-14h42" fill="none" stroke="#A8692B" stroke-width="10" />
  <path d="M-46-168Q0-190 46-168L52-84Q0-68-52-84z" fill=${dres} /><path d="M-51-104Q0-88 51-104L52-84Q0-68-52-84z" fill=${pruh} />
  <path d="M-42-156L-60-108M42-156L62-116" stroke=${dres} stroke-width="26" /><circle cx="-62" cy="-98" r="14" fill="#0E2238" /><circle cx="66" cy="-104" r="14" fill="#0E2238" />
  <text y="-112" text-anchor="middle" font-size="46" font-weight="700" fill=${pruh}>${cislo}</text>
  <circle cy="-208" r="36" fill="#F3C5A3" /><path d="M-40-212C-40-262 40-262 40-212L28-222H-28z" fill=${dres} /><path d="M-34-222H34" stroke=${pruh} stroke-width="8" />
  <circle cx="-13" cy="-212" r="4.5" fill="#0E2238" /><circle cx="13" cy="-212" r="4.5" fill="#0E2238" />
  <path d=${MOUTHS[tvar]} fill=${tvar === 'krik' ? '#7A1420' : 'none'} stroke="#7A1420" stroke-width="5" />
</g>`;

// Puk se středem v počátku, šířka 60.
export const Puk = () => html`<g><path d="M-30-8v16a30 11 0 0 0 60 0v-16z" fill="#0B0F14" /><ellipse cy="-8" rx="30" ry="11" fill="#2B333D" /></g>`;

// Ozdobený stromek, počátek dole uprostřed, výška 320.
export const Stromek = () => html`<g>
  <rect x="-16" y="-40" width="32" height="40" fill="#6B4423" />
  <path d="M0-300L70-190H36L98-110H56L120-34H-120L-56-110H-98L-36-190H-70z" fill="#1F7A4D" />
  <path d="M-46-186Q0-160 48-190M-72-106Q0-74 76-110" fill="none" stroke="#F4D998" stroke-width="6" />
  ${[[-30, -150, '#E5484D'], [34, -140, '#F4D998'], [-64, -62, '#F4D998'], [4, -56, '#E5484D'], [70, -60, '#7FB8FF'], [2, -212, '#7FB8FF']].map(([x, y, c]) => html`<circle key=${x} cx=${x} cy=${y} r="11" fill=${c} />`)}
  <path d="M0-330l9 20 22 2-17 14 5 22-19-12-19 12 5-22-17-14 22-2z" fill="#F4D998" />
</g>`;

// Padající sníh přes celé plátno (třída .vlocka je ve style.css).
export const Snih = ({ kolik = 26 }) => html`<g fill="#FFF">${Array.from({ length: kolik }, (_, i) => html`<circle key=${i} class="vlocka" cx=${(i * 397) % 1600} cy="-20" r=${4 + i % 4 * 2} style=${{ animationDelay: -(i * 1.37 % 9) + 's', animationDuration: 6 + i % 5 + 's' }} />`)}</g>`;

// Světelný řetěz podél horního okraje.
export const Retez = ({ y = 0 }) => html`<g><path d=${`M0 ${y}` + Array.from({ length: 8 }, () => 'q100 70 200 0').join('')} fill="none" stroke="#123" stroke-width="5" />
  ${Array.from({ length: 24 }, (_, i) => { const t = (i % 3 + 0.5) / 3; return html`<circle key=${i} class="zarovka" cx=${(Math.floor(i / 3) + t) * 200} cy=${y + 140 * t * (1 - t) + 10} r="11" fill=${['#E5484D', '#F4D998', '#7FB8FF', '#2EBD85'][i % 4]} style=${{ animationDelay: -(i % 4) * 0.4 + 's' }} />`; })}</g>`;
