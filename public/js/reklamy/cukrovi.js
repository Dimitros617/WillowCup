// Cukroví Buly: dvanáct druhů při hymně, šest hodin dřiny a jedno velmi krátké vhazování.
import { html } from '../lib.js';
import { Figurka, Retez, Stromek } from './kulisy.js';

const O = '#5A3015', KUZE = '#F3C5A3';
const HVEZDA = 'M0-78L21-29L74-24L34 11L46 63L0 36L-46 63L-34 11L-74-24L-21-29z';
// Dvanáct druhů, každý se vejde do kruhu o poloměru 78.
const DRUHY = [
  html`<path d="M0 66C-90 6-70-64-30-62Q-6-60 0-38Q6-60 30-62C70-64 90 6 0 66z" fill="#F2CE8B" /><path d="M0 40C-52 2-42-38-22-38Q-6-36 0-16Q6-36 22-38C42-38 52 2 0 40z" fill="#D0243C" stroke="none" />`,
  html`<path d="M-72 34Q-66-60 0-60T72 34Q56 60 36 34Q30-2 0-2T-36 34Q-56 60-72 34z" fill="#F7E6BE" />`,
  html`<path d=${HVEZDA} fill="#A5602B" /><path d="M0-60L16-20L56-16L26 8L36 48L0 26L-36 48L-26 8L-56-16L-16-20z" fill="none" stroke="#FFF" stroke-width="5" />`,
  html`<rect x="-64" y="-46" width="128" height="104" rx="34" fill="#F2CE8B" /><path d="M-66 6Q-66-56 0-56T66 6Q48 26 34 4Q18 26 0 6Q-18 26-34 4Q-48 26-66 6z" fill="#5B2E17" /><circle cy="-54" r="15" fill="#F7E6BE" />`,
  html`<path d="M-48 46Q-46-74 0-74T48 46z" fill="#C98A45" /><path d="M-29-44Q0-32 29-44M-39-18Q0-4 39-18M-46 24Q0 40 46 24" fill="none" /><rect x="-64" y="42" width="128" height="22" rx="11" fill="#F2CE8B" />`,
  html`<path d="M-58 58Q-76-10-56-40Q-40-62-28-38Q-16-72 0-72T28-38Q40-62 56-40Q76-10 58 58z" fill="#B87333" /><path d="M-28-36V-8M28-36V-8" />`,
  html`<path d="M-66 50Q-78 14-50 0Q-54-34-22-42Q0-74 26-42Q56-32 50 0Q78 16 66 50Q0 70-66 50z" fill="#FFF8E6" /><path d="M-40 26l12-8M30-22l14 6M-20-26l10 8M34 34l12-8" stroke="#D9A441" />`,
  html`<path d="M-72-6Q-72-56 0-56T72-6z" fill="#F7D9C4" /><rect x="-68" y="-8" width="136" height="22" rx="10" fill="#8A4B25" /><path d="M-72 14H72Q72 60 0 60T-72 14z" fill="#F7D9C4" />`,
  html`<ellipse rx="56" ry="70" fill="#C98A45" /><path d="M0-68V-34M-34-44q8 10 6 22M34-44q-8 10-6 22M-40 34q10-4 14-14M40 34q-10-4-14-14" fill="none" />`,
  html`<path d="M0-78L38-28H22L54 18H34L66 60H-66L-34 18H-54L-22-28H-38z" fill="#A5602B" /><path d="M-20-32q20 12 40 0M-34 14q34 16 68 0M-46 54h92" fill="none" stroke="#FFF" stroke-width="5" />`,
  html`<circle r="68" fill="#4A2412" /><path d="M-50-34Q0-64 50-34M-60 28Q0 74 60 28" fill="none" stroke="#F7E6BE" />`,
  html`<circle r="66" fill="#E3B05C" /><circle cx="-34" cy="-38" r="9" fill="#D0243C" /><circle cx="30" cy="-42" r="9" fill="#2EBD85" /><path d="M-52 26l16 12M36 40l16-14M-6-52h14" stroke="#FFF" stroke-width="10" />`,
];
const TMAVE = [0, 2, 3, 5, 9, 10];
const Kus = ({ n }) => html`<g stroke=${O} stroke-width="6" stroke-linejoin="round" stroke-linecap="round">${DRUHY[n]}</g>`;
// Zpívající obličej se zavřenýma očima a rukou na srdci. Rohlíček má tvář v oblouku.
const Zpev = ({ n }) => { const b = TMAVE.includes(n) ? '#FFF' : O; return html`<g transform=${`translate(0 ${n === 1 ? -36 : 0})`} stroke=${b} stroke-width="6" stroke-linecap="round" fill="none"><path d="M-28-4q8 8 16 0M12-4q8 8 16 0" /><g class="pusa o" style=${{ animationDelay: -n * 0.03 + 's' }}><ellipse cy="19" rx="9" ry="11" fill="#7A1420" stroke="none" /></g></g>`; };

const Kuchyn = () => html`<g><rect width="1600" height="900" fill="#F6D5DD" /><path d=${Array.from({ length: 15 }, (_, i) => `M${50 + i * 110} 0V900`).join('') + 'M0 110H1600M0 220H1600M0 330H1600M0 440H1600M0 550H1600'} stroke="#FBE6EB" stroke-width="7" /><${Retez} /></g>`;
const Plech = () => html`<g stroke="#3B4654" stroke-width="8" stroke-linejoin="round"><path d="M410 480H1190L1270 700H330z" fill="#8896A8" /><path d="M436 500H1164L1230 680H370z" fill="#B4C0CE" stroke="none" /></g>`;
// Natažená ruka: dlaň v počátku, rukáv pokračuje doleva.
const Ruka = ({ barva, dlan = KUZE }) => html`<g stroke-linecap="round" stroke-linejoin="round"><path d="M-1100-40H-70V40H-1100z" fill=${barva} stroke=${O} stroke-width="7" /><rect x="-104" y="-50" width="42" height="100" rx="14" fill="#FFF" stroke=${O} stroke-width="7" />
  <path d="M-20-20L44-36M-10-2L58-6M-20 18L44 26M-30 20L4 52" stroke=${O} stroke-width="36" /><ellipse cx="-26" rx="40" ry="38" fill=${dlan} stroke=${O} stroke-width="7" /><path d="M-20-20L44-36M-10-2L58-6M-20 18L44 26M-30 20L4 52" stroke=${dlan} stroke-width="23" /></g>`;
// [x, y, úhel, rukáv, dlaň] rukou na buly
const RUCE = [[470, 545, 8, '#C8102E'], [500, 650, -14, '#1D6FA5'], [1130, 545, 172, '#23765A'], [1100, 650, 194, '#D9A441'], [660, 520, 52, '#7B5EA7'], [940, 520, 128, '#E8743B'], [670, 665, -72, '#2B333D', '#A8692B'], [930, 665, -108, '#C95B86']];
const KDO = [0, 4, 4, 5, 5, 2, 1, 1, 6, 7, 3, 3];
const smer = i => { const u = RUCE[i][2] * Math.PI / 180; return { '--x': -1100 * Math.cos(u) + 'px', '--y': -1100 * Math.sin(u) + 'px', animationDelay: 0.75 + i * 0.05 + 's' }; };

const Rozhodci = () => html`<g stroke="#111820" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-190 330Q-200 120-80 104H80Q200 120 190 330z" fill="#FFF" /><path d="M-130 124V330M-70 108V330M0 108V330M70 108V330M130 124V330" stroke-width="28" stroke-linecap="butt" />
  <path d="M-84-4V26Q-84 108 0 108T84 26V-4z" fill=${KUZE} /><path d="M-96-6Q-96-104 0-104T96-6Q0-34-96-6z" fill="#1B222C" /><path d="M-30-98V-30M30-98V-30" stroke="#3B4654" />
  <g class="prisny"><path d="M-50 14l34 8M50 14l-34 8" stroke-width="9" /><path d="M-32 36v0M32 36v0" stroke-width="15" /></g>
  <g class="uzasly"><circle cx="-32" cy="30" r="20" fill="#FFF" /><circle cx="32" cy="30" r="20" fill="#FFF" /><path d="M-32 40v0M32 40v0" stroke-width="14" /></g>
  <path d="M-16 66H18a18 18 0 1 1-18 18H-16z" fill="#F4C542" />
  <g class="paze"><path d="M150 170L190 262L60 250" fill="none" stroke-width="72" /><path d="M150 170L190 262L60 250" fill="none" stroke="#FFF" stroke-width="58" /><path d="M172 196l30-14M186 236l36 8M150 232l-4 52M104 226l-4 52" stroke-width="16" stroke-linecap="butt" /><path d="M46 246L4 238M46 256L6 272" stroke-width="34" /><circle cx="42" cy="250" r="30" fill=${KUZE} /><path d="M46 246L4 238M46 256L6 272" stroke=${KUZE} stroke-width="21" /></g>
</g>`;

export default {
  Scena: () => html`
    <g class="zaber z0"><rect width="1600" height="900" fill="#7E2B48" /><path d="M800-200L100 760H1500z" fill="#A33A5E" /><${Retez} />
      <path d="M120 170H1250L1330 725H40z" fill="#8896A8" stroke="#3B4654" stroke-width="9" stroke-linejoin="round" /><path d="M150 196H1222L1292 698H78z" fill="#B4C0CE" /><path d="M118 430H1252" stroke="#C8102E" stroke-width="12" />
      ${DRUHY.map((_, n) => html`<g key=${n} transform=${`translate(${n < 6 ? 225 + n * 184 : 180 + (n - 6) * 202} ${n < 6 ? 320 : 580}) scale(${n < 6 ? 1.05 : 1.2})`}><ellipse cy="72" rx="58" ry="12" fill="#3B4654" opacity=".35" /><g class="nastup" style=${{ animationDelay: (n === 11 ? 1.7 : 0.05 + n * 0.08) + 's' }}><g class="houpa"><${Kus} n=${n} /><${Zpev} n=${n} /></g></g></g>`)}
      <g transform="translate(-12 0)" stroke=${O} stroke-width="7" stroke-linejoin="round"><path d="M1420 745V160" stroke="#A8692B" stroke-width="18" /><ellipse cx="1420" cy="130" rx="32" ry="46" fill="#C98A45" />
        <g class="vlajka"><g class="vlani"><path d="M1428 190Q1480 170 1510 190T1584 190V330Q1540 350 1510 330T1428 330z" fill="#FFF" /><path d="M1428 226Q1480 206 1510 226T1584 226M1428 294Q1480 274 1510 294T1584 294M1460 184V328M1552 194V336" stroke="#C8102E" stroke-width="12" fill="none" /></g></g></g>
    </g>
    <g class="zaber z1"><${Kuchyn} />
      <g transform="translate(330 360)"><circle r="222" fill="#FFF" stroke="#A33A5E" stroke-width="26" /><path d=${Array.from({ length: 12 }, (_, i) => { const u = i * Math.PI / 6, r = i % 3 ? 184 : 164; return `M${Math.sin(u) * r} ${-Math.cos(u) * r}L${Math.sin(u) * 200} ${-Math.cos(u) * 200}`; }).join('')} stroke=${O} stroke-width="13" /><g stroke=${O} stroke-linecap="round"><path class="hodinova" d="M0 0V-104" stroke-width="22" /><path class="minutova" d="M0 0V-160" stroke-width="12" /></g><circle r="17" fill="#C8102E" /></g>
      <g transform="translate(910 690)"><g class="valeni"><g transform="scale(1.85)"><${Figurka} dres="#A33A5E" tvar="klid" /><g class="zmoreny"><circle cy="-201" r="27" fill=${KUZE} /><path d="M-20-208h13M7-208h13M-12-188q12-11 24 0" fill="none" stroke=${O} stroke-width="5" stroke-linecap="round" /><path d="M-44-168Q-20-186 0-172T44-168L36-150Q10-166-6-152T-44-150z" fill="#FFF" /><path d="M-38-222q-4-30 38-34q42 4 38 34q-14-12-24 0q-14-12-26 0q-12-10-26 0z" fill="#FFF" /><circle cx="22" cy="-194" r="8" fill="#FFF" /></g>
          <path d="M-26-158H26V-70H-26z" fill="#FFF" stroke=${O} stroke-width="4" /></g></g></g>
      <path d="M560 570H1600V900H560z" fill="#C98A45" stroke=${O} stroke-width="8" /><path d="M560 616H1600" stroke=${O} stroke-width="6" />
      <g transform="translate(910 566)"><g class="testo"><path d="M-190 6Q-200-26-150-28H150Q200-26 190 6z" fill="#F7E6BE" stroke=${O} stroke-width="7" /></g><g class="valeni"><g stroke=${O} stroke-width="7"><rect x="-176" y="-62" width="352" height="24" rx="12" fill="#A5602B" /><rect x="-120" y="-84" width="240" height="66" rx="24" fill="#D99A55" /></g></g>
        ${[-210, -120, 0, 110, 200].map((x, i) => html`<g key=${x} transform=${`translate(${x} -30)`}><g class="mouka" style=${{ animationDelay: -i * 0.27 + 's' }}><circle r="34" fill="#FFF" /><circle cx="32" cy="12" r="24" fill="#FFF" /><circle cx="-30" cy="14" r="22" fill="#FFF" /></g></g>`)}</g>
      <g transform="translate(1400 566)"><g class="vez">${['#7FB8FF', '#E5484D', '#F4D998', '#2EBD85', '#C95B86', '#FFF'].map((c, i) => html`<g key=${c} transform=${`translate(${[0, 12, -10, 14, -6, 8][i]} ${-i * 66})`}><g class="misa" style=${{ animationDelay: 0.2 + i * 0.35 + 's' }}><path d=${`M${-120 + i * 6}-74H${120 - i * 6}Q${100 - i * 6} 0 50 0H-50Q${-100 + i * 6} 0 ${-120 + i * 6}-74z`} fill=${c} stroke=${O} stroke-width="7" stroke-linejoin="round" /></g></g>`)}</g></g>
    </g>
    <g class="zaber z2"><rect width="1600" height="900" fill="#DCEBF5" /><rect width="1600" height="330" fill="#143352" /><path d="M0 330H1600" stroke="#C8102E" stroke-width="16" /><${Retez} /><ellipse cx="800" cy="600" rx="640" ry="190" fill="none" stroke="#C8102E" stroke-width="12" />
      <g transform="translate(800 180)"><${Rozhodci} /></g><${Plech} />
      <g transform="translate(790 610)"><g class="drobek"><path d="M-16 8L-10-12L12-10L18 8z" fill="#E3B05C" stroke=${O} stroke-width="5" stroke-linejoin="round" /></g></g>
      ${KDO.map((k, n) => n !== 2 && html`<g key=${n} transform=${`translate(${n < 6 ? 485 + (n > 2 ? n - 1 : n) * 157 : 455 + (n - 6) * 138} ${n < 6 ? 545 : 640})`}><g class="kus" style=${smer(k)}><g transform="scale(.74)"><${Kus} n=${n} /></g></g></g>`)}
      <g transform="translate(800 590)"><g class="kus" style=${smer(6)}><g class="buly"><g transform="scale(.8)"><${Kus} n=${2} /></g></g></g></g>
      ${RUCE.map(([x, y, u, barva, dlan], i) => html`<g key=${i} transform=${`translate(${x} ${y})`}><g class="hrab" style=${smer(i)}><g transform=${`rotate(${u})`}><${Ruka} barva=${barva} dlan=${dlan} /></g></g></g>`)}
    </g>
    <g class="zaber z3"><${Kuchyn} /><g transform="translate(1440 540) scale(1.2)"><${Stromek} /></g><rect y="430" width="1600" height="470" fill="#C8102E" /><path d=${'M0 430' + 'q50 44 100 0'.repeat(16)} fill="#FFF" stroke="#8E0B20" stroke-width="6" />
      <g stroke=${O} stroke-width="7"><ellipse cx="800" cy="440" rx="330" ry="82" fill="#FFF" /><ellipse cx="800" cy="432" rx="230" ry="48" fill="#EDF3FA" stroke="#A33A5E" /></g><path d="M700 440l10-9 9 9zM880 446l9-8 10 9zM760 458l6-7 8 8z" fill="#C98A45" stroke=${O} stroke-width="4" />
      <g transform="translate(800 372)"><g class="posledni"><g class="chveni"><${Kus} n=${11} /><g transform="translate(0 2)"><circle cx="-20" cy="-6" r="14" fill="#FFF" /><circle cx="20" cy="-6" r="14" fill="#FFF" /><g class="zornice"><circle cx="-20" cy="-6" r="6" fill="#111" /><circle cx="20" cy="-6" r="6" fill="#111" /></g><path d="M-14 28q7-10 14 0t14 0" fill="none" stroke=${O} stroke-width="6" stroke-linecap="round" /></g></g></g></g>
      <g transform="translate(560 370)"><g class="vaha"><${Ruka} barva="#1D6FA5" /></g></g><g transform="translate(1040 370) scale(-1 1)"><g class="vaha druha"><${Ruka} barva="#23765A" /></g></g>
      <g transform="translate(800 330)"><g class="shora"><g transform="rotate(90)"><${Ruka} barva="#7B5EA7" /></g></g></g>
    </g>`,
  css: `
.r-cukrovi .nastup{animation:cukrovi-nastup .4s cubic-bezier(.3,1.3,.5,1) both;}
.r-cukrovi .houpa{animation:cukrovi-houpa 1s ease-in-out infinite alternate;}
.r-cukrovi .pusa{animation:cukrovi-pusa .45s ease-in-out infinite alternate;}
.r-cukrovi .vlajka{animation:cukrovi-vlajka 2.2s ease-out both;}
.r-cukrovi .vlani{transform-origin:1428px 260px;animation:cukrovi-vlani .7s ease-in-out infinite alternate;}
.r-cukrovi .hodinova{animation:cukrovi-hodinova 2.2s linear both;}
.r-cukrovi .minutova{animation:cukrovi-minutova 2.2s linear both;}
.r-cukrovi .valeni{animation:cukrovi-valeni .28s ease-in-out 8 alternate,cukrovi-valeni 1.3s 2.24s ease-in-out infinite alternate;}
.r-cukrovi .testo{animation:cukrovi-testo 2.2s ease-out both;}
.r-cukrovi .mouka{animation:cukrovi-mouka 1.3s ease-out infinite;}
.r-cukrovi .zmoreny{animation:cukrovi-ukaz .5s 1.4s both;}
.r-cukrovi .misa{animation:cukrovi-misa .3s ease-in both;}
.r-cukrovi .vez{animation:cukrovi-vez 1.2s ease-in-out infinite alternate;}
.r-cukrovi .buly{animation:cukrovi-buly .32s .4s ease-in both;}
.r-cukrovi .paze{animation:cukrovi-paze .4s .65s ease-out both;}
.r-cukrovi .hrab{animation:cukrovi-hrab 1s both;}
.r-cukrovi .kus{animation:cukrovi-kus 1s both;}
.r-cukrovi .prisny{animation:cukrovi-zmiz .01s 1.3s both;}
.r-cukrovi .uzasly{animation:cukrovi-ukaz .01s 1.3s both;}
.r-cukrovi .drobek{animation:cukrovi-ukaz .01s 1.2s both,cukrovi-drobek .5s 1.6s ease-out 2;}
.r-cukrovi .vaha{animation:cukrovi-vaha .55s ease-in-out 3 alternate,cukrovi-zklamani .5s 2.2s ease-out forwards;}
.r-cukrovi .druha{animation-delay:.12s,2.3s;}
.r-cukrovi .chveni{animation:cukrovi-chveni .09s linear infinite alternate;}
.r-cukrovi .zornice{animation:cukrovi-zornice 1s steps(1) infinite;}
.r-cukrovi .shora{animation:cukrovi-shora 1s 1.35s both;}
.r-cukrovi .posledni{animation:cukrovi-posledni 1s 1.35s both;}
@keyframes cukrovi-nastup{from{opacity:0;transform:translateY(-130px);}}
@keyframes cukrovi-houpa{from{transform:rotate(-3deg);}to{transform:rotate(3deg);}}
@keyframes cukrovi-pusa{from{transform:scaleY(.35);}to{transform:scaleY(1.1);}}
@keyframes cukrovi-vlajka{from{transform:translateY(390px);}}
@keyframes cukrovi-vlani{from{transform:skewY(-3deg);}to{transform:skewY(4deg);}}
@keyframes cukrovi-hodinova{to{transform:rotate(180deg);}}
@keyframes cukrovi-minutova{to{transform:rotate(2160deg);}}
@keyframes cukrovi-valeni{from{transform:translateX(-70px);}to{transform:translateX(70px);}}
@keyframes cukrovi-testo{from{transform:scale(.5,1.5);}}
@keyframes cukrovi-mouka{0%{opacity:0;transform:scale(.4);}25%{opacity:.9;}100%{opacity:0;transform:translateY(-190px) scale(1.7);}}
@keyframes cukrovi-ukaz{from{opacity:0;}}
@keyframes cukrovi-zmiz{to{opacity:0;}}
@keyframes cukrovi-misa{from{opacity:0;transform:translateY(-260px);}}
@keyframes cukrovi-vez{from{transform:rotate(-1.5deg);}to{transform:rotate(2deg);}}
@keyframes cukrovi-buly{from{transform:translateY(-150px);}}
@keyframes cukrovi-paze{to{transform:translate(24px,-14px);}}
@keyframes cukrovi-hrab{0%{transform:translate(var(--x),var(--y));animation-timing-function:ease-out;}38%,48%{transform:none;animation-timing-function:ease-in;}100%{transform:translate(var(--x),var(--y));}}
@keyframes cukrovi-kus{0%,48%{transform:none;animation-timing-function:ease-in;}100%{transform:translate(var(--x),var(--y));}}
@keyframes cukrovi-drobek{40%{transform:translateY(-34px) rotate(50deg);}}
@keyframes cukrovi-vaha{from{transform:translateX(-70px);}to{transform:none;}}
@keyframes cukrovi-zklamani{from{transform:none;}to{transform:translate(-60px,50px) rotate(14deg);}}
@keyframes cukrovi-chveni{from{transform:translateX(-2px);}to{transform:translateX(2px);}}
@keyframes cukrovi-zornice{0%{transform:translateX(-6px);}50%{transform:translateX(6px);}}
@keyframes cukrovi-shora{0%{transform:translateY(-560px);animation-timing-function:ease-out;}35%,48%{transform:none;animation-timing-function:ease-in;}100%{transform:translateY(-560px);}}
@keyframes cukrovi-posledni{0%,48%{transform:none;animation-timing-function:ease-in;}100%{transform:translateY(-560px);}}
`,
};
