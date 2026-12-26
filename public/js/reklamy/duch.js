// Neviditelný puk Duch: slavnostní odhalení ničeho, tři góly odnikud a reklamace, kterou nejde podat.
import { html } from '../lib.js';
import { Figurka, Retez } from './kulisy.js';

const TMA = '#0E2238', ZL = '#D9A441';
const Polstar = () => html`<g stroke=${TMA} stroke-width="8" stroke-linejoin="round"><path d="M-170 60H170L200 340H-200z" fill="#F7FAFD" /><path d="M-190 10Q0-34 190 10Q214 40 190 72Q0 98-190 72Q-214 40-190 10z" fill="#A3193A" /><path d="M-130 22Q0-6 130 22" fill="none" stroke="#D8506E" /><circle cx="-198" cy="40" r="15" fill=${ZL} /><circle cx="198" cy="40" r="15" fill=${ZL} />
  <rect x="-140" y="130" width="280" height="92" rx="10" fill=${ZL} /><text y="194" text-anchor="middle" font-size="58" fill=${TMA} stroke="none">PUK DUCH</text></g>`;
const Lupa = () => html`<g stroke-linecap="round"><path d="M44 44L104 104" stroke="#6B4423" stroke-width="26" /><circle r="60" fill="#CDEBFA" fill-opacity=".55" stroke=${TMA} stroke-width="14" /><path d="M-32-18Q-22-38 0-40" stroke="#FFF" stroke-width="9" fill="none" /></g>`;
const Otaznik = ({ x, y, i }) => html`<g transform=${`translate(${x} ${y})`}><text class="du-otaz" text-anchor="middle" font-size="150" fill="#F4D998" stroke=${TMA} stroke-width="6" style=${{ animationDelay: 0.6 + i * 0.7 + 's' }}>?</text></g>`;

export default {
  Scena: () => html`
    <g class="zaber z0"><rect width="1600" height="900" fill="#2C1E4A" /><path d="M0 660H1600V900H0z" fill="#4A3575" /><path d="M640 0H960L1210 700H390z" fill="#FFF4C8" opacity=".25" /><${Retez} />
      <g transform="translate(270 730) scale(1.35)"><g class="du-tlesk"><${Figurka} cislo="9" tvar="krik" /></g></g><g transform="translate(1330 730) scale(-1.35 1.35)"><g class="du-tlesk"><${Figurka} dres="#2F6FB0" tvar="krik" /></g></g>
      <g transform="translate(800 410)"><${Polstar} />
        ${[0, 1, 2, 3, 4].map(i => html`<g key=${i} transform=${`translate(${-130 + i * 65} ${-60 - i % 2 * 60})`}><path class="du-jiskra" d="M0-30L7-7L30 0L7 7L0 30L-7 7L-30 0L-7-7z" fill="#F4D998" style=${{ animationDelay: 0.9 + i * 0.13 + 's' }} /></g>`)}
        <g class="du-latka"><path d="M-240 96Q-190-30-110-50Q0-150 110-50Q190-30 240 96Q200 120 170 92Q130 126 90 94Q46 130 0 96Q-46 130-90 94Q-130 126-170 92Q-200 120-240 96z" fill="#C8102E" stroke=${TMA} stroke-width="8" stroke-linejoin="round" /><path d="M-96-20Q-130 30-134 76M0-80V70M96-20Q130 30 134 76" stroke="#8E0A20" stroke-width="8" fill="none" /></g></g>
    </g>

    <g class="zaber z1"><rect width="1600" height="900" fill="#143352" /><rect y="360" width="1600" height="540" fill="#DCEBF5" /><path d="M0 360H1600" stroke="#C8102E" stroke-width="16" />
      <path d="M470 660V190H1130V660" fill="#FFF" fill-opacity=".25" stroke="#C8102E" stroke-width="24" stroke-linejoin="round" /><path d=${Array.from({ length: 10 }, (_, i) => `M${530 + i * 60} 202V655`).join('') + Array.from({ length: 7 }, (_, i) => `M482 ${262 + i * 60}H1118`).join('')} stroke="#7E9BB5" stroke-width="4" />
      ${[[580, 330], [1020, 400], [612, 540]].map(([x, y], i) => html`<g key=${i} transform=${`translate(${x} ${y})`}><g class="du-rana" style=${{ animationDelay: 0.4 + i * 0.7 + 's' }}><circle r="72" fill="#0E2238" opacity=".2" /><path d="M-72 0a72 72 0 1 0 144 0a72 72 0 1 0-144 0M-44 0a44 44 0 1 0 88 0a44 44 0 1 0-88 0M-18 0a18 18 0 1 0 36 0a18 18 0 1 0-36 0" fill="none" stroke="#C8102E" stroke-width="8" /></g></g>`)}
      <g transform="translate(800 700) scale(1.6)"><g class="du-brani"><${Figurka} cislo="1" tvar="unava" /></g></g>
      <g transform="translate(250 720) scale(1.4)"><g class="du-hleda"><${Figurka} dres="#1B222C" tvar="klid" /></g></g><${Otaznik} x=${250} y=${330} i=${0} /><${Otaznik} x=${800} y=${170} i=${1} />
      <g transform="translate(1370 330)"><rect x="-130" y="-140" width="260" height="290" rx="20" fill="#071120" stroke=${ZL} stroke-width="8" /><text y="-72" text-anchor="middle" font-size="54" fill=${ZL}>GÓLY</text>${[0, 1, 2, 3].map(n => html`<text key=${n} class=${'du-cislo' + (n === 3 ? ' du-posledni' : '')} y="112" text-anchor="middle" font-size="200" fill="#FFF" style=${{ animationDelay: n ? 0.4 + (n - 1) * 0.7 + 's' : '0s', animationDuration: n ? '.7s' : '.4s' }}>${n}</text>`)}</g>
    </g>

    <g class="zaber z2"><rect width="1600" height="900" fill="#5B3F8F" /><path d="M0 610H1600V900H0z" fill="#3E2A66" /><${Retez} />
      <g stroke=${TMA} stroke-width="9" stroke-linejoin="round"><path d="M330 330L230 170H1370L1270 330z" fill="#8E6BC4" /><rect x="330" y="330" width="940" height="360" rx="16" fill=${ZL} /><rect x="372" y="366" width="856" height="200" rx="14" fill="#F7E6BE" /><text x="800" y="654" text-anchor="middle" font-size="80" fill=${TMA} stroke="none">OBSAHUJE 3 KUSY</text></g>
      ${[['TADY', 520], ['TADY', 800], ['ASI TU', 1080]].map(([t, x], i) => html`<g key=${x} transform=${`translate(${x} 470)`}><ellipse cy="24" rx="104" ry="46" fill="#D9BF86" stroke="#8A6A2A" stroke-width="7" stroke-dasharray="20 14" />
        <g class="du-cedule" style=${{ animationDelay: 0.3 + i * 0.65 + 's' }}><g class=${i === 2 ? 'du-vaha' : ''}><path d="M-110-260H110V-160H34L0-92L-34-160H-110z" fill="#FFF" stroke="#C8102E" stroke-width="9" stroke-linejoin="round" /><text y="-184" text-anchor="middle" font-size="76" fill="#C8102E">${t}</text></g></g></g>`)}
    </g>

    <g class="zaber z3"><rect width="1600" height="900" fill="#2C1E4A" /><rect x="380" y="60" width="840" height="100" rx="14" fill="#C8102E" stroke="#FFF" stroke-width="8" /><text x="800" y="138" text-anchor="middle" font-size="84" fill="#FFF">REKLAMACE</text>
      <g transform="translate(1040 580) scale(1.3)"><${Figurka} dres="#4A5B78" tvar="klid" /></g><rect x="700" y="430" width="600" height="400" fill="#A8703C" stroke=${TMA} stroke-width="8" /><rect x="670" y="410" width="660" height="40" rx="10" fill="#D9A441" stroke=${TMA} stroke-width="8" />
      <g transform="translate(470 600) scale(1.3)"><${Figurka} cislo="9" tvar="krik" /></g><g transform="translate(400 235)"><g class="du-tady"><path d="M-150-54H110V40H40L62 74L0 40H-150z" fill="#FFF" stroke=${TMA} stroke-width="7" stroke-linejoin="round" /><text x="-20" y="18" text-anchor="middle" font-size="66" fill=${TMA}>TADY JE!</text></g></g>
      <ellipse cx="800" cy="396" rx="62" ry="24" fill="none" stroke="#FFF" stroke-width="6" stroke-dasharray="14 12" /><g transform="translate(800 345)"><g class="du-lupa"><${Lupa} /></g></g>
    </g>`,
  css: `
.r-duch .du-latka{animation:duch-latka 1s .55s cubic-bezier(.5,0,.6,1) both;}
.r-duch .du-tlesk{animation:duch-tlesk .3s 1.1s ease-in-out infinite alternate;}
.r-duch .du-jiskra{opacity:0;animation:duch-jiskra 1.1s infinite;}
.r-duch .du-rana{opacity:0;animation:duch-rana .7s cubic-bezier(.2,1.6,.4,1) forwards;}
.r-duch .du-brani{animation:duch-brani 1.4s ease-in-out infinite;}
.r-duch .du-hleda{animation:duch-hleda .9s steps(1) infinite;}
.r-duch .du-otaz{opacity:0;animation:duch-pop .4s cubic-bezier(.3,1.6,.5,1) forwards;}
.r-duch .du-cislo{opacity:0;animation:duch-cislo .7s steps(1);}
.r-duch .du-posledni{animation:duch-cislo .7s steps(1) forwards;}
.r-duch .du-cedule{opacity:0;animation:duch-pop .4s cubic-bezier(.3,1.6,.5,1) forwards;}
.r-duch .du-vaha{animation:duch-vaha .8s 1.9s ease-in-out infinite;}
.r-duch .du-tady{animation:duch-tlesk .45s ease-in-out infinite alternate;}
.r-duch .du-lupa{animation:duch-lupa 2.6s ease-in-out infinite;}
@keyframes duch-latka{to{transform:translate(260px,-760px) rotate(38deg);}}
@keyframes duch-tlesk{to{transform:translateY(-16px);}}
@keyframes duch-jiskra{0%{opacity:0;transform:scale(.2);}40%{opacity:1;transform:scale(1.2);}100%{opacity:0;transform:scale(.2) rotate(90deg);}}
@keyframes duch-rana{0%{opacity:0;transform:scale(.2);}40%{opacity:1;transform:scale(1.35);}100%{opacity:1;transform:scale(1);}}
@keyframes duch-brani{0%,100%{transform:translateX(-46px) rotate(-7deg);}50%{transform:translateX(46px) rotate(7deg);}}
@keyframes duch-hleda{0%{transform:none;}50%{transform:scaleX(-1);}}
@keyframes duch-pop{from{opacity:0;transform:translateY(-60px) scale(.5);}to{opacity:1;}}
@keyframes duch-cislo{0%,100%{opacity:1;}}
@keyframes duch-vaha{25%{transform:translateX(-22px) rotate(-5deg);}75%{transform:translateX(22px) rotate(5deg);}}
@keyframes duch-lupa{0%,100%{transform:translate(-70px,10px);}35%{transform:translate(60px,-10px);}65%{transform:translate(150px,20px);}}
`,
};
