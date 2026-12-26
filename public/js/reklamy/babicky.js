// Půjčovna babiček: nejlepší obrana je třetí porce knedlíků. Po ní se soupeř nehne.
import { html } from '../lib.js';
import { Figurka, Puk, Retez, Stromek } from './kulisy.js';

const O = '#3A2140';
// Babička s naběračkou, počátek u nohou, výška asi 330. Naběračka je vlevo.
const Babicka = ({ brusle }) => html`<g stroke=${O} stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-34-20V-4M34-20V-4" stroke-width="26" />${brusle ? html`<path d="M-66 12H-12M10 12H64" stroke="#8FA4B8" stroke-width="9" />` : null}
  <path d="M-92-14Q-100-140-50-196H50Q100-140 92-14z" fill="#7B4A9E" /><path d="M-54-18Q-60-110-32-160H32Q60-110 54-18z" fill="#FFF" /><path d="M-22-78H22V-48H-22z" fill="#F6D5DD" />
  <g class="ba-nabera"><path d="M-54-172L-100-128" stroke-width="38" /><path d="M-54-172L-100-128" stroke="#7B4A9E" stroke-width="25" /><path d="M-86-104L-134-214" stroke="#8FA4B8" stroke-width="13" /><path d="M-172-222H-104Q-108-180-138-180T-172-222z" fill="#C9D6E2" /><circle cx="-104" cy="-126" r="16" fill="#F3C5A3" /></g>
  <path d="M54-172L88-116L50-92" fill="none" stroke-width="38" /><path d="M54-172L88-116L50-92" fill="none" stroke="#7B4A9E" stroke-width="25" />
  <circle cy="-312" r="27" fill="#E3E8EE" /><circle cy="-244" r="54" fill="#E3E8EE" /><path d="M-44-240Q-40-282 0-282T44-240Q44-196 0-194T-44-240z" fill="#F3C5A3" />
  <circle cx="-19" cy="-242" r="16" fill="#FFF" /><circle cx="19" cy="-242" r="16" fill="#FFF" /><path d="M-3-242H3M-18-240v1M18-240v1" /><path d="M-16-214q16 14 32 0" fill="none" stroke="#7A1420" /><circle cx="-34" cy="-220" r="7" fill="#EE9C9C" stroke="none" /><circle cx="34" cy="-220" r="7" fill="#EE9C9C" stroke="none" /></g>`;
const Knedlik = () => html`<g stroke="#A8895A" stroke-width="6"><circle r="30" fill="#FFF6DF" /><path d="M-12-8v1M10-12v1M4 10v1" stroke-linecap="round" /></g>`;
// Soupeř s břichem. Třída řídí, jestli teprve roste, nebo už jen oddychuje.
const Soupere = ({ cislo, trida }) => html`<g><${Figurka} dres="#2F6FB0" tvar="unava" /><g class=${trida}><ellipse cy="-108" rx="54" ry="44" fill="#2F6FB0" stroke="#17375C" stroke-width="3" /><text y="-92" text-anchor="middle" font-size="44" fill="#FFF">${cislo}</text></g></g>`;
const Led = () => html`<g><rect width="1600" height="900" fill="#143352" /><rect y="340" width="1600" height="560" fill="#DCEBF5" /><rect y="326" width="1600" height="74" fill="#FFF" /><path d="M0 326H1600" stroke="#C8102E" stroke-width="16" /><path d="M0 400H1600" stroke="#E0B93A" stroke-width="14" /></g>`;

export default {
  Scena: () => html`
    <g class="zaber z0"><${Led} /><${Retez} />
      ${[[470, 0], [600, 0.35], [730, 0.7]].map(([y, d], i) => html`<g key=${i} transform=${`translate(0 ${y})`}><g class="ba-sviha" style=${{ animationDelay: -d + 's' }}><path d="M-420-150H-110M-360-90H-120M-460-40H-130" stroke="#FFF" stroke-width="12" stroke-linecap="round" /><g transform="rotate(12) scale(1.05)"><${Figurka} dres="#2F6FB0" cislo=${7 + i} tvar="krik" /></g></g></g>`)}
      <g transform="translate(1010 735) scale(1.75)"><g class="ba-prijede"><g class="ba-vlaje"><${Babicka} brusle /></g></g></g>
    </g>

    <g class="zaber z1"><${Led} />
      <g transform="translate(520 715) scale(1.75)"><${Soupere} cislo="7" trida="ba-roste" /></g>
      <g transform="translate(1130 725) scale(1.7)"><${Babicka} brusle /></g>
      ${[0, 1, 2].map(i => html`<g key=${i} transform="translate(895 350)"><g class="ba-let" style=${{ animationDelay: 0.3 + i * 0.7 + 's' }}><${Knedlik} /></g></g>`)}
      <g transform="translate(200 300)"><rect x="-130" y="-120" width="260" height="280" rx="18" fill="#071120" stroke="#D9A441" stroke-width="8" /><text y="-52" text-anchor="middle" font-size="58" fill="#D9A441">PORCE</text>${[0, 1, 2, 3].map(n => html`<text key=${n} class=${'ba-porce' + (n === 3 ? ' ba-treti' : '')} y="124" text-anchor="middle" font-size="190" fill="#FFF" style=${{ animationDelay: n ? n * 0.7 - 0.05 + 's' : '0s' }}>${n}</text>`)}</g>
    </g>

    <g class="zaber z2"><${Led} />
      ${[0, 1, 2, 3, 4].map(i => html`<g key=${i} transform=${`translate(${190 + i * 235} 560) rotate(${[-7, 5, -4, 8, -6][i]})`}><${Soupere} cislo=${[7, 8, 9, 4, 5][i]} trida="ba-syty" /><text class="ba-hek" x="56" y="-250" font-size="64" fill="#FFF" style=${{ animationDelay: -i * 0.5 + 's' }}>FUU</text></g>`)}
      <path d="M1370 740V470H1560V740" fill="#FFF" fill-opacity=".5" stroke="#C8102E" stroke-width="18" /><path d="M1410 480V735M1450 480V735M1490 480V735M1530 480V735M1380 530H1552M1380 590H1552M1380 650H1552" stroke="#7E9BB5" stroke-width="4" /><circle class="ba-lampa" cx="1465" cy="425" r="32" fill="#FF2A3C" stroke="#7A0E1C" stroke-width="7" />
      <g class="ba-tlaci"><g transform="translate(0 738) scale(1.05)"><g class="ba-vlaje"><${Babicka} /></g></g></g><g class="ba-puk"><g transform="translate(0 715) scale(1.3)"><${Puk} /></g></g>
    </g>

    <g class="zaber z3"><rect width="1600" height="900" fill="#F1DDB4" /><rect y="500" width="1600" height="400" fill="#A8703C" /><${Retez} />
      <g transform="translate(180 540) scale(1.1)"><${Stromek} /></g>
      <path d="M500 540V280Q500 200 580 200H740Q820 200 820 280V540z" fill="#23765A" stroke=${O} stroke-width="9" /><g transform="translate(660 560) scale(1.12)"><${Babicka} /></g><path d="M470 560V420Q470 390 500 390T540 420V560zM780 560V420Q780 390 815 390T850 420V560z" fill="#2E9470" stroke=${O} stroke-width="9" />
      <g transform="translate(930 170)"><circle r="70" fill="#FFF" stroke=${O} stroke-width="9" /><path d="M0 0V-50M0 0L30 18" stroke=${O} stroke-width="10" stroke-linecap="round" /></g>
      <g transform="translate(1240 340)"><path d="M-30-140L-90-225M30-140L90-225M-110 130L-140 190M110 130L140 190" fill="none" stroke=${O} stroke-width="12" stroke-linecap="round" /><rect x="-190" y="-140" width="380" height="270" rx="26" fill="#6B4423" stroke=${O} stroke-width="9" /><rect x="-160" y="-112" width="320" height="214" rx="20" fill="#BFE3F5" /><g class="ba-serial"><circle cx="-54" cy="0" r="46" fill="#F3C5A3" stroke=${O} stroke-width="6" /><circle cx="54" cy="0" r="46" fill="#F3C5A3" stroke=${O} stroke-width="6" /><path d="M-98-10Q-90-64-40-46M98-10Q90-64 40-46" stroke="#6B2E17" stroke-width="20" fill="none" stroke-linecap="round" /><path d="M-30-4v1M30-4v1" stroke=${O} stroke-width="11" stroke-linecap="round" /></g><path class="ba-srdce o" d="M0-46C-34-74-20-98 0-84C20-98 34-74 0-46z" fill="#C8102E" /></g>
    </g>`,
  css: `
.r-babicky .ba-sviha{animation:babicky-sviha 1.05s linear infinite;}
.r-babicky .ba-prijede{animation:babicky-prijede 1.5s .4s cubic-bezier(.2,.7,.3,1) both;}
.r-babicky .ba-vlaje{animation:babicky-vlaje 1.2s ease-in-out infinite;}
.r-babicky .z1 .ba-nabera{transform-origin:-54px -172px;animation:babicky-hod .7s 3 ease-in-out;}
.r-babicky .ba-let{opacity:0;animation:babicky-let .5s linear;}
.r-babicky .ba-roste{transform-origin:0 -108px;animation:babicky-roste 2.5s forwards;}
.r-babicky .ba-syty{transform-origin:0 -108px;animation:babicky-syty 1.8s ease-in-out infinite;}
.r-babicky .ba-hek{opacity:0;animation:babicky-hek 2.4s infinite;}
.r-babicky .ba-porce{opacity:0;animation:babicky-porce .7s steps(1);}
.r-babicky .ba-treti{animation:babicky-porce .7s steps(1) forwards;}
.r-babicky .ba-tlaci{animation:babicky-tlaci 2.1s linear both;}
.r-babicky .ba-puk{animation:babicky-puk 2.3s linear both;}
.r-babicky .ba-lampa{opacity:.25;animation:babicky-lampa .4s 2.2s infinite alternate;}
.r-babicky .ba-serial{animation:babicky-vlaje 2s ease-in-out infinite;}
.r-babicky .ba-srdce{animation:babicky-tluce .7s ease-in-out infinite alternate;}
@keyframes babicky-sviha{from{transform:translateX(-300px);}to{transform:translateX(2200px);}}
@keyframes babicky-prijede{from{transform:translateX(560px);}}
@keyframes babicky-vlaje{0%,100%{transform:rotate(-2.5deg);}50%{transform:rotate(2.5deg);}}
@keyframes babicky-hod{0%,100%{transform:none;}35%{transform:rotate(22deg);}55%{transform:rotate(-20deg);}}
@keyframes babicky-let{0%{opacity:1;transform:none;}50%{opacity:1;transform:translate(-190px,-130px) rotate(-120deg);}95%{opacity:1;transform:translate(-375px,20px) rotate(-240deg) scale(.7);}100%{opacity:0;transform:translate(-375px,20px) scale(.4);}}
@keyframes babicky-roste{0%,30%{transform:scale(.95);}35%{transform:scale(1.5,1.3);}39%,58%{transform:scale(1.35,1.2);}63%{transform:scale(1.95,1.6);}67%,86%{transform:scale(1.75,1.45);}92%{transform:scale(2.45,1.8);}100%{transform:scale(2.2,1.65);}}
@keyframes babicky-syty{0%,100%{transform:scale(1.95,1.6);}50%{transform:scale(2.12,1.72);}}
@keyframes babicky-hek{0%{opacity:0;transform:none;}25%{opacity:1;}70%,100%{opacity:0;transform:translate(26px,-50px);}}
@keyframes babicky-porce{0%,100%{opacity:1;}}
@keyframes babicky-tlaci{from{transform:translateX(-130px);}to{transform:translateX(1130px);}}
@keyframes babicky-puk{0%{transform:translateX(20px);}91%{transform:translateX(1280px);}100%{transform:translateX(1465px);}}
@keyframes babicky-lampa{to{opacity:1;}}
@keyframes babicky-tluce{to{transform:scale(1.25);}}
`,
};
