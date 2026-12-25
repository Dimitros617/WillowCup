// Taťkův servis figurek: stávka levého křídla, rostoucí kladivo, vypípaný táta a oprava páskou.
import { html } from '../lib.js';
import { Figurka, Retez } from './kulisy.js';

const KUZE = '#F3C5A3', LINKA = '#8A4B2A';
// Pěst se středem v počátku, rukáv vede doprava.
const Ruka = () => html`<g stroke-linejoin="round"><path d="M50-46H1200V46H50z" fill="#3E6B4F" stroke="#24432F" stroke-width="7" /><rect x="34" y="-54" width="40" height="108" rx="12" fill="#5C9170" stroke="#24432F" stroke-width="7" />
  <rect x="-52" y="-50" width="92" height="100" rx="30" fill=${KUZE} stroke=${LINKA} stroke-width="7" /><path d="M-48-22H-6M-50 2H-6M-48 26H-6" stroke=${LINKA} stroke-width="6" stroke-linecap="round" /></g>`;
// Kladivo: ruka v počátku, hlavice 300 vlevo.
const Kladivo = () => html`<g stroke-linejoin="round"><rect x="-310" y="-14" width="350" height="28" rx="12" fill="#C98A45" stroke="#7A4A14" stroke-width="6" /><path d="M-338-62L-262-62V44L-250 78H-350L-338 44z" fill="#8896A8" stroke="#3B4757" stroke-width="7" /><path d="M-320-44V36" stroke="#C6D0DC" stroke-width="9" stroke-linecap="round" /></g>`;
const Ponk = ({ y = 600 }) => html`<g><rect y=${y} width="1600" height="400" fill="#A86F3A" /><rect y=${y} width="1600" height="34" fill="#D39A5A" /><path d=${`M0 ${y}H1600M0 ${y + 34}H1600`} stroke="#6B4423" stroke-width="7" /><path d=${`M120 ${y + 80}h340M620 ${y + 110}h420M1180 ${y + 74}h300`} stroke="#8A5628" stroke-width="7" stroke-linecap="round" /></g>`;
const Dilna = ({ y = 600 }) => html`<g><rect width="1600" height="900" fill="#5E7391" /><path d=${Array.from({ length: 7 }, (_, r) => `M60 ${110 + r * 70}H1580`).join('')} stroke="#4A5B78" stroke-width="10" stroke-linecap="round" stroke-dasharray="0 70" /><${Retez} /><${Ponk} y=${y} /></g>`;
const Hlava = ({ zarudla }) => html`<g><path d="M-150 260Q-150 100 0 100T150 260z" fill="#3E6B4F" stroke="#24432F" stroke-width="7" /><rect x="-32" y="70" width="64" height="50" fill=${KUZE} />
  <circle cx="-98" cy="6" r="24" fill="#E8705A" stroke=${LINKA} stroke-width="7" /><circle cx="98" cy="6" r="24" fill="#E8705A" stroke=${LINKA} stroke-width="7" /><circle r="98" fill=${zarudla} stroke=${LINKA} stroke-width="7" />
  <path d="M-92-34Q-110-60-86-78M92-34Q110-60 86-78" stroke="#4A3324" stroke-width="26" stroke-linecap="round" fill="none" />
  <path d="M-62-46L-18-22M62-46L18-22" stroke="#4A3324" stroke-width="14" stroke-linecap="round" /><circle cx="-34" cy="-8" r="9" fill="#0E2238" /><circle cx="34" cy="-8" r="9" fill="#0E2238" />
  <g class="pusa o"><ellipse cy="56" rx="36" ry="27" fill="#6A1220" /><path d="M-26 42H26" stroke="#FFF" stroke-width="10" /></g><path d="M0 18Q-40 6-64 38Q-30 40 0 32Q30 40 64 38Q40 6 0 18z" fill="#4A3324" /></g>`;
const Dite = ({ svetr, vlasy, culik }) => html`<g><path d="M-92 290V200Q-92 86 0 86T92 200V290z" fill=${svetr} stroke="#0E2238" stroke-width="7" />${culik && html`<path d="M-60-46Q-120-90-124-20Q-100-8-62-26zM60-46Q120-90 124-20Q100-8 62-26z" fill=${vlasy} stroke="#4A2A12" stroke-width="6" />`}
  <circle r="78" fill=${KUZE} stroke=${LINKA} stroke-width="7" /><path d="M-78-6C-82-104 82-104 78-6Q30-54-10-38Q-40-28-78-6z" fill=${vlasy} stroke="#4A2A12" stroke-width="6" stroke-linejoin="round" /></g>`;
const Dlan = ({ svetr, s = 1 }) => html`<g transform=${`scale(${s} 1)`}><path d="M66 190Q150 130 88 24" fill="none" stroke="#0E2238" stroke-width="50" stroke-linecap="round" /><path d="M66 190Q150 130 88 24" fill="none" stroke=${svetr} stroke-width="37" stroke-linecap="round" /><circle cx="80" cy="6" r="32" fill=${KUZE} stroke=${LINKA} stroke-width="7" /></g>`;
// Slova, která děti nesmí slyšet: každé má střed v počátku.
const NADAVKY = [
  html`<path d="M14-58L-34 10H-4L-18 58L36-14H6z" fill="#F2B632" stroke="#8A5A00" stroke-width="7" />`,
  html`<path d="M0 0q10-14 20 0t-20 24t-40-24t40-44t60 44t-60 60" fill="none" stroke="#7A2E8C" stroke-width="12" stroke-linecap="round" />`,
  html`<path d="M0-58L16-20 56-18 25 8 36 48 0 26-36 48-25 8-56-18-16-20z" fill="#E5484D" stroke="#7A1420" stroke-width="7" />`,
  html`<path d="M-14-46L-24 46M24-46L14 46M-46-18H48M-50 18H44" stroke="#0E2238" stroke-width="13" stroke-linecap="round" />`,
  html`<g><path d="M-44 10a44 44 0 1 1 88 0q0 16-18 20v22h-52v-22q-18-4-18-20z" fill="#EEF2F6" stroke="#0E2238" stroke-width="7" /><circle cx="-18" cy="2" r="12" fill="#0E2238" /><circle cx="18" cy="2" r="12" fill="#0E2238" /><path d="M-9 34v16M9 34v16" stroke="#0E2238" stroke-width="6" /></g>`,
  html`<g><circle cy="12" r="40" fill="#1C2530" stroke="#000" stroke-width="7" /><path d="M20-22Q30-52 52-44" fill="none" stroke="#8A5A00" stroke-width="8" /><path d="M52-62v36M36-44h34M40-56l24 24M64-56L40-32" stroke="#F28A1E" stroke-width="6" stroke-linecap="round" /></g>`,
  html`<path d="M-60 18q15-50 30 0t30 0t30 0t30 0" fill="none" stroke="#1F7A4D" stroke-width="13" stroke-linecap="round" />`,
  html`<path d="M-22-50V12M22-50V12M-22 44v1M22 44v1" stroke="#C8102E" stroke-width="20" stroke-linecap="round" />`,
];
const paska = (d, w = 26) => html`<g fill="none"><path d=${d} stroke="#8D99A8" stroke-width=${w + 8} /><path d=${d} stroke="#D5DCE4" stroke-width=${w} /></g>`;

export default {
  Scena: () => html`
    <g class="zaber z0"><rect width="1600" height="900" fill="#143352" /><rect y="318" width="1600" height="600" fill="#DCEBF5" /><rect y="270" width="1600" height="54" fill="#FFF" /><path d="M0 324H1600" stroke="#D9A441" stroke-width="14" /><path d="M960 330V900" stroke="#C8102E" stroke-width="18" opacity=".6" /><${Retez} />
      <path d="M700 470H1500M150 702H1600" stroke="#9DB4C8" stroke-width="16" stroke-linecap="round" />
      <g transform="translate(860 470)"><g class="spolu"><g transform="scale(.85)"><${Figurka} cislo="9" tvar="klid" /></g></g></g><g transform="translate(1230 470)"><g class="spolu s2"><g transform="scale(.85)"><${Figurka} cislo="21" tvar="klid" /></g></g></g>
      <g class="tahlo"><path d="M420 702H1260" stroke="#5B6B7D" stroke-width="24" /><path d="M420 698H1260" stroke="#C6D0DC" stroke-width="10" /><rect x="1190" y="672" width="180" height="60" rx="24" fill="#1C2530" stroke="#000" stroke-width="6" /><g transform="translate(1290 702)"><${Ruka} /></g></g>
      ${[[760, 610, -8], [1010, 570, 6], [1130, 630, -4]].map(([x, y, r], i) => html`<g key=${x} transform=${`translate(${x} ${y}) rotate(${r})`}><text class="skrip o" text-anchor="middle" font-size="68" fill="#C8102E" stroke="#FFF" stroke-width="10" paint-order="stroke" style=${{ animationDelay: i * 0.28 + 's' }}>SKŘÍÍÍP</text></g>`)}
      <g transform="translate(520 690) scale(1.65)"><g class="vzdor"><${Figurka} cislo="11" tvar="unava" /></g></g>
      <g transform="translate(416 530)"><g class="cedule"><path d="M0 40V-330" stroke="#7A4A14" stroke-width="22" stroke-linecap="round" /><path d="M0 40V-330" stroke="#C98A45" stroke-width="12" stroke-linecap="round" /><rect x="-210" y="-420" width="420" height="140" rx="12" fill="#FFF" stroke="#C8102E" stroke-width="12" /><text y="-313" text-anchor="middle" font-size="108" fill="#C8102E">STÁVKA</text></g><circle r="24" fill="#0E2238" /></g>
    </g>

    <g class="zaber z1"><${Dilna} />
      <g transform="translate(250 600)"><g class="olej"><path d="M58-150L150-262" stroke="#7A1420" stroke-width="24" stroke-linecap="round" /><path d="M58-150L150-262" stroke="#E5484D" stroke-width="11" stroke-linecap="round" /><path d="M-90 0V-120Q-90-176 0-176T90-120V0z" fill="#C8102E" stroke="#7A1420" stroke-width="7" /><path d="M-90-110Q-160-110-150-50T-90-26" fill="none" stroke="#7A1420" stroke-width="16" /><rect x="-64" y="-108" width="128" height="66" rx="8" fill="#FFF" /><text y="-58" text-anchor="middle" font-size="50" fill="#0E2238">OLEJ</text></g></g>
      ${[0, 1, 2].map(i => html`<path key=${i} class="kapka" d="M430 372q-18 26 0 36q18-10 0-36z" fill="#F2B632" stroke="#8A5A00" stroke-width="5" style=${{ animationDelay: 0.12 + i * 0.16 + 's' }} />`)}
      <g transform="translate(600 584)"><rect x="-90" y="0" width="180" height="30" rx="6" fill="#4A5B78" stroke="#26344A" stroke-width="7" /><g class="skace"><g transform="scale(1.35)"><g class="pred"><${Figurka} cislo="11" tvar="klid" /></g><g class="po"><${Figurka} cislo="11" tvar="krik" /></g></g></g></g>
      <g transform="translate(1000 540) scale(.62)"><g class="kladivo k1"><${Kladivo} /><${Ruka} /></g></g>
      <g transform="translate(1150 520) scale(1.05)"><g class="kladivo k2"><${Kladivo} /><${Ruka} /></g></g>
      <g transform="translate(1270 530) scale(2.1)"><g class="kladivo k3"><g class="hrozi"><${Kladivo} /><g transform="scale(.6)"><${Ruka} /></g></g></g></g>
    </g>

    <g class="zaber z2"><${Dilna} />
      <g class="bublina"><path d="M470 330L560 260Q540 90 700 84Q800 40 900 76Q1130 50 1140 200Q1200 380 1010 404Q880 440 770 406Q640 420 590 350z" fill="#FFF" stroke="#0E2238" stroke-width="9" stroke-linejoin="round" /></g>
      ${NADAVKY.map((n, i) => html`<g key=${i} transform=${`translate(${660 + i % 4 * 132} ${175 + (i >> 2) * 142})`}><g class="slovo" style=${{ animationDelay: 0.25 + i * 0.2 + 's' }}><g class="zuri o" style=${{ animationDelay: -i * 0.13 + 's' }}>${n}</g></g></g>`)}
      <g transform="translate(350 390)"><g class="tata"><${Hlava} zarudla="#EE8468" /></g></g><${Ponk} />
      ${[250, 450].map((x, i) => html`<g key=${x} transform=${`translate(${x} 262)`}><path class="para" d="M0 0q-24-22 0-44t0-44" fill="none" stroke="#FFF" stroke-width="13" stroke-linecap="round" style=${{ animationDelay: -i * 0.4 + 's' }} /></g>`)}
      <g transform="translate(570 585)"><g class="palec"><path d="M-30-20V-92a30 34 0 0 1 60 0V-20z" fill="#E5484D" stroke="#7A1420" stroke-width="7" /><path d="M-58-108l-26-14M0-150v-30M58-108l26-14" stroke="#F2B632" stroke-width="10" stroke-linecap="round" /></g><rect x="-58" y="-46" width="116" height="84" rx="30" fill=${KUZE} stroke=${LINKA} stroke-width="7" /></g>
      <g transform="translate(850 650) rotate(4)"><g transform="translate(130 0)"><${Kladivo} /></g></g>
      <g transform="translate(1160 510)"><g class="leka"><${Dite} svetr="#2F6FB0" vlasy="#7A4A24" /><path d="M-44 0q14-16 28 0M16 0q14-16 28 0" fill="none" stroke="#0E2238" stroke-width="8" stroke-linecap="round" /><circle cy="40" r="13" fill="#7A1420" /><${Dlan} svetr="#2F6FB0" /><${Dlan} svetr="#2F6FB0" s=${-1} /></g></g>
      <g transform="translate(1440 540)"><g class="leka l2"><${Dite} svetr="#C8102E" vlasy="#D9963C" culik /><circle cx="-28" cy="2" r="9" fill="#0E2238" /><circle cx="28" cy="2" r="9" fill="#0E2238" /><path d="M-26 32q26 30 52 0" fill="none" stroke="#7A1420" stroke-width="8" stroke-linecap="round" /><${Dlan} svetr="#C8102E" /><g class="posloucha"><${Dlan} svetr="#C8102E" s=${-1} /></g></g></g>
    </g>

    <g class="zaber z3"><${Dilna} y=${500} />
      <g transform="translate(800 290)"><g class="zare">${Array.from({ length: 12 }, (_, i) => html`<path key=${i} d="M-66-1100L0 0L66-1100z" fill="#F4D998" opacity=".28" transform=${`rotate(${i * 30})`} />`)}</g></g>
      <${Ponk} y=${500} />
      <g transform="translate(800 496) scale(1.45)"><rect x="-70" y="-6" width="140" height="22" rx="5" fill="#4A5B78" stroke="#26344A" stroke-width="5" /><g class="hrdy"><${Figurka} cislo="11" tvar="usmev" />
        ${paska('M-50-160L52-92M50-162L-52-94')}${paska('M-54-66L-14-52', 22)}${paska('M56-86L86-100', 20)}<g transform="translate(20 -238) rotate(24)">${paska('M-26 0H26', 18)}</g><path d="M-30-186L30-178" stroke="#D5DCE4" stroke-width="12" /></g></g>
      <g transform="translate(330 380) scale(-1 1)"><g class="palecnahoru"><path d="M-34-30V-116a30 32 0 0 1 60 0V-30z" fill="#FFF" stroke="#8D99A8" stroke-width="7" /><path d="M-34-96L26-112M-34-70L26-86M-34-44L26-60" stroke="#C5CFDA" stroke-width="6" /><${Ruka} /></g></g>
      <g transform="translate(1210 500)">${[['#3B4757', 14], ['#E6ECF2', 0]].map(([c, w]) => html`<path key=${c} d="M-80-90l-10-66M-112-150l44-12M-24-90l4-104M-46-194h52M36-90l10-60M22-156l48 12M84-90l10-92M72-186l44 8" stroke=${c} stroke-width=${14 + w} stroke-linecap="round" />`)}<path d="M-120-110H120L100 0H-100z" fill="#D9A441" stroke="#8A5A00" stroke-width="7" stroke-linejoin="round" /><text y="-34" text-anchor="middle" font-size="60" fill="#0E2238">ZBYLO</text></g>
      <g transform="translate(1010 484)"><g class="matka"><path d="M-22 0L-11-19H11L22 0L11 19H-11z" fill="#C6D0DC" stroke="#3B4757" stroke-width="6" /><circle r="7" fill="#3B4757" /></g></g>
    </g>`,
  css: `
.r-servis .spolu{animation:servis-jezdi 1.3s ease-in-out infinite alternate;}
.r-servis .s2{animation-delay:-.6s;}
.r-servis .tahlo{animation:servis-tahlo .56s ease-in-out infinite alternate;}
.r-servis .skrip{animation:servis-skrip .84s ease-out infinite both;}
.r-servis .vzdor{animation:servis-vzdor .28s ease-in-out infinite alternate;}
.r-servis .cedule{animation:servis-cedule .45s .55s cubic-bezier(.3,1.5,.5,1) both,servis-mava .7s 1.1s ease-in-out infinite alternate;}
.r-servis .olej{transform-origin:90px 0;animation:servis-olej .75s ease-in-out both;}
.r-servis .kapka{opacity:0;animation:servis-kapka .42s ease-in;}
.r-servis .skace{animation:servis-skok .3s .8s ease-out,servis-skok2 .36s 1.4s ease-out,servis-klepe .09s 1.8s linear infinite alternate;}
.r-servis .pred{animation:servis-pryc .01s 1.4s both;}
.r-servis .po{animation:servis-objev .01s 1.4s both;}
.r-servis .k1{animation:servis-uder .55s .5s ease-in both;}
.r-servis .k2{animation:servis-uder .6s 1.06s ease-in both;}
.r-servis .k3{animation:servis-obr .5s 1.6s cubic-bezier(.3,1.3,.5,1) both;}
.r-servis .hrozi{animation:servis-hrozi .8s 2.1s ease-in-out infinite alternate;}
.r-servis .bublina{transform-origin:470px 330px;animation:servis-roste .35s .05s cubic-bezier(.3,1.4,.5,1) both;}
.r-servis .slovo{animation:servis-slovo .25s cubic-bezier(.3,1.6,.5,1) both;}
.r-servis .zuri{animation:servis-zuri .3s ease-in-out infinite alternate;}
.r-servis .tata{animation:servis-trese .12s linear infinite alternate;}
.r-servis .pusa{animation:servis-pusa .2s ease-in-out infinite alternate;}
.r-servis .para{animation:servis-para .8s ease-out infinite;}
.r-servis .palec{transform-origin:0 -20px;animation:servis-palec .35s ease-in-out infinite alternate;}
.r-servis .leka{animation:servis-leka .5s ease-in-out infinite alternate;}
.r-servis .l2{animation-delay:-.3s;}
.r-servis .posloucha{animation:servis-posloucha 2.8s ease-in-out infinite;}
.r-servis .zare{animation:servis-toc 24s linear infinite;}
.r-servis .hrdy{animation:servis-hrdy 1.5s ease-in-out infinite alternate;}
.r-servis .palecnahoru{animation:servis-prijede .5s .5s cubic-bezier(.3,1.3,.5,1) both;}
.r-servis .matka{animation:servis-matka 1.1s 1s ease-in both;}
@keyframes servis-jezdi{from{transform:translateX(-90px);}to{transform:translateX(90px);}}
@keyframes servis-tahlo{from{transform:translateX(-50px);}to{transform:translateX(60px);}}
@keyframes servis-skrip{0%{opacity:0;transform:scale(.5);}30%,65%{opacity:1;transform:none;}100%{opacity:0;transform:translateY(-34px);}}
@keyframes servis-vzdor{from{transform:rotate(-1deg);}to{transform:rotate(1deg);}}
@keyframes servis-cedule{from{transform:scale(0);}}
@keyframes servis-mava{from{transform:rotate(-4deg);}to{transform:rotate(4deg);}}
@keyframes servis-olej{0%,100%{transform:none;}25%,75%{transform:rotate(16deg);}}
@keyframes servis-kapka{0%{opacity:1;transform:none;}90%{opacity:1;transform:translate(116px,130px);}100%{opacity:0;transform:translate(116px,130px);}}
@keyframes servis-skok{40%{transform:translateY(-26px);}}
@keyframes servis-skok2{40%{transform:translateY(-62px) rotate(5deg);}}
@keyframes servis-klepe{from{transform:translateX(-4px);}to{transform:translateX(4px);}}
@keyframes servis-pryc{from{opacity:1;}to{opacity:0;}}
@keyframes servis-objev{from{opacity:0;}to{opacity:1;}}
@keyframes servis-uder{0%{opacity:0;transform:rotate(30deg);}12%{opacity:1;transform:rotate(58deg);}55%,75%{opacity:1;transform:rotate(-3deg);}99%{opacity:1;transform:rotate(24deg);}100%{opacity:0;transform:rotate(24deg);}}
@keyframes servis-obr{from{transform:translate(260px,240px) rotate(0);}to{transform:rotate(42deg);}}
@keyframes servis-hrozi{to{transform:rotate(6deg);}}
@keyframes servis-roste{from{transform:scale(0);}}
@keyframes servis-slovo{from{transform:scale(0) rotate(-60deg);}}
@keyframes servis-zuri{from{transform:rotate(-7deg) scale(.95);}to{transform:rotate(7deg) scale(1.08);}}
@keyframes servis-trese{from{transform:translateX(-4px) rotate(-1deg);}to{transform:translateX(4px) rotate(1deg);}}
@keyframes servis-pusa{from{transform:scaleY(.6);}to{transform:scaleY(1.15);}}
@keyframes servis-para{0%{opacity:0;transform:translateY(20px);}40%{opacity:.9;}100%{opacity:0;transform:translateY(-50px);}}
@keyframes servis-palec{from{transform:scale(1);}to{transform:scale(1.25);}}
@keyframes servis-leka{to{transform:translateY(9px);}}
@keyframes servis-posloucha{0%,40%,100%{transform:none;}52%,88%{transform:translate(-34px,46px);}}
@keyframes servis-toc{to{transform:rotate(360deg);}}
@keyframes servis-hrdy{from{transform:rotate(-9deg);}to{transform:rotate(-6deg);}}
@keyframes servis-prijede{from{transform:translateX(620px);}}
@keyframes servis-matka{0%{opacity:0;transform:translate(-120px,-210px);}10%{opacity:1;}45%{transform:translate(-50px,0) rotate(200deg);}60%{transform:translate(-26px,-46px) rotate(280deg);}75%,100%{opacity:1;transform:rotate(360deg);}}
`,
};
