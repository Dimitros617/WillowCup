// Výmluvy na míru: čtrnáct gólů, kolo osudu a pes, který na to doplatí.
import { html } from '../lib.js';
import { Figurka, Retez, Stromek } from './kulisy.js';

const TMA = '#0E2238', ZL = '#D9A441';
// Sedící pes zepředu, počátek dole uprostřed, výška asi 300.
const Pes = () => html`<g stroke="#4A2B18" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
  <g class="vy-ocas"><path d="M66-40Q130-50 128-112" fill="none" stroke-width="34" /><path d="M66-40Q130-50 128-112" fill="none" stroke="#C98A45" stroke-width="21" /></g>
  <path d="M-80 0Q-104-170 0-176T80 0z" fill="#C98A45" /><path d="M-40 0Q-48-120 0-124T40 0z" fill="#F7E6BE" stroke="none" /><path d="M-36 0V-64M36 0V-64" /><ellipse cx="-40" cy="-6" rx="34" ry="17" fill="#F7E6BE" /><ellipse cx="40" cy="-6" rx="34" ry="17" fill="#F7E6BE" />
  <path d="M-74-226Q-76-306 0-306T74-226Q74-142 0-142T-74-226z" fill="#C98A45" /><path d="M-60-282Q-124-280-112-184Q-84-170-66-226zM60-282Q124-280 112-184Q84-170 66-226z" fill="#7A4A24" /><path d="M-36-176Q-36-206 0-206T36-176Q30-146 0-146T-36-176z" fill="#F7E6BE" />
  <circle cx="-30" cy="-234" r="23" fill="#FFF" /><circle cx="30" cy="-234" r="23" fill="#FFF" /><g class="vy-oci" stroke="none"><circle cx="-30" cy="-230" r="12" fill="#1B1410" /><circle cx="30" cy="-230" r="12" fill="#1B1410" /><circle cx="-26" cy="-235" r="4" fill="#FFF" /><circle cx="34" cy="-235" r="4" fill="#FFF" /></g>
  <path d="M-52-268l30-12M52-268l-30-12" /><ellipse cy="-196" rx="16" ry="11" fill="#1B1410" /><path d="M-14-166q14-10 28 0" fill="none" /></g>`;
const KOLO = [['SLUNCE', '#E0A92E'], ['MERKUR', '#C8102E'], ['VLHKÝ LED', '#2F6FB0'], ['KOBEREC', '#23765A'], ['SOUSED', '#7B4A9E'], ['OSUD', '#E8743B']];
const vysec = 'M0 0L-155-268A310 310 0 0 1 155-268z';
const Plamen = ({ x, y, s, i }) => html`<g transform=${`translate(${x} ${y}) scale(${s})`}><g class="vy-plamen" style=${{ animationDelay: -i * 0.17 + 's' }}><path d="M0 0C-54-10-50-66-18-92Q-16-66 0-70Q-10-118 20-150Q18-104 44-78C64-44 44-4 0 0z" fill="#EE7F22" /><path d="M0-4C-26-10-24-42-4-60Q12-46 22-30C26-14 16-6 0-4z" fill="#F4D13A" /></g></g>`;

export default {
  Scena: () => html`
    <g class="zaber z0"><rect width="1600" height="900" fill="#143352" /><rect y="560" width="1600" height="340" fill="#DCEBF5" /><path d="M0 560H1600" stroke="#C8102E" stroke-width="16" /><${Retez} />
      <g transform="translate(980 320)"><rect x="-430" y="-200" width="860" height="400" rx="30" fill="#071120" stroke=${ZL} stroke-width="10" /><text x="-215" y="-118" text-anchor="middle" font-size="62" fill=${ZL}>MY</text><text x="215" y="-118" text-anchor="middle" font-size="62" fill=${ZL}>SOUSEDI</text>
        <text x="-215" y="140" text-anchor="middle" font-size="270" fill="#FFF">0</text><text y="110" text-anchor="middle" font-size="190" fill="#FFF">:</text>${[2, 5, 8, 11, 14].map((n, i) => html`<text key=${n} class=${'vy-cislo' + (n === 14 ? ' vy-konec' : '')} x="215" y="140" text-anchor="middle" font-size="270" fill="#FF8A98" style=${{ animationDelay: i * 0.38 + 's' }}>${n}</text>`)}</g>
      <ellipse class="vy-louze" cx="300" cy="712" rx="230" ry="34" fill="#7FB8E6" />
      <g transform="translate(300 710) scale(1.75)"><g class="vy-vzlyk"><${Figurka} cislo="1" tvar="unava" />${[-1, 1].map(s => [0, 1, 2].map(i => html`<g key=${s * 10 + i} transform=${`translate(${s * 16} -198)`}><circle class="vy-slza" r="8" fill="#7FB8E6" style=${{ '--x': s * 74 + 'px', animationDelay: -i * 0.23 + 's' }} /></g>`))}</g></g>
    </g>

    <g class="zaber z1"><rect width="1600" height="900" fill="#4B2A6B" /><path d="M0 660H1600V900H0z" fill="#33194D" /><${Retez} />
      <g transform="translate(800 400)"><path d="M-60 260L-150 400H150L60 260z" fill="#6B4423" stroke=${TMA} stroke-width="9" /><circle r="332" fill=${ZL} stroke=${TMA} stroke-width="9" /><g class="vy-toc">${KOLO.map(([t, c], i) => html`<g key=${t} transform=${`rotate(${i * 60})`}><path d=${vysec} fill=${c} stroke="#FFF" stroke-width="6" /><text y="-196" text-anchor="middle" font-size="58" fill="#FFF">${t}</text></g>`)}</g><circle r="46" fill="#FFF" stroke=${TMA} stroke-width="9" /><path d="M-40-372H40L0-280z" fill="#FFF" stroke=${TMA} stroke-width="9" stroke-linejoin="round" /></g>
      <g transform="translate(250 730) scale(1.6)"><g class="vy-skace"><${Figurka} cislo="1" tvar="usmev" /></g></g>
      <g transform="translate(1340 420) rotate(-9)"><g class="vy-razitko"><rect x="-190" y="-80" width="380" height="160" rx="18" fill="#FFF" stroke="#1C7C54" stroke-width="14" /><text y="36" text-anchor="middle" font-size="104" fill="#1C7C54">UZNÁNO</text></g></g>
    </g>

    <g class="zaber z2"><rect width="1600" height="900" fill="#7A5233" /><path d=${Array.from({ length: 9 }, (_, i) => `M${20 + i * 200} 70h150v440h-150z`).join('')} fill="none" stroke="#5E3C22" stroke-width="10" /><rect y="600" width="1600" height="300" fill="#4A2B18" />
      <g transform="translate(800 590) scale(1.6)"><g class="vy-krci"><${Pes} /></g></g>
      <g stroke="#3A2010" stroke-width="9"><rect x="560" y="520" width="480" height="260" fill="#A8703C" /><rect x="536" y="494" width="528" height="44" rx="10" fill="#C98A45" /></g><rect x="610" y="580" width="380" height="104" rx="10" fill="#FFF" stroke=${TMA} stroke-width="7" /><text x="800" y="654" text-anchor="middle" font-size="68" fill="#C8102E">OBŽALOVANÝ</text>
      ${[[250, 1], [1350, -1]].map(([x, s]) => html`<g key=${x} transform=${`translate(${x} 735) scale(${1.65 * s} 1.65)`}><${Figurka} cislo="" dres=${s > 0 ? '#C8102E' : '#23765A'} tvar="krik" /><g class="vy-ukazuje"><path d="M40-150L128-176" stroke=${TMA} stroke-width="36" stroke-linecap="round" /><path d="M40-150L128-176" stroke=${s > 0 ? '#C8102E' : '#23765A'} stroke-width="26" stroke-linecap="round" /><circle cx="136" cy="-178" r="17" fill="#F3C5A3" stroke=${TMA} stroke-width="5" /><path d="M146-181L176-190" stroke="#F3C5A3" stroke-width="13" stroke-linecap="round" /></g></g>`)}
      ${[[560, 110, 'TO ON!', 0.5], [1060, 110, 'HANBA!', 1.2]].map(([x, y, t, d]) => html`<g key=${t} transform=${`translate(${x === 560 ? 420 : 1180} ${y + 60})`}><g class="vy-bublina" style=${{ animationDelay: d + 's' }}><path d=${x === 560 ? 'M-130-60H130V46H-40L-90 92V46H-130z' : 'M-130-60H130V46H90V92L40 46H-130z'} fill="#FFF" stroke=${TMA} stroke-width="8" stroke-linejoin="round" /><text y="22" text-anchor="middle" font-size="78" fill=${TMA}>${t}</text></g></g>`)}
    </g>

    <g class="zaber z3"><rect width="1600" height="900" fill="#F1DDB4" /><rect y="480" width="1600" height="420" fill="#A8703C" /><path d="M0 480H1600" stroke="#FFF" stroke-width="18" />
      <g transform="translate(1290 210)"><rect x="-140" y="-130" width="280" height="250" fill="#BFE3F5" stroke="#FFF" stroke-width="20" /><path d="M-10-80L16-30L74-44L40 4L72 60L10 34L-40 72L-34 10L-90-14L-30-28z" fill="#143352" /><path d="M16-30L60-120M40 4L130 0M10 34L20 110M-34 10L-130 60M-30-28L-90-120" stroke="#FFF" stroke-width="5" /></g>
      <g transform="translate(130 500) rotate(68) scale(1.25)"><${Stromek} /></g>${[[250, 500, 1.2], [350, 470, 1.5], [460, 500, 1.1], [170, 440, 1]].map(([x, y, s], i) => html`<${Plamen} key=${i} x=${x} y=${y} s=${s} i=${i} />`)}
      <g transform="translate(790 540) scale(1.45)"><g class="vy-nevinny"><${Figurka} cislo="1" tvar="usmev" /></g><g class="vy-zare"><ellipse cy="-278" rx="46" ry="13" fill="none" stroke="#FFF" stroke-width="16" /><ellipse cy="-278" rx="46" ry="13" fill="none" stroke="#E0A92E" stroke-width="9" /></g></g>
      <g transform="translate(1120 560) scale(1.05)"><${Pes} /></g>
    </g>`,
  css: `
.r-vymluvy .vy-cislo{opacity:0;animation:vymluvy-cislo .38s steps(1);}
.r-vymluvy .vy-konec{animation:vymluvy-cislo .38s steps(1) forwards;}
.r-vymluvy .vy-vzlyk{animation:vymluvy-vzlyk .5s ease-in-out infinite;}
.r-vymluvy .vy-slza{animation:vymluvy-slza .7s linear infinite;}
.r-vymluvy .vy-louze{transform-origin:300px 712px;animation:vymluvy-louze 2.4s ease-out both;}
.r-vymluvy .vy-toc{animation:vymluvy-toc 1.8s cubic-bezier(.15,.65,.2,1) both;}
.r-vymluvy .vy-skace{animation:vymluvy-skace .45s ease-in-out infinite alternate;}
.r-vymluvy .vy-razitko{animation:vymluvy-razitko .3s 1.85s cubic-bezier(.3,1.5,.5,1) both;}
.r-vymluvy .vy-krci{animation:vymluvy-krci 2.4s ease-in-out infinite;}
.r-vymluvy .vy-oci{animation:vymluvy-oci 1.6s steps(1) infinite;}
.r-vymluvy .vy-ocas{transform-origin:66px -40px;animation:vymluvy-ocas .4s ease-in-out infinite alternate;}
.r-vymluvy .vy-ukazuje{animation:vymluvy-ukazuje .35s ease-in-out infinite alternate;}
.r-vymluvy .vy-bublina{animation:vymluvy-razitko .3s cubic-bezier(.3,1.5,.5,1) both;}
.r-vymluvy .vy-plamen{animation:vymluvy-plamen .35s ease-in-out infinite alternate;}
.r-vymluvy .vy-nevinny{animation:vymluvy-nevinny 2s ease-in-out infinite;}
.r-vymluvy .vy-zare{animation:vymluvy-zare 1s ease-in-out infinite alternate;}
@keyframes vymluvy-cislo{0%,100%{opacity:1;}}
@keyframes vymluvy-vzlyk{40%{transform:translateY(5px) scaleY(.97);}}
@keyframes vymluvy-slza{0%{transform:none;}35%{transform:translate(calc(var(--x)*.6),-26px);}100%{transform:translate(var(--x),190px);}}
@keyframes vymluvy-louze{from{transform:scale(.2);}}
@keyframes vymluvy-toc{to{transform:rotate(1020deg);}}
@keyframes vymluvy-skace{to{transform:translateY(-20px);}}
@keyframes vymluvy-razitko{from{opacity:0;transform:scale(2.2);}}
@keyframes vymluvy-krci{0%,20%{transform:none;}60%,100%{transform:translateY(16px) scaleY(.95);}}
@keyframes vymluvy-oci{0%{transform:translateX(-8px);}50%{transform:translateX(8px);}}
@keyframes vymluvy-ocas{from{transform:rotate(-8deg);}to{transform:rotate(16deg);}}
@keyframes vymluvy-ukazuje{to{transform:translateX(12px);}}
@keyframes vymluvy-plamen{from{transform:scale(1,.85);}to{transform:scale(.9,1.2);}}
@keyframes vymluvy-nevinny{0%,100%{transform:rotate(-3deg);}50%{transform:rotate(3deg);}}
@keyframes vymluvy-zare{to{transform:translateY(-8px);}}
`,
};
