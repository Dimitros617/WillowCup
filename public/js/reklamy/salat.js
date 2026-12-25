// Bramborový salát Přesilovka: rodinný spor o recept, který musí rozhodnout video.
import { html } from '../lib.js';
import { Figurka, Retez, Stromek, Snih } from './kulisy.js';

// Mísa salátu: počátek dole uprostřed, šířka 260, výška asi 170.
const KOSTKY = [[-84, -112, '#F6DC83'], [-52, -136, '#E8842C'], [-20, -118, '#F6DC83'], [-8, -156, '#F6DC83'], [18, -132, '#6DA83A'], [46, -146, '#F6DC83'], [58, -114, '#E8842C'], [88, -118, '#F6DC83'], [-62, -106, '#6DA83A'], [26, -106, '#E98BA0']];
const Misa = ({ barva = '#2B6CB0', napis, smutna }) => html`<g stroke-linejoin="round" stroke-linecap="round">
  <path d="M-120-96Q-96-150-40-160Q0-186 44-164Q100-150 120-96z" fill="#FBF0C4" stroke="#A98A3A" stroke-width="7" />
  ${KOSTKY.map(([x, y, c], i) => html`<rect key=${i} x=${x - 11} y=${y - 11} width="22" height="22" rx="4" transform=${`rotate(${i * 37} ${x} ${y})`} fill=${c} stroke="#8A6D25" stroke-width="3" />`)}
  <path d="M-126-96H126Q118-14 56-4H-56Q-118-14-126-96z" fill=${barva} stroke="#0E2238" stroke-width="7" /><rect x="-138" y="-108" width="276" height="22" rx="11" fill="#FFF" stroke="#0E2238" stroke-width="6" />
  ${napis && html`<text y="-32" text-anchor="middle" font-size="50" fill="#FFF">${napis}</text>`}
  ${smutna && html`<g class="smutek"><circle cx="-26" cy="-134" r="15" fill="#FFF" stroke="#0E2238" stroke-width="4" /><circle cx="26" cy="-134" r="15" fill="#FFF" stroke="#0E2238" stroke-width="4" /><circle cx="-26" cy="-128" r="7" fill="#0E2238" /><circle cx="26" cy="-128" r="7" fill="#0E2238" /><path d="M-46-150L-18-160M46-150L18-160" stroke="#0E2238" stroke-width="6" /></g>`}
</g>`;
// Příbuzný v zástěře: počátek dole uprostřed, výška asi 310. Paže si kreslí scéna.
const Pribuzny = ({ saty, vlasy, knir }) => html`<g stroke-linejoin="round" stroke-linecap="round">
  ${!knir && html`<circle cy="-296" r="24" fill=${vlasy} stroke="#0E2238" stroke-width="6" />`}
  <path d="M-52-164Q0-186 52-164L84 0H-84z" fill=${saty} stroke="#0E2238" stroke-width="7" /><path d="M-30-150H30L48-4H-48z" fill="#FFF" /><path d="M-30-150L-22-174M30-150L22-174" stroke="#FFF" stroke-width="9" />
  <circle cy="-226" r="52" fill="#F3C5A3" stroke="#0E2238" stroke-width="6" /><path d=${knir ? 'M-52-222Q-62-262-40-268L-38-236zM52-222Q62-262 40-268L38-236z' : 'M-56-214Q-68-286 0-286Q68-286 56-214Q46-256 0-258Q-46-256-56-214z'} fill=${vlasy} stroke="#0E2238" stroke-width="5" />
  <circle cx="-20" cy="-224" r="14" fill="#FFF" stroke="#0E2238" stroke-width="4" /><circle cx="20" cy="-224" r="14" fill="#FFF" stroke="#0E2238" stroke-width="4" /><g class="zor"><circle cx="-20" cy="-223" r="6" fill="#0E2238" /><circle cx="20" cy="-223" r="6" fill="#0E2238" /></g>
  <path d="M-38-248L-8-238M38-248L8-238" stroke="#0E2238" stroke-width="7" />
  ${knir ? html`<path d="M0-204Q-34-206-38-188Q-16-184 0-196Q16-184 38-188Q34-206 0-204z" fill=${vlasy} stroke="#0E2238" stroke-width="4" />` : html`<path d="M-14-192Q0-202 14-192" fill="none" stroke="#7A1420" stroke-width="6" />`}
</g>`;
const RODINA = [{ saty: '#7A4A9C', vlasy: '#D5DCE4' }, { saty: '#23765A', vlasy: '#6B4423', knir: true }, { saty: '#C8102E', vlasy: '#C9702A' }];
const Okurka = () => html`<g transform="rotate(-28)"><rect x="-64" y="-24" width="128" height="48" rx="24" fill="#6DA83A" stroke="#33591A" stroke-width="7" /><path d="M-38-8h10M-10 8h10M14-9h10M36 5h8" stroke="#33591A" stroke-width="6" stroke-linecap="round" /></g>`;
const Pokoj = () => html`<g><rect width="1600" height="900" fill="#7E2F3C" />${Array.from({ length: 10 }, (_, i) => html`<rect key=${i} x=${i * 160 + 40} width="80" height="700" fill="#8B3845" />`)}</g>`;
const Led = () => html`<g><rect width="1600" height="900" fill="#143352" /><rect y="270" width="1600" height="150" fill="#F7FAFD" /><path d="M0 270H1600" stroke="#C8102E" stroke-width="14" /><rect y="396" width="1600" height="26" fill="#E9B949" /><rect y="420" width="1600" height="480" fill="#DCEBF5" /></g>`;

export default {
  Scena: () => html`
    <defs><clipPath id="salat-obraz"><rect x="390" y="110" width="820" height="480" rx="10" /></clipPath><clipPath id="salat-sklo"><circle r="118" /></clipPath></defs>
    <g class="zaber z0"><${Pokoj} /><${Retez} />
      ${RODINA.map((p, i) => html`<g key=${i} transform=${`translate(${300 + i * 500} 610) scale(1.25)`}>
        <g class="cedule" style=${{ animationDelay: .3 + i * .6 + 's' }}><path d="M108 0V-330" stroke="#A8692B" stroke-width="14" /><rect x="-164" y="-424" width="328" height="86" rx="10" fill="#FFF" stroke="#C8102E" stroke-width="8" /><text y="-365" text-anchor="middle" font-size="48" fill="#C8102E">JEDINÝ SPRÁVNÝ</text><path d="M48-146L108-124" stroke="#0E2238" stroke-width="36" stroke-linecap="round" /><path d="M48-146L108-124" stroke=${p.saty} stroke-width="24" stroke-linecap="round" /><circle cx="110" cy="-124" r="17" fill="#F3C5A3" stroke="#0E2238" stroke-width="5" /></g>
        <g class="funi" style=${{ animationDelay: i * -.3 + 's' }}><${Pribuzny} ...${p} /></g></g>`)}
      <path d="M0 590H1600V900H0z" fill="#FFF" /><path d="M0 590H1600" stroke="#B9CADB" stroke-width="12" /><path d=${'M0 690' + 'l40 34l40-34'.repeat(20)} fill="none" stroke="#C8102E" stroke-width="8" />
      ${['#7A4A9C', '#23765A', '#C8102E'].map((c, i) => html`<g key=${c} transform=${`translate(${300 + i * 500} 680) scale(.95)`}><g class="poskok" style=${{ animationDelay: .35 + i * .6 + 's' }}><${Misa} barva=${c} /></g></g>`)}
    </g>
    <g class="zaber z1"><${Led} /><${Retez} /><path d="M660 422L600 900" stroke="#C8102E" stroke-width="18" opacity=".7" />
      <rect x="860" y="190" width="660" height="500" fill="#0B1D31" stroke="#0E2238" stroke-width="14" /><rect x="960" y="110" width="460" height="92" rx="12" fill="#C8102E" stroke="#FFF" stroke-width="7" /><text x="1190" y="178" text-anchor="middle" font-size="66" fill="#FFF">TRESTNÁ LAVICE</text>
      <path d="M920 690V600M1460 690V600" stroke="#6B4423" stroke-width="26" /><path d="M885 600H1495" stroke="#A8692B" stroke-width="32" stroke-linecap="round" />
      ${[['S JOGURTEM', 1390, '#23765A'], ['BEZ CIBULE', 1190, '#8A5A12'], ['S JABLKEM', 990, '#7A4A9C']].map(([t, x, c], i) => html`<g key=${t} transform=${`translate(${x} 586) scale(.7)`}><g class="let" style=${{ '--x': (470 - x) / .7 + 'px', animationDelay: .3 + (2 - i) * .62 + 's' }}><${Misa} barva=${c} napis=${t} smutna=${true} /></g></g>`)}
      <path d="M860 690V190M1520 690V190" stroke="#C9D6E4" stroke-width="14" /><path d="M900 300L960 220M930 330L1010 224" stroke="#FFF" stroke-width="8" opacity=".25" />
      <g transform="translate(260 700) scale(1.35)"><g class="funi"><${Pribuzny} ...${RODINA[0]} /></g>
        <g transform="translate(0 -146)"><g class="svih"><path d="M44 0L74 62M-44 0L58 56" stroke="#0E2238" stroke-width="36" stroke-linecap="round" /><path d="M44 0L74 62M-44 0L58 56" stroke="#7A4A9C" stroke-width="24" stroke-linecap="round" /><path d="M52 20L112 136H154" fill="none" stroke="#A8692B" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" /><circle cx="62" cy="44" r="16" fill="#F3C5A3" stroke="#0E2238" stroke-width="5" /><circle cx="76" cy="68" r="16" fill="#F3C5A3" stroke="#0E2238" stroke-width="5" /></g></g></g>
    </g>
    <g class="zaber z2"><${Led} /><${Retez} />
      <path d="M800 600V700M640 706H960" stroke="#0E2238" stroke-width="34" stroke-linecap="round" /><rect x="366" y="86" width="868" height="528" rx="28" fill="#0B0F14" stroke="#4A5B78" stroke-width="10" />
      <g clip-path="url(#salat-obraz)"><rect x="390" y="110" width="820" height="480" fill="#BFDDF0" /><rect x="390" y="530" width="820" height="60" fill="#F7FAFD" />
        <g transform="translate(900 560) scale(1.5)"><${Misa} /></g><path d="M705 110V590" stroke="#C8102E" stroke-width="8" stroke-dasharray="22 14" />
        <g class="okurka"><${Okurka} /></g>
        <path class="radky" d=${Array.from({ length: 14 }, (_, i) => `M390 ${120 + i * 36}H1210`).join('')} stroke="#FFF" stroke-width="5" opacity=".3" /></g>
      <g class="rec"><circle cx="436" cy="152" r="16" fill="#E5484D" /></g><text x="466" y="169" font-size="48" fill="#0E2238">VIDEO</text><text class="zpomal" x="1184" y="169" text-anchor="end" font-size="48" fill="#C8102E">ZPOMALENĚ</text>
      <g class="lupa"><path d="M84 84L176 176" stroke="#6B4423" stroke-width="34" stroke-linecap="round" /><circle r="122" fill="#E8F4FB" /><g clip-path="url(#salat-sklo)"><g transform="scale(1.45)"><${Okurka} /></g><path d="M-80-30Q-66-76-26-92" fill="none" stroke="#FFF" stroke-width="14" stroke-linecap="round" /></g><circle r="122" fill="none" stroke="#0E2238" stroke-width="18" /></g>
      <g transform="translate(190 700) scale(1.15)"><g class="jasot"><${Pribuzny} ...${RODINA[0]} /><path d="M-50-150L-16-116M50-150L16-116" stroke="#0E2238" stroke-width="34" stroke-linecap="round" /><path d="M-50-150L-16-116M50-150L16-116" stroke="#7A4A9C" stroke-width="22" stroke-linecap="round" /><circle cx="-10" cy="-112" r="16" fill="#F3C5A3" stroke="#0E2238" stroke-width="5" /><circle cx="12" cy="-112" r="16" fill="#F3C5A3" stroke="#0E2238" stroke-width="5" /></g></g>
      <g transform="translate(1400 700) scale(1.4)"><g class="kyv"><${Figurka} dres="#F7FAFD" pruh="#0E2238" tvar="klid" /><path d="M-28-168V-92M-10-172V-88M10-172V-88M28-168V-92" stroke="#0E2238" stroke-width="9" /><path d="M-42-206Q-44-258 0-258Q44-258 42-206" fill="none" stroke="#C8102E" stroke-width="9" /><rect x="-54" y="-222" width="20" height="36" rx="9" fill="#C8102E" /><rect x="34" y="-222" width="20" height="36" rx="9" fill="#C8102E" /></g></g>
      <g transform="translate(800 640) rotate(-4)"><g class="verdikt"><rect x="-300" y="-66" width="600" height="132" rx="16" fill="#1F7A4D" stroke="#FFF" stroke-width="10" /><text y="31" text-anchor="middle" font-size="90" fill="#FFF">OKURKA UZNÁNA</text></g></g>
    </g>
    <g class="zaber z3"><rect width="1600" height="900" fill="#0E2440" />
      ${[[440, 170, '#F4D998'], [610, 110, '#E5484D'], [1080, 140, '#7FB8FF']].map(([x, y, c], i) => html`<g key=${x} transform=${`translate(${x} ${y})`}><g class="ohnostroj" style=${{ animationDelay: 1.7 + i * .35 + 's' }}>${Array.from({ length: 12 }, (_, k) => html`<path key=${k} d="M0-34V-96" transform=${`rotate(${k * 30})`} stroke=${c} stroke-width="11" stroke-linecap="round" />`)}</g></g>`)}
      <${Snih} kolik=${18} /><${Retez} /><rect y="480" width="1600" height="420" fill="#FFF" /><path d="M0 480H1600" stroke="#C8102E" stroke-width="14" />
      <g transform="translate(240 500) scale(1.1)"><${Stromek} /></g>
      <g transform="translate(800 525) scale(2.1)"><g class="pyse"><${Misa} barva="#C8102E" /><path d="M0-84l10 22 24 3-18 16 5 24-21-12-21 12 5-24-18-16 24-3z" fill="#F4D998" stroke="#8A6D25" stroke-width="4" /></g></g>
      <g transform="translate(1320 330)"><path d="M-60 170L-80 200M60 170L80 200" stroke="#6B4423" stroke-width="16" stroke-linecap="round" /><rect x="-130" y="-140" width="260" height="310" rx="16" fill="#FFF" stroke="#0E2238" stroke-width="8" /><path d="M-126-60V-124Q-126-136-114-136H114Q126-136 126-124V-60z" fill="#C8102E" /><text y="-76" text-anchor="middle" font-size="50" fill="#FFF">PROSINEC</text>
        ${[24, 25, 26, 27, 28, 29, 30, 31].map((d, i) => html`<text key=${d} class=${d === 31 ? 'den posledni' : 'den'} y="120" text-anchor="middle" font-size="180" fill="#0E2238" style=${{ animationDelay: i * .22 + 's' }}>${d}</text>`)}</g>
    </g>`,
  css: `
.r-salat .cedule{animation:salat-cedule .4s cubic-bezier(.3,1.5,.5,1) both;}
.r-salat .funi{transform-origin:0 0;animation:salat-funi .9s ease-in-out infinite;}
.r-salat .z0 .zor{animation:salat-zor 1.6s ease-in-out infinite;}
.r-salat .poskok{animation:salat-poskok .4s ease-out both;}
.r-salat .let{animation:salat-let .6s linear both;}
.r-salat .smutek{animation:salat-smutek 2s ease-in-out infinite;}
.r-salat .svih{animation:salat-svih .62s 3 both;}
.r-salat .okurka{animation:salat-okurka 1.8s linear both;}
.r-salat .lupa{animation:salat-lupa 1.8s linear both;}
.r-salat .zpomal{animation:salat-jev .01s .6s both,salat-blik .7s .6s steps(1) 9;}
.r-salat .rec{animation:salat-blik 1s steps(1) infinite;}
.r-salat .radky{animation:salat-radky .5s linear infinite;}
.r-salat .verdikt{animation:salat-razitko .3s 1.85s cubic-bezier(.3,1.5,.5,1) both;}
.r-salat .jasot{animation:salat-tres .14s 12 alternate,salat-skok .5s 2s ease-out infinite alternate;}
.r-salat .kyv{animation:salat-kyv 1.8s ease-in-out infinite;}
.r-salat .pyse{animation:salat-pyse 1.5s ease-in-out infinite;}
.r-salat .den{opacity:0;animation:salat-den .22s steps(1);}.r-salat .posledni{animation:salat-jev .01s both;}
.r-salat .ohnostroj{animation:salat-ohnostroj 1.3s ease-out infinite backwards;}
@keyframes salat-cedule{from{transform:translateY(420px);}}
@keyframes salat-funi{50%{transform:scale(1.02,1.03);}}
@keyframes salat-zor{0%,100%{transform:translateX(-6px);}50%{transform:translateX(6px);}}
@keyframes salat-poskok{40%{transform:translateY(-34px) rotate(-4deg);}}
@keyframes salat-let{0%{transform:translate(var(--x),150px);}25%{transform:translate(calc(var(--x)*.74),-200px) rotate(90deg);}50%{transform:translate(calc(var(--x)*.45),-330px) rotate(190deg);}75%{transform:translate(calc(var(--x)*.18),-230px) rotate(290deg);}92%{transform:translate(0,0) rotate(360deg) scale(1.1,.85);}100%{transform:rotate(360deg);}}
@keyframes salat-smutek{0%,80%,100%{transform:none;}90%{transform:translateY(4px);}}
@keyframes salat-svih{0%,100%{transform:rotate(0);}30%{transform:rotate(62deg);}48%{transform:rotate(0);}62%{transform:rotate(-38deg);}}
@keyframes salat-okurka{0%{transform:translate(430px,230px);}14%{transform:translate(560px,170px);}28%,32%{transform:translate(720px,330px);}33%{transform:translate(430px,230px);}62%{transform:translate(560px,170px);}95%,100%{transform:translate(720px,330px);}}
@keyframes salat-lupa{0%,32%{opacity:0;transform:translate(430px,230px);}33%{opacity:1;transform:translate(430px,230px);}62%{transform:translate(560px,190px);}95%,100%{opacity:1;transform:translate(720px,330px);}}
@keyframes salat-jev{from{opacity:0;}to{opacity:1;}}
@keyframes salat-blik{0%{opacity:1;}60%{opacity:.15;}}
@keyframes salat-radky{to{transform:translateY(36px);}}
@keyframes salat-razitko{from{opacity:0;transform:scale(2.4);}}
@keyframes salat-tres{from{transform:translateX(-3px);}to{transform:translateX(3px);}}
@keyframes salat-skok{to{transform:translateY(-46px);}}
@keyframes salat-kyv{50%{transform:rotate(-4deg);}}
@keyframes salat-pyse{50%{transform:scale(1.03);}}
@keyframes salat-den{0%,99%{opacity:1;}100%{opacity:0;}}
@keyframes salat-ohnostroj{0%{transform:scale(0);opacity:1;}60%{transform:scale(1.2);opacity:1;}100%{transform:scale(1.35);opacity:0;}}
`,
};
