// Poradna pro puky: celý život rány, gauč, slzy a otec, který se odkutálel.
import { html } from '../lib.js';
import { Figurka, Retez } from './kulisy.js';

const TMA = '#0E2238';
// Puk s obličejem, střed v počátku, šířka 240. Pohled jde řídit třídou.
const PukTvar = ({ smutny = true, pohled = '' }) => html`<g stroke-linejoin="round" stroke-linecap="round"><path d="M-120-36V46a120 46 0 0 0 240 0V-36z" fill="#1A2028" stroke="#5F7188" stroke-width="7" /><ellipse cy="-36" rx="120" ry="44" fill="#333D49" stroke="#5F7188" stroke-width="7" />
  <circle cx="-38" cy="24" r="24" fill="#FFF" /><circle cx="38" cy="24" r="24" fill="#FFF" /><g class=${pohled}><circle cx="-38" cy="28" r="11" fill=${TMA} /><circle cx="38" cy="28" r="11" fill=${TMA} /></g>
  <path d=${smutny ? 'M-66-4L-22-16M66-4L22-16' : 'M-60-12H-20M60-12H20'} stroke="#9FB1C6" stroke-width="8" /><path d=${smutny ? 'M-20 72q20-18 40 0' : 'M-22 62q22 20 44 0'} fill="none" stroke="#FF8A98" stroke-width="8" /></g>`;
const Slzy = ({ x, y }) => [-1, 1].map(s => [0, 1].map(i => html`<g key=${s * 10 + i} transform=${`translate(${x + s * 44} ${y})`}><path class="po-slza" d="M0-16C14 4 12 16 0 16S-14 4 0-16z" fill="#7FB8E6" style=${{ animationDelay: -(i * 0.5 + (s > 0 ? 0.25 : 0)) + 's' }} /></g>`));
const Pneumatika = () => html`<g stroke-linecap="round"><circle r="112" fill="#1A2028" stroke="#5F7188" stroke-width="7" />${Array.from({ length: 12 }, (_, i) => html`<path key=${i} d="M0-111V-94" stroke="#5F7188" stroke-width="13" transform=${`rotate(${i * 30})`} />`)}<circle r="70" fill="#C9D6E2" stroke="#5F7188" stroke-width="7" />
  <circle cx="-24" cy="-16" r="14" fill="#FFF" stroke=${TMA} stroke-width="4" /><circle cx="24" cy="-16" r="14" fill="#FFF" stroke=${TMA} stroke-width="4" /><path d="M-26-15v1M22-15v1" stroke=${TMA} stroke-width="10" /><path d="M0 14Q-20 2-50 26Q-20 40 0 24Q20 40 50 26Q20 2 0 14z" fill="#6B4423" /></g>`;
const Kachna = () => html`<g stroke="#A87A00" stroke-width="7" stroke-linejoin="round"><path d="M-110 20Q-120 96-20 96T100 30Q120-10 96-20Q66 10 20-4Q-60-20-110 20z" fill="#F4D13A" /><circle cx="-52" cy="-56" r="62" fill="#F4D13A" /><path d="M-106-60L-154-46L-108-28z" fill="#EE7F22" /><circle cx="-70" cy="-70" r="12" fill=${TMA} stroke="none" /><path d="M-92-94l-14-12M-78-100l-6-16" stroke-linecap="round" /><path d="M6 34Q44 54 74 26" fill="none" stroke-linecap="round" /></g>`;
// Hokejka s obličejem, počátek dole u čepele, výška 400.
const Hul = ({ tvar }) => html`<g stroke-linecap="round" stroke-linejoin="round"><path d="M40-400L0-20H-110" fill="none" stroke="#5E3A17" stroke-width="42" /><path d="M40-400L0-20H-110" fill="none" stroke="#C98A45" stroke-width="28" /><path d="M-60-20H-108" stroke=${TMA} stroke-width="28" /><path d="M40-400L36-360" stroke="#FFF" stroke-width="28" />${tvar}</g>`;

export default {
  Scena: () => html`
    <g class="zaber z0"><rect width="1600" height="900" fill="#143352" /><rect y="330" width="1600" height="570" fill="#DCEBF5" /><path d="M0 330H1600" stroke="#C8102E" stroke-width="16" /><${Retez} />
      <g transform="translate(720 590) scale(1.45)"><g class="po-ujma"><${PukTvar} /><g transform="translate(-60 -40) rotate(-18)"><rect x="-44" y="-13" width="88" height="26" rx="13" fill="#F3C5A3" stroke="#B87C55" stroke-width="4" /></g></g></g>
      <g transform="translate(1180 30)"><g class="po-svih"><path d="M0 0V600H-130" fill="none" stroke="#5E3A17" stroke-width="54" stroke-linecap="round" stroke-linejoin="round" /><path d="M0 0V600H-130" fill="none" stroke="#C98A45" stroke-width="38" stroke-linecap="round" stroke-linejoin="round" /><path d="M-70 600H-128" stroke=${TMA} stroke-width="38" stroke-linecap="round" /></g></g>
      <g transform="translate(910 500)"><path class="po-raz" d="M0-110L26-40L98-66L56 0L112 44L36 40L20 112L-20 46L-90 70L-54 6L-108-40L-36-36z" fill="#F4D13A" stroke="#C8102E" stroke-width="9" stroke-linejoin="round" /></g>
      <g transform="translate(300 260)"><rect x="-190" y="-110" width="380" height="240" rx="20" fill="#071120" stroke="#D9A441" stroke-width="8" /><text y="-36" text-anchor="middle" font-size="60" fill="#D9A441">DNES RAN</text>${[812, 813, 814, 815].map((n, i) => html`<text key=${n} class=${'po-pocet' + (n === 815 ? ' po-dost' : '')} y="96" text-anchor="middle" font-size="140" fill="#FFF" style=${{ animationDelay: i ? 0.45 + (i - 1) * 0.9 + 's' : '0s', animationDuration: i ? '.9s' : '.45s' }}>${n}</text>`)}</g>
    </g>

    <g class="zaber z1"><rect width="1600" height="900" fill="#CFE3D6" /><rect y="640" width="1600" height="260" fill="#8A6A4A" /><g transform="translate(800 180)"><rect x="-110" y="-90" width="220" height="170" fill="#FFF" stroke="#6B4423" stroke-width="12" /><path d="M-60 40Q-20-60 0 10T70-40" fill="none" stroke="#2F6FB0" stroke-width="12" stroke-linecap="round" /></g>
      <g stroke="#0F3D2E" stroke-width="9" stroke-linejoin="round"><path d="M130 690V360Q130 300 200 300T280 360V520H880Q930 520 930 570V690z" fill="#23765A" /><path d="M280 520H880Q930 520 930 570V610H200V560Q220 520 280 520z" fill="#2E9470" /><path d="M170 690v44M890 690v44" stroke-width="24" /></g><g transform="rotate(-14 330 450)"><rect x="235" y="400" width="190" height="130" rx="40" fill="#FFF" stroke="#0F3D2E" stroke-width="8" /></g>
      <g transform="translate(520 425) rotate(-8) scale(1.25)"><g class="po-vzlyk"><${PukTvar} /></g></g><${Slzy} x=${525} y=${480} />
      <path d="M1130 720V400Q1130 340 1190 340H1370Q1430 340 1430 400V720z" fill="#8E3B2A" stroke="#4A1B0A" stroke-width="9" /><g transform="translate(1270 735) scale(1.55)"><g class="po-kyve"><${Figurka} dres="#4A5B78" tvar="klid" /><g fill="#FFF" fill-opacity=".5" stroke=${TMA} stroke-width="5"><circle cx="-14" cy="-211" r="13" /><circle cx="14" cy="-211" r="13" /></g></g><g transform="translate(-62 -120) rotate(-12)"><rect x="-34" y="-44" width="68" height="84" fill="#FFF" stroke=${TMA} stroke-width="5" /><path class="po-pise" d="M-20-24H20M-20-6H20M-20 12H8" stroke="#2F6FB0" stroke-width="5" /></g></g>
      <g transform="translate(1080 220)"><g class="po-hmm"><path d="M-130-70H130V50H100L120 100L50 50H-130z" fill="#FFF" stroke=${TMA} stroke-width="8" stroke-linejoin="round" /><text y="22" text-anchor="middle" font-size="86" fill=${TMA}>HMMM.</text></g></g>
    </g>

    <g class="zaber z2"><rect width="1600" height="900" fill="#B7D0C0" /><path d=${Array.from({ length: 14 }, (_, i) => `M${60 + i * 120} 0V900`).join('')} stroke="#C6DBCD" stroke-width="40" />
      <rect x="300" y="90" width="1000" height="600" rx="14" fill="#D9A441" stroke="#7A4A14" stroke-width="10" /><rect x="350" y="140" width="900" height="500" fill="#F7EFD9" stroke="#7A4A14" stroke-width="8" /><path d="M350 540H1250V640H350z" fill="#E3D2A6" />
      <text x="800" y="672" text-anchor="middle" font-size="36" fill="#5E3A17">RODINA, LÉTO</text><circle cx="530" cy="430" r="112" fill="none" stroke="#B59A5E" stroke-width="7" stroke-dasharray="20 16" />
      <g transform="translate(1060 450)"><${Kachna} /><g transform="translate(-76 -40)"><path class="po-slzamamy" d="M0-14C12 4 10 14 0 14S-12 4 0-14z" fill="#7FB8E6" /></g></g><g transform="translate(790 500) scale(.75)"><${PukTvar} pohled="po-divase" /></g>
      <g transform="translate(530 430)"><g class="po-odjizdi"><g class="po-kutali"><${Pneumatika} /></g></g></g>
    </g>

    <g class="zaber z3"><rect width="1600" height="900" fill="#CFE3D6" /><rect y="480" width="1600" height="420" fill="#8A6A4A" /><${Retez} />
      <path d="M390 560V260Q390 200 450 200H1150Q1210 200 1210 260V560z" fill="#23765A" stroke="#0F3D2E" stroke-width="9" /><path d="M340 600V400Q340 360 380 360T430 400V440H1170V400Q1170 360 1215 360T1260 400V600z" fill="#2E9470" stroke="#0F3D2E" stroke-width="9" />
      <g transform="translate(620 370)"><g class="po-uhyba"><${PukTvar} smutny=${false} pohled="po-koka" /></g></g>
      <g transform="translate(1010 500)"><g class="po-kaje"><${Hul} tvar=${html`<g><circle cx="4" cy="-260" r="24" fill="#FFF" stroke=${TMA} stroke-width="5" /><circle cx="50" cy="-256" r="24" fill="#FFF" stroke=${TMA} stroke-width="5" /><path d="M-4-254v1M42-250v1" stroke=${TMA} stroke-width="16" /><path d="M-20-296L14-306M42-304L74-290" stroke=${TMA} stroke-width="8" /><path d="M6-208q16-12 32 0" fill="none" stroke="#7A1420" stroke-width="8" /></g>`} />
        <g transform="translate(-100 -170)"><path d="M0 70L-40-10M0 70V-20M0 70L40-10" stroke="#1F7A4D" stroke-width="9" /><path d="M-34 20H34L8 90H-8z" fill="#FFF" stroke=${TMA} stroke-width="6" />${[[-42, -18, '#C8102E'], [0, -34, '#F4D13A'], [42, -18, '#E58AA8']].map(([x, y, c]) => html`<g key=${x} transform=${`translate(${x} ${y})`} fill=${c} stroke=${TMA} stroke-width="4"><circle cx="-13" r="13" /><circle cx="13" r="13" /><circle cy="-13" r="13" /><circle cy="13" r="13" /><circle r="8" fill="#FFF" /></g>`)}</g></g></g>
    </g>`,
  css: `
.r-poradna .po-svih{animation:poradna-svih .9s infinite;}
.r-poradna .po-ujma{animation:poradna-ujma .9s infinite;}
.r-poradna .po-raz{opacity:0;animation:poradna-raz .9s infinite;}
.r-poradna .po-pocet{opacity:0;animation:poradna-pocet .9s steps(1);}
.r-poradna .po-dost{animation:poradna-pocet .9s steps(1) forwards;}
.r-poradna .po-vzlyk{animation:poradna-vzlyk .6s ease-in-out infinite;}
.r-poradna .po-slza{animation:poradna-slza 1s ease-in infinite;}
.r-poradna .po-kyve{animation:poradna-kyve 1.4s ease-in-out infinite;}
.r-poradna .po-pise{animation:poradna-pise .3s linear infinite alternate;}
.r-poradna .po-hmm{animation:poradna-pop .4s .9s cubic-bezier(.3,1.5,.5,1) both;}
.r-poradna .po-odjizdi{animation:poradna-odjizdi 1.5s .8s cubic-bezier(.5,0,.9,.7) both;}
.r-poradna .po-kutali{animation:poradna-kutali 1.5s .8s cubic-bezier(.5,0,.9,.7) both;}
.r-poradna .po-divase{animation:poradna-divase .8s .9s ease-in both;}
.r-poradna .po-slzamamy{opacity:0;animation:poradna-slza 1.1s 1.7s ease-in infinite;}
.r-poradna .po-uhyba{animation:poradna-uhyba 1.4s ease-in-out infinite;}
.r-poradna .po-koka{animation:poradna-koka 1.4s steps(1) infinite;}
.r-poradna .po-kaje{animation:poradna-kaje 1.8s ease-in-out infinite;}
@keyframes poradna-svih{0%{transform:rotate(-20deg);}30%{transform:rotate(-58deg);}50%{transform:rotate(12deg);}62%{transform:rotate(20deg);}100%{transform:rotate(-20deg);}}
@keyframes poradna-ujma{0%,48%{transform:none;}54%{transform:translateX(-50px) rotate(-12deg) scaleX(.82);}66%{transform:translateX(-34px) rotate(7deg);}100%{transform:none;}}
@keyframes poradna-raz{0%,48%{opacity:0;transform:scale(.3);}52%{opacity:1;transform:scale(1.2);}72%{opacity:1;transform:scale(1);}80%,100%{opacity:0;transform:scale(1);}}
@keyframes poradna-pocet{0%,100%{opacity:1;}}
@keyframes poradna-vzlyk{45%{transform:translateY(7px) scaleY(.95);}}
@keyframes poradna-slza{0%{opacity:0;transform:scale(.4);}20%{opacity:1;transform:none;}85%{opacity:1;}100%{opacity:0;transform:translateY(120px);}}
@keyframes poradna-kyve{50%{transform:rotate(3deg) translateY(4px);}}
@keyframes poradna-pise{to{transform:translate(3px,2px);}}
@keyframes poradna-pop{from{opacity:0;transform:scale(.3);}}
@keyframes poradna-odjizdi{to{transform:translate(-900px,90px);}}
@keyframes poradna-kutali{to{transform:rotate(-460deg);}}
@keyframes poradna-divase{from{transform:none;}to{transform:translateX(-10px);}}
@keyframes poradna-uhyba{0%,100%{transform:none;}50%{transform:translateX(-24px) rotate(-4deg);}}
@keyframes poradna-koka{0%{transform:translateX(9px);}70%{transform:translateX(0);}85%{transform:translateX(9px);}}
@keyframes poradna-kaje{0%,100%{transform:none;}50%{transform:translateX(-22px) rotate(-5deg);}}
`,
};
