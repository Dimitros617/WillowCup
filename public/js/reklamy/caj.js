// Čaj Prodloužení: zmrzlá tribuna, vyvětraný obývák a termoska, se kterou vánice nehne.
import { html } from '../lib.js';
import { Figurka, Puk, Retez, Snih, Stromek } from './kulisy.js';

// Člověk v kabátě po pás, střed hlavy v počátku. Zmrzlý je modrý a má rampouchy.
const Clovek = ({ kabat, cepice, mraz, oci = 'M-26-2h16M10-2h16', pusa = 'M-18 26l9-7 9 7 9-7 9 7' }) => html`<g stroke-linejoin="round" stroke-linecap="round">
  <path d="M-92 190V120Q-88 58 0 58T92 120V190z" fill=${kabat} stroke="#0E2238" stroke-width="7" />
  <circle r="56" fill=${mraz ? '#A9D3EC' : '#F3C5A3'} stroke=${mraz ? '#3D7EA6' : '#8A4B2A'} stroke-width="7" />
  <path d=${oci} stroke="#0E2238" stroke-width="9" fill="none" /><path d=${pusa} stroke=${mraz ? '#1D4E73' : '#7A1420'} stroke-width="6" fill="none" />
  <path d="M-60-14C-64-92 64-92 60-14z" fill=${cepice} stroke="#0E2238" stroke-width="7" /><rect x="-68" y="-34" width="136" height="27" rx="13" fill="#FFF" stroke="#0E2238" stroke-width="6" /><circle cy="-80" r="17" fill="#FFF" stroke="#0E2238" stroke-width="6" />
  <rect x="-62" y="50" width="124" height="32" rx="16" fill=${cepice} stroke="#0E2238" stroke-width="6" />
  ${mraz && html`<path d="M-9 8h18L0 62z" fill="#EAF8FF" stroke="#3D9CC4" stroke-width="5" /><path d="M-62-8h22l-10 40zM40-8h22l-10 34zM-46 82h20l-9 46zM-14 82h20l-8 32zM22 82h22l-10 54z" fill="#EAF8FF" stroke="#3D9CC4" stroke-width="4" /><path d="M-90 116Q-86 70-58 66Q-66 96-90 116zM90 116Q86 70 58 66Q66 96 90 116z" fill="#FFF" />`}
</g>`;
// Termoska, počátek dole uprostřed, výška 400.
const Termoska = ({ hrnek = true }) => html`<g stroke-linejoin="round">
  <path d="M78-250Q160-250 156-170T78-96" fill="none" stroke="#4A1B0A" stroke-width="34" /><path d="M78-250Q160-250 156-170T78-96" fill="none" stroke="#D9A441" stroke-width="18" />
  ${hrnek ? html`<path d="M-56-318L-48-400H48L56-318z" fill="#E6ECF2" stroke="#4A1B0A" stroke-width="8" />` : html`<rect x="-34" y="-352" width="68" height="44" rx="8" fill="#1C2530" stroke="#4A1B0A" stroke-width="8" />`}
  <path d="M-84-262Q-80-318-50-322H50Q80-318 84-262V-22Q84 0 60 0H-60Q-84 0-84-22z" fill="#A8441F" stroke="#4A1B0A" stroke-width="8" /><path d="M-60-250V-40" stroke="#D9764A" stroke-width="14" stroke-linecap="round" />
  <rect x="-84" y="-58" width="168" height="26" fill="#D9A441" stroke="#4A1B0A" stroke-width="6" /><circle cy="-160" r="52" fill="#FFF3DC" stroke="#4A1B0A" stroke-width="7" /><text y="-141" text-anchor="middle" font-size="54" fill="#8A3B1E">ČAJ</text></g>`;
const Para = ({ x, y, s = 1 }) => html`<g transform=${`translate(${x} ${y}) scale(${s})`}>${[-26, 4, 34].map((d, i) => html`<g key=${d} transform=${`translate(${d} 0)`}><path class="para" d="M0 0q-22-22 0-44t0-44" fill="none" stroke="#FFF" stroke-width="13" stroke-linecap="round" style=${{ animationDelay: -i * 0.65 + 's' }} /></g>`)}</g>`;
const BARVY = ['#C8102E', '#2F6FB0', '#1F7A4D', '#D9A441', '#7A2E8C'];
const Rada = ({ y, xs, s, posun }) => xs.map((x, i) => html`<g key=${x} transform=${`translate(${x} ${y}) scale(${s})`}><g class="drkota" style=${{ animationDelay: -i * 0.05 + 's' }}><${Clovek} mraz kabat=${BARVY[(i + posun) % 5]} cepice=${BARVY[(i + posun + 2) % 5]} /></g></g>`);

export default {
  Scena: () => html`
    <g class="zaber z0"><rect width="1600" height="900" fill="#1B3F63" /><path d="M0 330H1600V560H0z" fill="#2A5681" /><path d="M0 560H1600V900H0z" fill="#234A72" /><${Retez} />
      <${Rada} y=${270} s=${0.8} posun=${1} xs=${[150, 380, 610, 840, 1070]} /><rect y="404" width="1600" height="40" fill="#3E7099" /><path d="M0 404H1600" stroke="#EAF4FB" stroke-width="16" />
      <${Rada} y=${540} s=${1.12} posun=${0} xs=${[190, 470, 1030]} />
      <g transform="translate(750 540)"><rect x="-122" y="-160" width="244" height="380" rx="18" fill="#CDEBFA" stroke="#3D9CC4" stroke-width="8" /><g transform="scale(1.02)"><${Clovek} mraz kabat="#C8102E" cepice="#1F7A4D" oci="M-19-3v2M19-3v2" pusa="M-12 28h24" /><path d="M66 120L96 36" stroke="#0E2238" stroke-width="38" stroke-linecap="round" /><path d="M66 120L96 36" stroke="#C8102E" stroke-width="25" stroke-linecap="round" /></g>
        <rect x="-122" y="-160" width="244" height="380" rx="18" fill="#BDE6FA" opacity=".42" /><path d="M-92-120L-40-136M-92-84L-70-92M60 130L96 60" stroke="#FFF" stroke-width="12" stroke-linecap="round" /></g>
      <rect y="690" width="1600" height="210" fill="#EEF5FA" /><path d="M0 696H1600" stroke="#C8102E" stroke-width="14" /><path d=${'M0 690' + Array.from({ length: 16 }, (_, i) => `h${20}l14 ${30 + i * 17 % 40}l14-${30 + i * 17 % 40}h52`).join('')} fill="#EAF8FF" stroke="#3D9CC4" stroke-width="4" transform="translate(0 16)" />
      <g transform="translate(1380 110)"><rect x="-150" y="-10" width="300" height="540" rx="26" fill="#071120" stroke="#D9A441" stroke-width="8" /><text x="-20" y="68" text-anchor="middle" font-size="62" fill="#D9A441">°C</text><rect x="50" y="40" width="48" height="380" rx="24" fill="#FFF" /><circle cx="74" cy="436" r="52" fill="#FFF" /><circle cx="74" cy="436" r="38" fill="#E5484D" /><rect class="rtut" x="60" y="70" width="28" height="350" fill="#E5484D" />
        ${['+5', '-10', '-25', '-40'].map((t, i) => html`<text key=${t} class="stupne" x="-54" y="280" text-anchor="middle" font-size="98" fill="#FFF" style=${{ animationDelay: i * 0.5 + 's' }}>${t.replace('-', '−')}</text>`)}</g>
      <${Snih} kolik=${50} />
    </g>

    <g class="zaber z1"><rect width="1600" height="900" fill="#C9705A" /><path d=${Array.from({ length: 14 }, (_, i) => `M${60 + i * 120} 0V640`).join('')} stroke="#BA614C" stroke-width="22" /><rect y="640" width="1600" height="260" fill="#8A5628" /><path d="M0 640H1600" stroke="#FFF" stroke-width="16" /><${Retez} />
      <g transform="translate(1290 90)"><rect x="-190" y="0" width="380" height="420" fill="#12304F" stroke="#FFF" stroke-width="22" /><circle cx="90" cy="100" r="40" fill="#F4E9C0" /><path d="M-179 350Q-60 290 60 340T179 320V409H-179z" fill="#EAF4FB" /><path d="M-190 0L-330 44V470L-190 420z" fill="#9CCBE4" fill-opacity=".6" stroke="#FFF" stroke-width="18" stroke-linejoin="round" /><rect x="-216" y="416" width="432" height="26" rx="8" fill="#FFF" /></g>
      <path d="M940 74H1540" stroke="#7A4A14" stroke-width="16" stroke-linecap="round" />
      <g transform="translate(1100 80)"><g class="zaclona"><path d="M380 0H20Q-60 170-240 150Q-400 130-520 230Q-400 210-300 270Q-120 330 60 250Q260 170 380 0z" fill="#FFF6E2" stroke="#D9C08A" stroke-width="7" stroke-linejoin="round" /><path d="M280 14Q180 180-20 220T-330 210M170 10Q90 140-60 180" fill="none" stroke="#E8D6A8" stroke-width="9" stroke-linecap="round" /></g></g>
      <g transform="translate(300 690) scale(1.55)"><g class="strom"><${Stromek} /><path d="M-60-196Q0-240 60-196Q20-206 0-190Q-30-210-60-196zM-108-40Q-60-74-20-46Q30-70 104-40Q40-34 0-24Q-60-30-108-40z" fill="#FFF" /></g></g>
      ${[[520, 520, 1.1, 0, 1], [720, 560, 0.86, 1, 3], [900, 510, 1.16, 2, 0]].map(([x, y, s, a, b]) => html`<g key=${x} transform=${`translate(${x} ${y}) scale(${s})`}><g class="drkota"><${Clovek} mraz kabat=${BARVY[a]} cepice=${BARVY[b]} /></g></g>`)}
      <path d="M400 745Q430 690 560 706T800 700T1030 712T1240 690T1600 660V900H400z" fill="#FFF" stroke="#C5DCEB" stroke-width="7" />
      <g transform="translate(1290 430)"><path d="M-70 470L-60 100H60L70 470z" fill="#2F6FB0" stroke="#173B61" stroke-width="7" /><path d="M-72 110Q-72 62 0 62T72 110L66 262H-66z" fill="#F4D998" stroke="#8A5A00" stroke-width="7" />
        <g class="dycha"><path d="M-62 104L-168 34M62 104L168 34" stroke="#8A4B2A" stroke-width="40" stroke-linecap="round" /><path d="M-62 104L-168 34M62 104L168 34" stroke="#F3C5A3" stroke-width="27" stroke-linecap="round" /></g><path d="M-62-10Q-90 60-56 78H56Q90 60 62-10z" fill="#7A4A24" /><circle r="58" fill="#F3C5A3" stroke="#8A4B2A" stroke-width="7" /><path d="M-60 0C-70-90 70-90 60 0Q30-40-14-36Q-44-30-60 0z" fill="#7A4A24" /><path d="M-34 2q11 12 22 0M12 2q11 12 22 0M-24 26q24 24 48 0" fill="none" stroke="#7A1420" stroke-width="7" stroke-linecap="round" /><circle cx="-36" cy="22" r="9" fill="#EE8468" /><circle cx="36" cy="22" r="9" fill="#EE8468" /></g>
      <g fill="#FFF">${Array.from({ length: 44 }, (_, i) => html`<circle key=${i} class="dovnitr" cx=${1300 + i * 67 % 200} cy=${130 + i * 53 % 260} r=${6 + i % 3 * 3} style=${{ animationDelay: -i * 0.11 + 's' }} />`)}</g>
    </g>

    <g class="zaber z2"><rect width="1600" height="900" fill="#1D3E5F" /><path d="M0 560L260 300L470 500L760 240L1080 520L1330 290L1600 520V900H0z" fill="#2F5B84" /><path d="M260 300l-70 70 50-10 30 30 40-40zM760 240l-84 76 60-8 34 34 60-26zM1330 290l-74 66 54-6 30 28 48-34z" fill="#DCEBF5" />
      ${[0, 1, 2].map(i => html`<path key=${i} class="vitr" d=${`M0 ${170 + i * 190}h260M420 ${230 + i * 190}h420M1000 ${190 + i * 190}h240M1380 ${250 + i * 190}h200`} stroke="#9CC3DE" stroke-width="10" stroke-linecap="round" style=${{ animationDuration: 0.5 + i * 0.14 + 's' }} />`)}
      <g class="leti l0"><g class="toci"><g transform="translate(0 150)"><${Stromek} /></g></g></g>
      <g class="leti l1"><g class="toci"><g transform="translate(0 150) scale(1.2)"><${Figurka} cislo="7" tvar="krik" /></g></g></g>
      <g class="leti l2"><g class="toci"><g transform="scale(1.2)"><${Clovek} mraz kabat="#1F7A4D" cepice="#D9A441" oci="M-19-3v2M19-3v2" pusa="M-10 28a10 12 0 1 0 20 0a10 12 0 1 0-20 0z" /></g></g></g>
      <path d="M0 720Q380 700 560 660Q800 600 1040 660Q1240 706 1600 710V900H0z" fill="#F2F8FC" stroke="#B9D3E4" stroke-width="8" />
      <g transform="translate(800 652) scale(1.3)"><g class="sala"><path d="M-60-286Q-190-330-280-270T-470-290L-452-222Q-360-190-270-216T-60-236z" fill="#C8102E" stroke="#7A1420" stroke-width="7" stroke-linejoin="round" /><path d="M-400-280l12 66M-350-272l8 68" stroke="#FFF" stroke-width="12" /></g><${Termoska} /><rect x="-94" y="-292" width="188" height="52" rx="24" fill="#C8102E" stroke="#7A1420" stroke-width="7" /></g>
      <path d="M660 668Q720 628 800 640T950 668z" fill="#F2F8FC" />
      <${Para} x=${800} y=${116} s=${0.9} />
      <g class="odraz"><g class="toci"><g transform="scale(1.8)"><${Puk} /></g></g></g>
      <g fill="#FFF">${Array.from({ length: 46 }, (_, i) => html`<circle key=${i} class="metelice" cx="1660" cy=${(i * 173) % 860 - 60} r=${5 + i % 4 * 3} style=${{ animationDelay: -i * 0.117 + 's', animationDuration: 0.7 + i % 5 * 0.13 + 's' }} />`)}</g>
    </g>

    <g class="zaber z3"><rect width="1600" height="900" fill="#1D3E5F" /><circle class="teplo o" cx="800" cy="330" r="420" fill="#A8552F" /><circle class="teplo o" cx="800" cy="330" r="280" fill="#E39A3C" /><${Retez} />
      <rect y="480" width="1600" height="420" fill="#DCEBF5" /><path d="M0 480H1600" stroke="#B9D3E4" stroke-width="8" /><g class="louze"><ellipse cx="800" cy="508" rx="400" ry="34" fill="#3D9CC4" /><ellipse cx="800" cy="503" rx="310" ry="20" fill="#7CC4E4" /></g>
      ${[[350, 0, 1], [1290, 2, 3]].map(([x, a, b]) => html`<g key=${x} transform=${`translate(${x} 300) scale(1.15)`}><${Clovek} kabat=${BARVY[a]} cepice=${BARVY[b]} oci="M-30 2q10-13 20 0M10 2q10-13 20 0" pusa="M-20 24q20 20 40 0" /><g class="taje"><${Clovek} mraz kabat=${BARVY[a]} cepice=${BARVY[b]} /><rect x="-112" y="-116" width="224" height="320" rx="18" fill="#BDE6FA" fill-opacity=".6" stroke="#3D9CC4" stroke-width="7" /></g></g>`)}
      <g transform="translate(740 510)"><${Termoska} hrnek=${false} /></g>
      <g transform="translate(990 510)"><path d="M58-84Q104-84 98-52T50-26" fill="none" stroke="#4A1B0A" stroke-width="16" /><path d="M-68-112H68L54 0H-54z" fill="#E6ECF2" stroke="#4A1B0A" stroke-width="8" stroke-linejoin="round" /><ellipse cy="-112" rx="68" ry="17" fill="#A8541E" stroke="#4A1B0A" stroke-width="8" /></g>
      <${Para} x=${986} y=${370} s=${1.2} /><${Para} x=${736} y=${140} s=${0.75} />
      ${[[560, 1], [640, 0.7], [880, 0.8], [1130, 1]].map(([x, s], i) => html`<g key=${x} transform=${`translate(${x} 512) scale(${s})`}><path class="kra" d="M-60 0L-44-70L-10-46L14-112L40-54L62 0z" fill="#CDEBFA" stroke="#3D9CC4" stroke-width="7" stroke-linejoin="round" style=${{ animationDelay: i * 0.2 + 's' }} /></g>`)}
    </g>`,
  css: `
.r-caj .drkota{animation:caj-drkota .1s linear infinite alternate;}
.r-caj .rtut{transform-origin:0 420px;animation:caj-rtut 1.9s ease-in both;}
.r-caj .stupne{opacity:0;animation:caj-stupne .5s steps(1);}
.r-caj .stupne:last-child{animation:caj-objev .01s 1.5s both;}
.r-caj .zaclona{transform-origin:200px 0;animation:caj-zaclona .55s ease-in-out infinite alternate;}
.r-caj .strom{animation:caj-strom .7s ease-in-out infinite alternate;}
.r-caj .dycha{transform-origin:0 104px;animation:caj-dycha 1.3s ease-in-out infinite alternate;}
.r-caj .dovnitr{animation:caj-dovnitr 1.6s linear infinite;}
.r-caj .para{animation:caj-para 2s ease-out infinite;}
.r-caj .vitr{animation:caj-vitr .6s linear infinite;}
.r-caj .metelice{animation:caj-metelice 1s linear infinite;}
.r-caj .sala{transform-origin:-60px -260px;animation:caj-sala .3s ease-in-out infinite alternate;}
.r-caj .leti{animation:caj-leti 3.4s linear infinite both;}
.r-caj .l0{--y:330px;}.r-caj .l1{--y:420px;animation-delay:.55s;}.r-caj .l2{--y:250px;animation-delay:1.2s;}
.r-caj .odraz{animation:caj-odraz 1.7s 1.15s linear infinite both;}
.r-caj .toci{animation:caj-toci .9s linear infinite;}
.r-caj .teplo{animation:caj-teplo 1.8s ease-in-out infinite alternate;}
.r-caj .louze{transform-origin:800px 508px;animation:caj-louze 2.2s ease-out both;}
.r-caj .taje{animation:caj-taje 1.3s .7s ease-in-out both;}
.r-caj .kra{animation:caj-kra 1.8s ease-in both;}
@keyframes caj-drkota{from{transform:translateX(-3px);}to{transform:translateX(3px);}}
@keyframes caj-rtut{from{transform:scaleY(.95);}to{transform:scaleY(.06);}}
@keyframes caj-stupne{0%,99%{opacity:1;}100%{opacity:0;}}
@keyframes caj-objev{from{opacity:0;}to{opacity:1;}}
@keyframes caj-zaclona{from{transform:skewX(-9deg) scaleY(.86);}to{transform:skewX(9deg) scaleY(1.12);}}
@keyframes caj-strom{from{transform:rotate(-1deg);}to{transform:rotate(-6deg);}}
@keyframes caj-dycha{from{transform:translateY(8px);}to{transform:translateY(-14px);}}
@keyframes caj-dovnitr{0%{opacity:0;transform:none;}10%,85%{opacity:1;}100%{opacity:0;transform:translate(-900px,420px);}}
@keyframes caj-para{0%{opacity:0;transform:translateY(26px);}35%{opacity:.95;}100%{opacity:0;transform:translateY(-50px);}}
@keyframes caj-vitr{from{transform:translateX(1600px);}to{transform:translateX(-1600px);}}
@keyframes caj-metelice{to{transform:translate(-1740px,240px);}}
@keyframes caj-sala{from{transform:rotate(-5deg) scaleY(.9);}to{transform:rotate(6deg) scaleY(1.08);}}
@keyframes caj-leti{0%{transform:translate(1850px,var(--y));}38%,100%{transform:translate(-300px,var(--y));}}
@keyframes caj-odraz{0%{transform:translate(1750px,420px);}35%{transform:translate(950px,560px);}75%,100%{transform:translate(1500px,-120px);}}
@keyframes caj-toci{to{transform:rotate(-360deg);}}
@keyframes caj-teplo{from{transform:scale(.92);}to{transform:scale(1.08);}}
@keyframes caj-louze{from{transform:scale(.2);}}
@keyframes caj-taje{to{opacity:0;}}
@keyframes caj-kra{from{transform:none;}to{transform:scale(1.25,.1);}}
`,
};
