// Strejdova pojišťovna: ulomená ruka, uražená babička a škoda, nad kterou se jen mávne rukou.
import { html } from '../lib.js';
import { Puk, Retez, Stromek } from './kulisy.js';

const O = '#4A2B18', KUZE = '#F3C5A3';
const Pokoj = () => html`<g><rect width="1600" height="900" fill="#F1DDB4" /><path d=${Array.from({ length: 14 }, (_, i) => `M${60 + i * 120} 0V640`).join('')} stroke="#E8CF9C" stroke-width="34" /><rect y="620" width="1600" height="280" fill="#A8703C" /><path d="M0 620H1600" stroke="#FFF" stroke-width="22" /><path d="M0 634H1600" stroke=${O} stroke-width="6" /><${Retez} /></g>`;

// Hráč jako z kulis, ale pravá ruka s hokejkou je samostatný díl a pod ní je pružina.
const RukaHul = () => html`<g stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M60-150L92-14h42" stroke="#A8692B" stroke-width="10" /><path d="M42-156L62-116" stroke="#C8102E" stroke-width="26" /><circle cx="66" cy="-104" r="14" fill="#0E2238" /></g>`;
const Hrac = ({ ruka, zdesen }) => html`<g stroke-linecap="round" stroke-linejoin="round">
  <path d="M-30-90L-40-18M28-90L40-18" stroke="#0E2238" stroke-width="30" /><path d="M-58-8h34M24-8h34" stroke="#111" stroke-width="16" />
  <g class=${zdesen ? '' : 'zdeseny'}><g class="pruzina"><path d="M36-150l12-14 5 28 7-28 5 28 7-28 5 28 7-16" fill="none" stroke="#5F7188" stroke-width="6" /></g></g>
  <path d="M-46-168Q0-190 46-168L52-84Q0-68-52-84z" fill="#C8102E" /><path d="M-51-104Q0-88 51-104L52-84Q0-68-52-84z" fill="#FFF" /><path d="M-42-156L-60-108" stroke="#C8102E" stroke-width="26" /><circle cx="-62" cy="-98" r="14" fill="#0E2238" /><text y="-112" text-anchor="middle" font-size="46" font-weight="700" fill="#FFF">7</text>
  <circle cy="-208" r="36" fill=${KUZE} /><path d="M-40-212C-40-262 40-262 40-212L28-222H-28z" fill="#C8102E" /><path d="M-34-222H34" stroke="#FFF" stroke-width="8" />
  <g class=${zdesen ? '' : 'klidny'} opacity=${zdesen ? 0 : 1}><path d="M-13-210v0M13-210v0" stroke="#0E2238" stroke-width="9" /><path d="M-15-198q15 14 30 0" fill="none" stroke="#7A1420" stroke-width="5" /></g>
  <g class=${zdesen ? '' : 'zdeseny'}><circle cx="-11" cy="-209" r="9" fill="#FFF" /><circle cx="15" cy="-209" r="9" fill="#FFF" /><circle cx="-7" cy="-207" r="4.5" fill="#0E2238" /><circle cx="19" cy="-207" r="4.5" fill="#0E2238" /><ellipse cx="3" cy="-188" rx="8" ry="9" fill="#7A1420" /></g>
  ${ruka && html`<g class="odlet o"><g class="svih"><${RukaHul} /></g></g>`}
</g>`;
const Gauc = () => html`<g stroke=${O} stroke-width="7" stroke-linejoin="round"><path d="M960 440Q960 340 1060 340H1420Q1520 340 1520 440V600H960z" fill="#2E8C6B" /><path d="M1240 344V520" fill="none" /><rect x="950" y="510" width="580" height="116" rx="22" fill="#3BA682" /><path d="M1240 514V624" /><rect x="890" y="430" width="104" height="216" rx="46" fill="#23765A" /><rect x="1486" y="430" width="104" height="216" rx="46" fill="#23765A" /><path d="M920 646v60M1560 646v60" stroke-width="24" stroke-linecap="round" /></g>`;

// Ruka s dobrotou na usmířenou, míří doprava.
const Uplatek = ({ barva, children }) => html`<g stroke=${O} stroke-width="7" stroke-linejoin="round"><path d="M-520-34H-70V34H-520z" fill=${barva} /><rect x="-88" y="-42" width="34" height="84" rx="10" fill="#FFF" /><path d="M-54-26Q10-40 34-10Q40 26-54 26z" fill=${KUZE} />${children}</g>`;
const Babicka = () => html`<g stroke=${O} stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-250 420V60Q-250-70-120-70H120Q250-70 250 60V420z" fill="#C2654A" /><path d="M-160 420Q-190 130-70 110H70Q190 130 160 420z" fill="#7B5EA7" />
  <g class="hlava"><circle cy="-128" r="50" fill="#E6E9EE" /><circle r="104" fill="#E6E9EE" /><g class="tvar"><ellipse cy="16" rx="80" ry="82" fill=${KUZE} /><path d="M-54-22q20-20 40-8M14-30q20-12 40 8" fill="none" /><g fill="#FFF" fill-opacity=".6"><circle cx="-34" cy="14" r="27" /><circle cx="34" cy="14" r="27" /></g><path d="M-48 14q14 12 28 0M20 14q14 12 28 0M-7 12h14" fill="none" /><path d="M-24 68q24-22 48 0" fill="none" stroke="#7A1420" /><path d="M-4 30q12 10 0 18" fill="none" /></g></g>
  <path d="M-70 112Q0 170 70 112L50 96H-50z" fill="#FFF" />
  <g class="ruce"><path d="M-150 220L90 280M150 220L-90 280" stroke-width="72" /><path d="M-150 220L90 280" stroke="#8F72BC" stroke-width="58" /><path d="M150 220L-90 280" stroke=${O} stroke-width="72" /><path d="M150 220L-90 280" stroke="#8F72BC" stroke-width="58" /><circle cx="-104" cy="284" r="30" fill=${KUZE} /></g>
  <path d="M-290 420V270Q-290 220-245 220T-200 270V420zM290 420V270Q290 220 245 220T200 270V420z" fill="#A9523A" />
</g>`;

const Plamen = () => html`<g class="plamen"><path d="M0 0C-70 0-74-60-40-100C-36-76-20-76-16-96C-22-140 4-164 22-184C20-140 74-110 66-50C62-12 34 0 0 0z" fill="#F08A24" stroke="#C2491D" stroke-width="7" stroke-linejoin="round" /><path d="M4-4C-32-4-34-40-12-66C-4-50 8-60 12-84C40-60 42-4 4-4z" fill="#FFD75E" /></g>`;
const Vence = () => html`<g stroke=${O} stroke-width="7" stroke-linejoin="round"><path d="M-150 10H150V40H-150zM-120 40V300M120 40V300" fill="#8A5A2E" stroke-width="10" /><g fill="#C8102E">${[-84, -28, 28, 84].map(x => html`<rect key=${x} x=${x - 15} y="-100" width="30" height="80" />`)}</g><ellipse cy="-14" rx="130" ry="28" fill="#1F7A4D" /><g stroke="none" fill="#F08A24">${[-84, -28, 28, 84].map(x => html`<path key=${x} class="svicka" d=${`M${x}-104q-16-16 0-42q16 26 0 42z`} />`)}</g><g stroke="none" fill="#E5484D"><circle cx="-90" cy="-10" r="10" /><circle cx="0" cy="4" r="10" /><circle cx="90" cy="-10" r="10" /></g></g>`;
const Formular = () => html`<g><rect x="-95" y="-125" width="190" height="250" rx="8" fill="#FFF" stroke=${O} stroke-width="7" /><text y="-62" text-anchor="middle" font-size="66" font-weight="700" fill="#C8102E">ŠKODA</text><path d="M-66-26H66M-66 10H66M-66 46H20" stroke="#9FB1C6" stroke-width="9" /><path d="M30 80l40 26m0-26l-40 26" stroke="#0E2238" stroke-width="7" /></g>`;
const Strejda = ({ palec }) => html`<g stroke=${O} stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-170 330Q-190 130-70 112H70Q190 130 170 330z" fill="#23765A" /><path d="M-162 220l36-30 36 30 36-30 36 30 36-30 36 30 36-30 36 30 34-26" fill="none" stroke="#F4D998" stroke-width="12" />
  <path d="M-146 190L-196 290L-70 316" fill="none" stroke-width="70" /><path d="M-146 190L-196 290L-70 316" fill="none" stroke="#2E8C6B" stroke-width="56" /><circle cx="-60" cy="316" r="32" fill=${KUZE} />
  <g class="kyve"><path d="M-92-10a18 24 0 1 0 0 40M92-10a18 24 0 1 1 0 40" fill=${KUZE} /><path d="M-92 0Q-92-100 0-100T92 0V30Q92 118 0 118T-92 30z" fill=${KUZE} /><path d="M-92-20Q-104 20-88 40Q-74 20-80-20zM92-20Q104 20 88 40Q74 20 80-20z" fill="#8B6A4A" />
    <path d="M-52-4q18-20 36 0M16-4q18-20 36 0" fill="none" /><path d="M-56-40h42M14-40h42" stroke-width="10" /><path d="M-14 24a16 16 0 0 0 28 0" fill="#EBAA86" /><path d="M-34 66Q0 100 34 66z" fill="#FFF" /><path d="M0 46Q-30 34-62 66Q-26 76 0 60Q26 76 62 66Q30 34 0 46z" fill="#8B6A4A" />
    <path d="M-84-66L-70-150L-34-112L0-166L34-112L70-150L84-66Q0-92-84-66z" fill="#F4C542" /></g>
  <g transform="translate(136 180)"><g class=${palec ? 'palec' : 'mavne'}><path d="M0 0H170" stroke-width="70" /><path d="M0 0H170" stroke="#2E8C6B" stroke-width="56" />
    ${palec ? html`<path d="M190-8L190-66" stroke-width="42" /><path d="M190-8L190-66" stroke=${KUZE} stroke-width="28" /><rect x="164" y="-34" width="74" height="72" rx="26" fill=${KUZE} /><path d="M190-20V-60" stroke=${KUZE} stroke-width="26" /><path d="M212-10h22M212 12h22" stroke-width="5" />`
      : html`<path d="M196 0L262-26M196 0L272 0M196 0L262 26M190 0L200-46" stroke-width="32" /><path d="M196 0L262-26M196 0L272 0M196 0L262 26M190 0L200-46" stroke=${KUZE} stroke-width="19" /><circle cx="194" r="32" fill=${KUZE} /><path d="M196 0L262-26M196 0L272 0M196 0L262 26M190 0L200-46" stroke=${KUZE} stroke-width="19" />`}</g></g>
</g>`;
const Stul = ({ cedule }) => html`<g stroke=${O} stroke-width="8"><rect x="380" y="600" width="800" height="320" fill="#8A5A2E" /><rect x="340" y="560" width="880" height="44" rx="10" fill="#B97A41" />${cedule && html`<g stroke="none"><rect x="560" y="634" width="440" height="84" rx="10" fill="#F1DDB4" /><text x="780" y="697" text-anchor="middle" font-size="62" font-weight="700" fill="#23765A">HLÁŠENÍ ŠKOD</text></g>`}</g>`;
const Ramecek = () => html`<g transform="translate(485 215) rotate(-5)"><rect x="-150" y="-80" width="300" height="160" fill="#FFF" stroke="#B97A41" stroke-width="16" /><text y="-14" text-anchor="middle" font-size="42" fill="#4A2B18">LETOS VYPLACENO</text><text y="54" text-anchor="middle" font-size="70" font-weight="700" fill="#C8102E">0 Kč</text></g>`;

export default {
  Scena: () => html`
    <g class="zaber z0 z1 z2 z3"><${Pokoj} /></g>
    <g class="zaber z0">
      <rect x="930" y="630" width="620" height="72" fill="#2A170C" /><g class="puk"><${Puk} /></g><rect x="1010" y="630" width="540" height="72" fill="#2A170C" />
      <g transform="translate(1290 668)"><g class="oci o"><ellipse cx="-30" rx="22" ry="18" fill="#F4D94E" /><ellipse cx="30" rx="22" ry="18" fill="#F4D94E" /><ellipse cx="-30" rx="6" ry="16" fill="#111" /><ellipse cx="30" rx="6" ry="16" fill="#111" /></g></g>
      <${Gauc} /><g transform="translate(400 706) scale(1.95)"><${Hrac} ruka /></g>
    </g>
    <g class="zaber z1">
      <g transform="translate(180 700) scale(1.35)"><${Stromek} /></g><g transform="translate(800 330)"><${Babicka} /></g>
      <g transform="translate(470 350)"><g class="zleva"><${Uplatek} barva="#C8102E"><path d="M-20-20V-90H70V-20Q70 0 50 0H0Q-20 0-20-20zM70-74q40 0 34 26t-34 22" fill="#FFF" /><path class="para" d="M8-108q-14-20 0-40M42-108q-14-20 0-40" fill="none" stroke="#FFF" stroke-linecap="round" /></${Uplatek}></g></g>
      <g transform="translate(1130 350) scale(-1 1)"><g class="zprava"><${Uplatek} barva="#1D6FA5"><rect x="-30" y="-110" width="120" height="104" fill="#E5484D" /><path d="M30-110V-6M-30-60H90" stroke="#F4D998" stroke-width="16" /><path d="M30-112q-50-50-50-8t50 8q50-50 50-8t-50 8z" fill="#F4D998" /></${Uplatek}></g></g>
      <g transform="translate(1110 170)"><g class="bublina o"><path d="M-160-80H200Q230-80 230-50V30Q230 60 200 60H-110L-190 100L-160 40Q-190 40-190 10V-50Q-190-80-160-80z" fill="#FFF" stroke=${O} stroke-width="7" stroke-linejoin="round" /><text x="20" y="18" text-anchor="middle" font-size="76" font-weight="700" fill="#4A2B18">NIC MI NENÍ.</text></g></g>
    </g>
    ${[2, 3].map(z => html`<g key=${z} class=${'zaber z' + z}><g transform=${z === 3 ? 'translate(0 -76)' : ''}>
      ${z === 2 && html`<${Ramecek} />`}<g transform="translate(200 700) scale(1.45)"><${Hrac} zdesen /></g><g transform="translate(1390 540)"><${Vence} /></g>
      ${z === 2 && html`<g transform="translate(1090 432)"><g class="papir o"><${Formular} /></g></g>`}
      ${z === 3 && html`<g transform="translate(1390 470) rotate(100) scale(.6)"><${Formular} /></g>`}
      <g transform="translate(1390 520)"><g class=${'ohen' + z}><${Plamen} /><g transform="translate(-74 4) scale(.6)"><${Plamen} /></g><g transform="translate(76 4) scale(.7)"><${Plamen} /></g></g>
        ${[0, 1, 2].map(i => html`<circle key=${i} class=${'kour k' + z} cy="-190" r="28" fill="#6B6460" style=${{ animationDelay: (z === 2 ? 1.9 : 0) + i * 0.6 + 's' }} />`)}</g>
      <g transform="translate(800 290)"><${Strejda} palec=${z === 3} /></g><${Stul} cedule=${z === 2} />
    </g></g>`)}`,
  css: `
.r-pojistovna .svih{transform-origin:42px -156px;animation:pojistovna-svih .7s ease-in both;}
.r-pojistovna .odlet{animation:pojistovna-odlet 1s .72s linear both;}
.r-pojistovna .pruzina{transform-origin:40px -156px;animation:pojistovna-pruzina .5s .75s ease-in-out infinite alternate;}
.r-pojistovna .klidny{animation:pojistovna-zmiz .01s .74s both;}
.r-pojistovna .zdeseny{animation:pojistovna-ukaz .01s .74s both;}
.r-pojistovna .puk{animation:pojistovna-puk .75s .68s cubic-bezier(.2,.6,.6,1) both;}
.r-pojistovna .oci{animation:pojistovna-oci 2.6s 1.75s both infinite;}
.r-pojistovna .zleva{animation:pojistovna-nabidka 1.1s .1s ease-in-out both;}
.r-pojistovna .zprava{animation:pojistovna-nabidka 1.1s 1.05s ease-in-out both;}
.r-pojistovna .tvar{animation:pojistovna-tvar 2.2s ease-in-out both;}
.r-pojistovna .hlava{animation:pojistovna-hlava 2.2s ease-in-out both;}
.r-pojistovna .ruce{animation:pojistovna-ruce 1.4s ease-in-out infinite;}
.r-pojistovna .bublina{animation:pojistovna-bublina .3s 2s cubic-bezier(.3,1.5,.5,1) both;}
.r-pojistovna .mavne{animation:pojistovna-mavne 1.5s .3s ease-in-out both,pojistovna-mavani .9s 1.9s ease-in-out infinite alternate;}
.r-pojistovna .palec{transform:rotate(-24deg);animation:pojistovna-palec .8s ease-in-out infinite alternate;}
.r-pojistovna .kyve{animation:pojistovna-kyve 1.1s ease-in-out infinite alternate;}
.r-pojistovna .papir{animation:pojistovna-papir .85s .78s linear both;}
.r-pojistovna .ohen2{animation:pojistovna-ohen .7s 1.6s ease-out both;}
.r-pojistovna .plamen{animation:pojistovna-plamen .28s ease-in-out infinite alternate;}
.r-pojistovna .svicka{animation:pojistovna-ruce .4s ease-in-out infinite alternate;}
.r-pojistovna .kour{opacity:0;animation:pojistovna-kour 1.8s linear infinite;}
@keyframes pojistovna-svih{0%{transform:none;}55%{transform:rotate(55deg);}100%{transform:none;}}
@keyframes pojistovna-odlet{0%{transform:none;}45%{transform:translate(190px,-130px) rotate(420deg);}88%{transform:translate(330px,-26px) rotate(780deg);}94%{transform:translate(334px,-38px) rotate(790deg);}100%{transform:translate(336px,-24px) rotate(796deg);}}
@keyframes pojistovna-pruzina{from{transform:rotate(-22deg);}to{transform:rotate(24deg);}}
@keyframes pojistovna-zmiz{to{opacity:0;}}
@keyframes pojistovna-ukaz{from{opacity:0;}}
@keyframes pojistovna-puk{from{transform:translate(690px,694px);}to{transform:translate(1200px,674px);}}
@keyframes pojistovna-oci{0%{transform:scaleY(0);}6%,60%{transform:none;}64%{transform:scaleY(.05);}68%,96%{transform:none;}100%{transform:scaleY(0);}}
@keyframes pojistovna-nabidka{0%,100%{transform:translateX(-760px);}35%,65%{transform:none;}}
@keyframes pojistovna-tvar{0%{transform:none;}16%,48%{transform:translate(30px,-12px);}62%,88%{transform:translate(-30px,-12px);}100%{transform:translate(0,-8px);}}
@keyframes pojistovna-hlava{0%{transform:none;}16%,48%{transform:rotate(9deg);}62%,88%{transform:rotate(-9deg);}100%{transform:none;}}
@keyframes pojistovna-ruce{50%{transform:translateY(-5px);}}
@keyframes pojistovna-bublina{from{opacity:0;transform:scale(.3);}}
@keyframes pojistovna-mavne{0%{transform:rotate(62deg);}25%{transform:rotate(-80deg);}42%{transform:rotate(8deg);}100%{transform:rotate(-30deg);}}
@keyframes pojistovna-mavani{from{transform:rotate(-30deg);}to{transform:rotate(-52deg);}}
@keyframes pojistovna-palec{from{transform:rotate(-20deg);}to{transform:rotate(-28deg);}}
@keyframes pojistovna-kyve{from{transform:rotate(-3deg);}to{transform:rotate(3deg);}}
@keyframes pojistovna-papir{0%{transform:none;}45%{transform:translate(170px,-230px) rotate(200deg) scale(.85);}100%{transform:translate(300px,20px) rotate(460deg) scale(.6);}}
@keyframes pojistovna-ohen{from{transform:scale(0);}}
@keyframes pojistovna-plamen{from{transform:scale(1,.94) skewX(-3deg);}to{transform:scale(.95,1.07) skewX(4deg);}}
@keyframes pojistovna-kour{0%{opacity:0;transform:scale(.5);}20%{opacity:.5;}100%{opacity:0;transform:translate(40px,-190px) scale(1.7);}}
`,
};
