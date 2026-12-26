// Rolba Obývačka: uklidí drobky, svařák i strýce. V bytě je pak led a mínus osm.
import { html } from '../lib.js';
import { Figurka, Retez, Snih, Stromek } from './kulisy.js';

const O = '#4A2B18', TMA = '#0E2238';
// Strýc spí na zádech, hlava vlevo. Počátek dole uprostřed, délka asi 480.
const Stryc = () => html`<g stroke=${O} stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
  <path d="M90-34H214" stroke-width="62" /><path d="M90-34H214" stroke="#4A5B78" stroke-width="48" /><path d="M222-20V-76Q222-92 242-92T262-76V-20z" fill="#C8102E" /><path d="M224-72H260" stroke="#FFF" stroke-width="9" /><circle cx="243" cy="-86" r="9" fill="#F3C5A3" stroke-width="4" />
  <g class="ro-bricho"><path d="M-120 0Q-140-96-40-140Q70-160 112-60Q120-20 108 0z" fill="#E0A92E" /><path d="M-70-108Q-60-50-72 0M0-146V0M66-120Q56-50 70 0M-126-50H112" stroke="#A8261E" stroke-width="9" fill="none" /></g><path d="M-90-72L-20-60" stroke-width="42" /><path d="M-90-72L-20-60" stroke="#E0A92E" stroke-width="29" /><circle cx="-4" cy="-60" r="20" fill="#F3C5A3" />
  <circle cx="-180" cy="-60" r="60" fill="#F3C5A3" /><path d="M-226-98L-262-118L-234-70L-268-52L-230-36L-250-4L-212-10" fill="#6B4423" /><path d="M-190-96q-12 8-10 20M-160-100q-10 8-8 20" fill="none" /><circle cx="-150" cy="-94" r="16" fill="#E58A7A" /><path d="M-150-66Q-130-60-120-40" stroke="#6B4423" stroke-width="16" fill="none" /><ellipse cx="-140" cy="-34" rx="11" ry="14" fill="#7A1420" /></g>`;
// Rolba míří doprava, počátek dole uprostřed, délka asi 540.
const Rolba = () => html`<g stroke=${TMA} stroke-width="8" stroke-linejoin="round" stroke-linecap="round"><g transform="translate(-70 -120) scale(.95)" stroke-width="0"><${Figurka} dres="#2F6FB0" tvar="usmev" /></g><path d="M-16-260L30-200" stroke-width="10" /><path d="M-40-272L10-246" stroke-width="14" />
  <path d="M-250-170H40V-60H-250z" fill="#C8102E" /><path d="M40-60V-250H200L262-170V-60z" fill="#F7FAFD" /><path d="M74-250L112-306H170L200-250" fill="#EAF4FB" /><path d="M44-120H258" stroke="#D9A441" stroke-width="12" /><text x="-105" y="-112" text-anchor="middle" font-size="58" fill="#FFF" stroke="none">OBÝVAČKA</text><circle cx="236" cy="-146" r="15" fill="#F4D13A" />
  <path d="M-320-90H-250V-14H-330z" fill="#8896A8" />${[-150, 150].map(x => html`<g key=${x} transform=${`translate(${x} -48)`}><g class="ro-kolo"><circle r="50" fill="#1A2028" /><circle r="22" fill="#C9D6E2" /><path d="M0-22V22M-22 0H22" /></g></g>`)}</g>`;
const Byt = ({ zima, okno = true }) => html`<g><rect width="1600" height="900" fill=${zima ? '#A9CBE0' : '#E9C9A0'} /><path d=${Array.from({ length: 14 }, (_, i) => `M${60 + i * 120} 0V520`).join('')} stroke=${zima ? '#B9D7E8' : '#F1D8B4'} stroke-width="40" /><rect y="510" width="1600" height="390" fill=${zima ? '#D5ECF8' : '#A8703C'} /><path d="M0 510H1600" stroke="#FFF" stroke-width="20" /><${Retez} />
  ${okno ? html`<g transform="translate(1330 200)"><rect x="-130" y="-110" width="260" height="230" fill="#143352" stroke="#FFF" stroke-width="18" /><path d="M0-110V120M-130 5H130" stroke="#FFF" stroke-width="12" /></g>` : null}</g>`;
const Teplomer = ({ x, y }) => html`<g transform=${`translate(${x} ${y})`}><rect x="-125" y="-80" width="250" height="160" rx="20" fill="#071120" stroke="#D9A441" stroke-width="8" /><text y="38" text-anchor="middle" font-size="110" fill="#7FB8FF">−8 °C</text></g>`;
const Cepice = ({ barva }) => html`<g transform="translate(0 -212)" stroke=${TMA} stroke-width="4"><path d="M-44-4C-46-66 46-66 44-4z" fill=${barva} /><rect x="-48" y="-14" width="96" height="20" rx="10" fill="#FFF" /><circle cy="-56" r="13" fill="#FFF" /></g>`;
const Zzz = () => [0, 1, 2].map(i => html`<text key=${i} class="ro-zzz" font-size=${60 + i * 16} fill="#FFF" stroke=${O} stroke-width="4" style=${{ animationDelay: i * 0.55 + 's' }}>Z</text>`);

export default {
  Scena: () => html`
    <g class="zaber z0"><${Byt} /><g transform="translate(180 540)"><${Stromek} /></g><ellipse cx="800" cy="650" rx="660" ry="84" fill="#A3193A" stroke="#5E0C1E" stroke-width="8" /><ellipse cx="800" cy="650" rx="580" ry="62" fill="none" stroke="#F4D998" stroke-width="7" />
      <g fill="#F2CE8B" stroke="#8A5A24" stroke-width="4">${[[330, 640], [380, 670], [420, 630], [450, 680], [310, 680], [500, 650], [360, 620]].map(([x, y], i) => html`<path key=${i} d=${`M${x} ${y}l16-12 14 10-4 14-20 2z`} />`)}</g>
      <g transform="translate(1345 640)"><ellipse class="ro-louze o" cx="-40" cy="18" rx="130" ry="26" fill="#6E1030" /><g transform="rotate(-78)" stroke=${TMA} stroke-width="7"><path d="M34-60Q74-60 70-30T34-6" fill="none" stroke-width="12" /><path d="M-34-74H36V10H-34z" fill="#FFF" /></g></g>
      <g transform="translate(860 700) scale(1.35)"><${Stryc} /></g><g transform="translate(690 480)"><${Zzz} /></g>
      ${[[400, 540, 'DROBKY', 0.2], [1345, 510, 'SVAŘÁK', 0.8], [880, 460, 'STRÝC', 1.4]].map(([x, y, t, d]) => html`<g key=${t} transform=${`translate(${x} ${y})`}><g class="ro-cedule" style=${{ animationDelay: d + 's' }}><path d="M-120-100H120V-14H26L0 28L-26-14H-120z" fill="#FFF" stroke="#C8102E" stroke-width="8" stroke-linejoin="round" /><text y="-32" text-anchor="middle" font-size="68" fill="#C8102E">${t}</text></g></g>`)}
    </g>

    <g class="zaber z1"><${Byt} /><g transform="translate(180 540)"><${Stromek} /></g><ellipse cx="800" cy="650" rx="660" ry="84" fill="#A3193A" stroke="#5E0C1E" stroke-width="8" /><ellipse cx="800" cy="650" rx="580" ry="62" fill="none" stroke="#F4D998" stroke-width="7" />
      <g transform="translate(860 725) scale(1.2)"><${Stryc} /></g>
      <g class="ro-jede"><path d="M-2700 520H-330V900H-2700z" fill="#CDEBFA" fill-opacity=".78" /><path d=${Array.from({ length: 12 }, (_, i) => `M${-2560 + i * 190} ${600 + i % 3 * 50}l90-34`).join('')} stroke="#FFF" stroke-width="12" stroke-linecap="round" /><g transform="translate(0 738) scale(1.35)"><g class="ro-hrbol"><${Rolba} /></g></g></g>
    </g>

    <g class="zaber z2"><${Byt} zima /><g transform="translate(180 600)"><${Stromek} /></g><path d="M110 380l14 60 14-60zM160 440l14 60 14-60zM220 480l12 50 14-50z" fill="#EAF8FF" /><path d="M1190 330l14 60 16-60zM1260 330l12 40 14-40zM1330 330l16 70 16-70zM1410 330l12 46 14-46z" fill="#EAF8FF" stroke="#7FB8E6" stroke-width="4" /><${Teplomer} x=${800} y=${190} />
      ${[[560, '#2F6FB0', '#E0A92E'], [800, '#23765A', '#C8102E'], [1040, '#7B4A9E', '#2F6FB0']].map(([x, d, c], i) => html`<g key=${x} transform=${`translate(${x} 660) scale(1.15)`}><g class="ro-drkota" style=${{ animationDelay: -i * 0.03 + 's' }}><${Figurka} dres=${d} tvar="klid" /><${Cepice} barva=${c} /></g><circle class="ro-dech" cx="40" cy="-190" r="17" fill="#FFF" style=${{ animationDelay: -i * 0.6 + 's' }} /></g>`)}
      <rect x="440" y="520" width="720" height="38" rx="8" fill="#FFF" stroke="#7FB8E6" stroke-width="7" /><path d="M500 558V680M1100 558V680" stroke="#7FB8E6" stroke-width="20" /><path d="M470 558l12 40 12-40zM640 558l12 54 14-54zM930 558l12 44 12-44z" fill="#EAF8FF" />
      <g transform="translate(680 520)"><path d="M-56-24H56Q50 0 0 0T-56-24z" fill="#C9D6E2" stroke=${TMA} stroke-width="6" /></g>
      <g class="ro-brusli"><g transform="translate(0 735) rotate(9) scale(1.3)"><${Figurka} tvar="krik" /><${Cepice} barva="#1F7A4D" /></g></g>
    </g>

    <g class="zaber z3"><${Byt} zima okno=${false} /><g transform="translate(800 520)"><g class="ro-kostka"><rect x="-330" y="-270" width="660" height="270" rx="20" fill="#EAF8FF" stroke="#3D9CC4" stroke-width="9" /><g transform="translate(10 -40) scale(1.05)"><${Stryc} /></g><rect x="-330" y="-270" width="660" height="270" rx="20" fill="#9FD4F0" opacity=".45" /><path d="M-290-220L-200-244M-290-180L-250-192M200-40L290-70" stroke="#FFF" stroke-width="14" stroke-linecap="round" /></g></g>
      <g transform="translate(290 560) scale(1.3)"><${Figurka} dres="#2F6FB0" tvar="klid" /><${Cepice} barva="#C8102E" /><g transform="translate(78 -130)"><path d="M-6 0L-22 44" stroke=${TMA} stroke-width="20" stroke-linecap="round" /><path d="M-30-22H34L52-30V18L34 10H-30Q-44-6-30-22z" fill="#E58AA8" stroke=${TMA} stroke-width="6" stroke-linejoin="round" /></g></g>
      ${[0, 1, 2].map(i => html`<g key=${i} transform=${`translate(470 ${372 + i * 20})`}><path class="ro-fen" d="M0 0q10-12 20 0t20 0" fill="none" stroke="#EE7F22" stroke-width="8" stroke-linecap="round" style=${{ animationDelay: -i * 0.2 + 's' }} /></g>`)}
      <g transform="translate(1330 330)"><rect x="-135" y="-140" width="270" height="280" rx="16" fill="#FFF" stroke=${TMA} stroke-width="8" /><path d="M-135-60V-124q0-16 16-16H119q16 0 16 16V-60z" fill="#23765A" stroke=${TMA} stroke-width="8" /><text y="-78" text-anchor="middle" font-size="62" fill="#FFF">DUBEN</text><text y="94" text-anchor="middle" font-size="160" fill=${TMA}>17</text></g><${Snih} kolik=${16} />
    </g>`,
  css: `
.r-rolba .ro-bricho{transform-origin:0 0;animation:rolba-bricho 1.5s ease-in-out infinite;}
.r-rolba .ro-zzz{opacity:0;animation:rolba-zzz 1.7s linear infinite;}
.r-rolba .ro-cedule{animation:rolba-pop .35s cubic-bezier(.3,1.6,.5,1) both;}
.r-rolba .ro-louze{animation:rolba-louze 2.4s ease-out both;}
.r-rolba .ro-jede{animation:rolba-jede 2.5s linear both;}
.r-rolba .ro-hrbol{animation:rolba-hrbol 2.5s linear both;}
.r-rolba .ro-kolo{animation:rolba-kolo .7s linear infinite;}
.r-rolba .ro-drkota{animation:rolba-drkota .1s linear infinite alternate;}
.r-rolba .ro-dech{opacity:0;animation:rolba-dech 1.8s ease-out infinite;}
.r-rolba .ro-brusli{animation:rolba-brusli 2.3s .3s linear infinite both;}
.r-rolba .z3 .ro-kostka{animation:rolba-drkota .12s linear infinite alternate;}
.r-rolba .ro-fen{animation:rolba-fen .6s linear infinite;}
@keyframes rolba-bricho{50%{transform:scale(1.03,1.12);}}
@keyframes rolba-zzz{0%{opacity:0;transform:none;}20%{opacity:1;}100%{opacity:0;transform:translate(-110px,-190px) rotate(-14deg);}}
@keyframes rolba-pop{from{opacity:0;transform:translateY(-50px) scale(.4);}}
@keyframes rolba-louze{from{transform:scale(.3);}}
@keyframes rolba-jede{from{transform:translateX(-380px);}to{transform:translateX(2100px);}}
@keyframes rolba-hrbol{0%,34%{transform:none;}42%{transform:translateY(-46px) rotate(-9deg);}52%{transform:translateY(-52px);}62%{transform:translateY(-30px) rotate(9deg);}68%,100%{transform:none;}}
@keyframes rolba-kolo{to{transform:rotate(360deg);}}
@keyframes rolba-drkota{from{transform:translateX(-2px);}to{transform:translateX(2px);}}
@keyframes rolba-dech{0%{opacity:0;transform:scale(.4);}30%{opacity:.9;}100%{opacity:0;transform:translate(30px,-30px) scale(1.3);}}
@keyframes rolba-brusli{from{transform:translateX(-200px);}to{transform:translateX(1850px);}}
@keyframes rolba-fen{0%{opacity:0;transform:translateX(-14px);}40%{opacity:1;}100%{opacity:0;transform:translateX(26px);}}
`,
};
