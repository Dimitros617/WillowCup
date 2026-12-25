// Babiččin řízek: figurka už nemůže, na led nastupuje řízek v housce.
import { html } from '../lib.js';
import { Figurka, Retez, Stromek, Snih } from './kulisy.js';

const SOUPER = { dres: '#2B6CB0', pruh: '#F4D998' };
// Řízek v housce: počátek dole mezi bruslemi, výška asi 300, šířka asi 340.
const Rizek = () => html`<g stroke-linejoin="round" stroke-linecap="round">
  <path d="M-46-70L-52-20M46-70L52-20" stroke="#8A4B14" stroke-width="26" /><path d="M-78-8h48M30-8h48" stroke="#111" stroke-width="18" />
  <path d="M120-110L176-14h50" fill="none" stroke="#A8692B" stroke-width="13" />
  <path d="M-118-112Q-124-56-80-54H80Q124-56 118-112z" fill="#E0A04A" stroke="#7A4A14" stroke-width="7" />
  <path d="M-172-134Q-186-168-140-166Q-60-182 10-170Q90-184 146-168Q190-160 174-130Q160-98 110-108Q50-92-10-104Q-80-92-124-104Q-164-102-172-134z" fill="#C97A1E" stroke="#6B3A0C" stroke-width="7" />
  <path d="M-146-134l12 6M-104-122l14-4M-60-128l10 8M-18-120l14-4M28-128l12 6M74-120l12-6M118-130l14 6M150-142l8 4M-124-148l10-4" stroke="#F0B65A" stroke-width="7" />
  <path d="M-126-160q18 26 36 4q18 26 36 4q18 26 36 4q18 26 36 4q18 26 36 4q18 26 36 4q18 22 36-6z" fill="#6DB33F" stroke="#3B7420" stroke-width="6" />
  <path d="M-124-162Q-126-286 0-290Q126-286 124-162Q0-150-124-162z" fill="#EDB25C" stroke="#7A4A14" stroke-width="7" />
  <path d="M-84-240Q-60-268-20-272" fill="none" stroke="#FBD893" stroke-width="12" /><path d="M20-268l12 4M62-256l10 8M50-272l10 4M92-232l6 8" stroke="#FFF1CF" stroke-width="7" />
  <circle cx="-34" cy="-212" r="17" fill="#FFF" /><circle cx="34" cy="-212" r="17" fill="#FFF" /><g class="oci"><circle cx="-34" cy="-210" r="8" fill="#0E2238" /><circle cx="34" cy="-210" r="8" fill="#0E2238" /></g>
  <path d="M-60-242L-16-230M60-242L16-230" stroke="#6B3A0C" stroke-width="10" /><path d="M-20-180Q4-174 24-186" fill="none" stroke="#6B3A0C" stroke-width="8" />
  <path d="M-160-124L-184-78M158-124L134-86" stroke="#8A4B14" stroke-width="22" /><circle cx="-186" cy="-74" r="17" fill="#0E2238" /><circle cx="132" cy="-86" r="17" fill="#0E2238" />
</g>`;
// Led s mantinelem; y = spodní hrana mantinelu.
const Hala = ({ y = 420 }) => html`<g><rect width="1600" height="900" fill="#143352" />
  ${Array.from({ length: 22 }, (_, i) => html`<circle key=${i} cx=${i * 76 + 10} cy=${y - 176 + i % 3 * 9} r="30" fill=${['#1D466D', '#23527D', '#193D60'][i % 3]} />`)}
  <rect y=${y - 160} width="1600" height="160" fill="#F7FAFD" /><path d=${`M0 ${y - 160}H1600`} stroke="#C8102E" stroke-width="14" /><rect y=${y - 26} width="1600" height="26" fill="#E9B949" />
  <rect y=${y} width="1600" height=${900 - y} fill="#DCEBF5" /><path d=${`M150 ${y}L20 900M1450 ${y}L1580 900`} stroke="#2B6CB0" stroke-width="14" opacity=".45" /></g>`;
const Drazka = ({ x1 = 60, x2 = 1540 }) => html`<path d=${`M${x1} 700H${x2}`} stroke="#5E7690" stroke-width="16" stroke-linecap="round" />`;
const Kapka = () => html`<path d="M0-20Q18 6 0 14Q-18 6 0-20z" fill="#4FA8DC" stroke="#1D6FA5" stroke-width="4" />`;

export default {
  Scena: () => html`
    <defs><mask id="rizek-kus" maskUnits="userSpaceOnUse" x="-320" y="-340" width="640" height="380"><rect x="-320" y="-340" width="640" height="380" fill="#FFF" /><g><circle cx="-168" cy="-166" r="44" /><circle cx="-128" cy="-196" r="40" /><circle cx="-128" cy="-140" r="38" /><circle cx="-180" cy="-122" r="40" /><circle cx="-190" cy="-78" r="34" /></g></mask>
      <clipPath id="rizek-vrata"><rect x="500" y="130" width="600" height="460" /></clipPath></defs>
    <g class="zaber z0"><${Hala} /><${Retez} /><${Drazka} />
      <g transform="translate(1400 420) scale(1.1)"><${Stromek} /></g>
      <g transform="translate(290 270)"><rect x="-170" y="-110" width="340" height="210" rx="18" fill="#071120" stroke="#D9A441" stroke-width="8" /><text y="-52" text-anchor="middle" font-size="42" fill="#D9A441">ZBÝVÁ</text>
        ${['0:59', '0:58', '0:57'].map((t, i) => html`<text key=${t} class=${'cas c' + i} y="72" text-anchor="middle" font-size="130" fill="#FF5A4F">${t}</text>`)}</g>
      <g transform="translate(800 712)"><ellipse class="louze" rx="230" ry="24" fill="#7CC4EA" /></g>
      <g transform="translate(800 690) scale(1.95)"><g class="vravora"><${Figurka} tvar="unava" cislo="9" /><path d="M-24-224h22M2-224h22" stroke="#B98A68" stroke-width="7" /><path d="M-6-190q0 26 9 26t9-26z" fill="#E5677A" stroke="#7A1420" stroke-width="3" />
        ${[[-48, -226, 0], [46, -232, .35], [-40, -190, .7], [44, -192, .15]].map(([x, y, d]) => html`<g key=${x + y} transform=${`translate(${x} ${y}) scale(.8)`}><g class=${x < 0 ? 'pot vlevo' : 'pot'} style=${{ animationDelay: d + 's' }}><${Kapka} /></g></g>`)}</g></g>
    </g>
    <g class="zaber z1"><${Hala} /><${Retez} />
      <rect x="560" y="150" width="480" height="270" fill="#0B1D31" stroke="#C8102E" stroke-width="12" /><rect x="650" y="96" width="300" height="70" rx="10" fill="#C8102E" /><text x="800" y="149" text-anchor="middle" font-size="54" fill="#FFF">STŘÍDAČKA</text>
      <path d="M620 400V350M980 400V350" stroke="#6B4423" stroke-width="20" /><path d="M590 340H1010" stroke="#A8692B" stroke-width="28" stroke-linecap="round" />
      <path d="M566 172L690 172M566 172L566 296M566 172L650 256M600 172Q604 206 566 206M640 172Q636 242 566 246M678 172Q668 276 566 284" fill="none" stroke="#C9D6E4" stroke-width="4" />
      <g transform="translate(90 0)"><g class="pavouk"><path d="M900-200V230" stroke="#C9D6E4" stroke-width="4" /><path d="M864 226l22 20M860 250h26M866 276l22-16M936 226l-22 20M940 250h-26M934 276l-22-16" stroke="#93A7BC" stroke-width="6" stroke-linecap="round" /><circle cx="900" cy="250" r="24" fill="#93A7BC" /><circle cx="892" cy="248" r="5" fill="#0B1D31" /><circle cx="908" cy="248" r="5" fill="#0B1D31" /></g></g>
      <${Drazka} />
      <g class="tlacenice">
        ${[1, 2, 3].map(i => html`<g key=${i} transform=${`translate(${650 + i * 185} 690) scale(-1.25 1.25)`}><g class="tlaci" style=${{ animationDelay: i * -.13 + 's' }}><${Figurka} ...${SOUPER} tvar="krik" /><path d="M-26-228l18 8M26-228l-18 8" stroke="#0E2238" stroke-width="6" /></g></g>`)}
        <g transform="translate(660 690) scale(1.25)"><g class="tlacen"><${Figurka} tvar="unava" cislo="9" /></g></g>
        <path d="M590 716q-40-34-64 0M560 716q-46-52-84 0" fill="#FFF" stroke="#B9CADB" stroke-width="6" />
      </g>
    </g>
    <g class="zaber z2"><${Hala} y=${590} /><${Retez} />
      <rect x="500" y="130" width="600" height="460" fill="#FFE9A8" />
      <g clip-path="url(#rizek-vrata)"><g transform="translate(800 400)"><g class="paprsky">${Array.from({ length: 12 }, (_, i) => html`<path key=${i} d="M0 0L-70-620H70z" transform=${`rotate(${i * 30})`} fill="#FFC83D" />`)}</g></g></g>
      <path class="zare" d="M500 590H1100L1290 760H310z" fill="#FFE08A" />
      <g transform="translate(800 585) scale(1.05)"><g class="ceka"><${Rizek} /></g></g>
      <g class="kridlo leve"><rect x="500" y="130" width="300" height="460" fill="#C8102E" stroke="#7A1420" stroke-width="8" /><rect x="535" y="170" width="230" height="170" rx="10" fill="#A50D25" /><rect x="535" y="380" width="230" height="170" rx="10" fill="#A50D25" /><circle cx="766" cy="360" r="15" fill="#F4D998" /></g>
      <g class="kridlo prave"><rect x="800" y="130" width="300" height="460" fill="#C8102E" stroke="#7A1420" stroke-width="8" /><rect x="835" y="170" width="230" height="170" rx="10" fill="#A50D25" /><rect x="835" y="380" width="230" height="170" rx="10" fill="#A50D25" /><circle cx="834" cy="360" r="15" fill="#F4D998" /></g>
      <path d="M500 590V130H1100V590" fill="none" stroke="#0E2238" stroke-width="18" /><rect x="640" y="66" width="320" height="76" rx="10" fill="#0E2238" stroke="#D9A441" stroke-width="6" /><text x="800" y="123" text-anchor="middle" font-size="54" fill="#FFF">STŘÍDAČKA</text>
      <g transform="translate(250 700) scale(1.2)"><g class="vravora"><${Figurka} tvar="unava" cislo="9" /></g></g>
      <g class="nastup"><${Rizek} /></g>
      ${[1245, 1410].map((x, i) => html`<g key=${x} transform=${`translate(${x} 700) scale(-1.1 1.1)`}><g class="uskok" style=${{ animationDelay: 1.6 + i * .1 + 's' }}><${Figurka} ...${SOUPER} tvar="krik" /></g></g>`)}
      ${[[-1, 640], [1, 960]].map(([s, x]) => html`<g key=${s} transform=${`translate(${x} 700) scale(${s} 1)`}><g class="triska"><path d="M0 10q10-50 40-30q20-50 50-14q40-24 50 44z" fill="#FFF" stroke="#B9CADB" stroke-width="6" /></g></g>`)}
    </g>
    <g class="zaber z3"><rect width="1600" height="900" fill="#0E2440" /><path d="M200-20L560 540H1040L620-20z" fill="#FFE9A8" opacity=".22" /><path d="M1400-20L1040 540H560L980-20z" fill="#FFE9A8" opacity=".22" />
      <rect y="470" width="1600" height="430" fill="#DCEBF5" /><path d="M0 470H1600" stroke="#C8102E" stroke-width="14" /><ellipse cx="800" cy="520" rx="380" ry="34" fill="#FFF3C9" />
      <${Snih} kolik=${18} /><${Retez} /><g transform="translate(230 490) scale(1.15)"><${Stromek} /></g><g transform="translate(1390 490) scale(1.15)"><${Stromek} /></g>
      <g transform="translate(830 520) scale(1.42)"><g class="hvezda"><g class="cely"><${Rizek} /></g><g class="nakousnuty" mask="url(#rizek-kus)"><${Rizek} /></g></g></g>
      <g transform="translate(445 520) scale(1.3)"><g class="mlsoun"><g class="cely"><${Figurka} tvar="krik" cislo="9" /></g><g class="nakousnuty"><${Figurka} tvar="usmev" cislo="9" /><g class="zvyka"><ellipse cx="25" cy="-196" rx="17" ry="14" fill="#F3B795" stroke="#C98A66" stroke-width="4" /><path d="M-10-184l6 4M6-180l6 3" stroke="#C97A1E" stroke-width="7" stroke-linecap="round" /></g></g></g></g>
    </g>`,
  css: `
.r-rizek .cas{opacity:0;animation:rizek-cas 1s steps(1);}.r-rizek .c1{animation-delay:1s;}.r-rizek .c2{animation:rizek-cas 1s 2s steps(1) infinite;}
.r-rizek .vravora{animation:rizek-vrav 2.3s ease-in infinite;}
.r-rizek .louze{animation:rizek-louze 2.6s ease-out both;}
.r-rizek .pot{animation:rizek-pot 1s linear infinite;}.r-rizek .vlevo{animation-name:rizek-potl;}
.r-rizek .pavouk{animation:rizek-pavouk 2s ease-out both,rizek-hup 1.4s 2s ease-in-out infinite;}
.r-rizek .tlacenice{animation:rizek-tlac 2.3s cubic-bezier(.3,.1,.5,1) both;}
.r-rizek .tlaci{animation:rizek-tlaci .4s ease-in-out infinite alternate;}
.r-rizek .tlacen{animation:rizek-tlacen .4s ease-in-out infinite alternate;}
.r-rizek .paprsky{animation:rizek-toc 14s linear infinite;}
.r-rizek .leve{transform-origin:500px 0;}.r-rizek .prave{transform-origin:1100px 0;}
.r-rizek .kridlo{animation:rizek-vrata .6s .25s cubic-bezier(.5,0,.3,1) both;}
.r-rizek .zare{animation:rizek-jev .5s .4s both;}
.r-rizek .nastup{animation:rizek-jev .01s 1.05s both,rizek-nastup 1.7s linear both,rizek-stoj 1.6s 1.7s ease-in-out infinite;}
.r-rizek .ceka{animation:rizek-zmiz .01s 1.05s both;}
.r-rizek .uskok{animation:rizek-uskok .5s cubic-bezier(.3,1.6,.5,1) both;}
.r-rizek .triska{transform-origin:0 10px;animation:rizek-triska .6s 1.6s ease-out both;}
.r-rizek .hvezda{animation:rizek-dych 1.4s ease-in-out infinite;}
.r-rizek .z3 .oci{animation:rizek-oci .2s 1.75s both;}
.r-rizek .mlsoun{animation:rizek-mls 2.2s ease-in-out both;}
.r-rizek .cely{animation:rizek-zmiz .01s 1.6s both;}.r-rizek .nakousnuty{animation:rizek-jev .01s 1.6s both;}
.r-rizek .zvyka{animation:rizek-zvyk .3s ease-in-out infinite alternate;}
@keyframes rizek-cas{0%,99%{opacity:1;}100%{opacity:0;}}
@keyframes rizek-vrav{0%{transform:rotate(-3deg);}30%{transform:rotate(7deg);}38%{transform:rotate(5deg);}72%{transform:rotate(-21deg);}80%{transform:rotate(-19deg);}88%{transform:rotate(6deg);}100%{transform:rotate(-3deg);}}
@keyframes rizek-louze{from{transform:scale(0);}}
@keyframes rizek-pot{0%{transform:none;opacity:1;}100%{transform:translate(46px,110px);opacity:0;}}
@keyframes rizek-potl{0%{transform:none;opacity:1;}100%{transform:translate(-46px,110px);opacity:0;}}
@keyframes rizek-pavouk{from{transform:translateY(-70px);}}
@keyframes rizek-hup{50%{transform:translateY(-14px);}}
@keyframes rizek-tlac{0%{transform:translateX(170px);}30%{transform:translateX(40px);}40%{transform:translateX(50px);}70%{transform:translateX(-130px);}78%{transform:translateX(-120px);}100%{transform:translateX(-250px);}}
@keyframes rizek-tlaci{from{transform:rotate(6deg);}to{transform:rotate(13deg);}}
@keyframes rizek-tlacen{from{transform:rotate(-14deg);}to{transform:rotate(-20deg);}}
@keyframes rizek-toc{to{transform:rotate(360deg);}}
@keyframes rizek-vrata{to{transform:scaleX(.12);}}
@keyframes rizek-jev{from{opacity:0;}to{opacity:1;}}
@keyframes rizek-zmiz{to{opacity:0;}}
@keyframes rizek-nastup{0%,62%{transform:translate(800px,585px) scale(1.05);}70%{transform:translate(800px,585px) scale(1.12,.94);}82%{transform:translate(800px,500px) scale(1.25);}94%{transform:translate(800px,705px) scale(1.6,1.2);}100%{transform:translate(800px,700px) scale(1.42);}}
@keyframes rizek-stoj{0%,100%{transform:translate(800px,700px) scale(1.42);}50%{transform:translate(800px,700px) scale(1.42,1.47);}}
@keyframes rizek-uskok{to{transform:translateX(-22px) rotate(-15deg);}}
@keyframes rizek-triska{0%{transform:scale(0);opacity:1;}60%{transform:scale(1.3);opacity:1;}100%{transform:translateX(60px) scale(1.4,.5);opacity:0;}}
@keyframes rizek-dych{50%{transform:scale(1,1.03);}}
@keyframes rizek-oci{to{transform:translateX(-9px);}}
@keyframes rizek-mls{0%,45%{transform:translateX(-60px);}72%{transform:translateX(10px) rotate(14deg);}82%{transform:translateX(10px) rotate(14deg);}100%{transform:none;}}
@keyframes rizek-zvyk{to{transform:translateY(5px);}}
`,
};
