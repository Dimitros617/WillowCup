// Kapr Gólman: adventní trénink ve vaně, kamenná tvář a nula na kontě.
import { html } from '../lib.js';
import { Puk, Retez } from './kulisy.js';

// Kapr hlavou doprava, střed v počátku, délka asi 460.
const Kapr = () => html`<g stroke-linejoin="round">
  <g class="ocas"><path d="M-150 0Q-230-90-262-84Q-236-10-262 84Q-230 90-150 10z" fill="#B8762A" stroke="#7A4A14" stroke-width="6" /></g>
  <path d="M-60-92Q10-170 90-96z" fill="#B8762A" stroke="#7A4A14" stroke-width="6" />
  <path d="M-170 0Q-60-120 80-104Q200-86 214 0Q200 92 80 106Q-60 120-170 0z" fill="#D9963C" stroke="#7A4A14" stroke-width="6" />
  <path d="M-130 26Q0 96 190 44Q140 100 60 104Q-60 100-130 26z" fill="#F4D9A0" />
  ${[-90, -40, 10].map(x => html`<path key=${x} d=${`M${x}-44q24 22 0 44M${x + 22} 0q24 22 0 44`} fill="none" stroke="#B8762A" stroke-width="6" />`)}
  <g class="ploutev"><path d="M20 40Q-10 110-56 112Q-40 60-10 30z" fill="#B8762A" stroke="#7A4A14" stroke-width="6" /></g>
  <circle cx="142" cy="-30" r="22" fill="#FFF" /><circle cx="148" cy="-28" r="10" fill="#0E2238" /><path d="M114-58h54" stroke="#7A4A14" stroke-width="9" stroke-linecap="round" />
  <path d="M206 26h-34" stroke="#7A4A14" stroke-width="8" stroke-linecap="round" /><path d="M180 40q4 26 20 34" stroke="#7A4A14" stroke-width="6" fill="none" stroke-linecap="round" />
  <g fill="none" stroke="#EDF3FA" stroke-width="8" stroke-linecap="round"><path d="M88-100Q70 0 92 102" /><path d="M96-62Q180-74 218-26M92 0H222M94 56Q170 74 212 36M150-88Q180 0 152 88" /></g>
</g>`;
const Vana = () => html`<g><path d="M330 470H1270Q1262 690 1130 700H470Q338 690 330 470z" fill="#F7FAFD" stroke="#B9CADB" stroke-width="8" /><rect x="296" y="440" width="1008" height="44" rx="22" fill="#FFF" stroke="#B9CADB" stroke-width="8" /><path d="M470 700l-24 44M1130 700l24 44" stroke="#D9A441" stroke-width="26" stroke-linecap="round" /></g>`;
const Dlazdice = () => html`<g><rect width="1600" height="900" fill="#8CC7DE" /><path d=${Array.from({ length: 16 }, (_, i) => `M${i * 110} 0V740`).join('') + Array.from({ length: 7 }, (_, i) => `M0 ${i * 110}H1600`).join('')} stroke="#A9D8EA" stroke-width="6" /><rect y="740" width="1600" height="160" fill="#2F6F8C" /></g>`;

export default {
  Scena: () => html`
    <g class="zaber z0 z1"><${Dlazdice} /><${Retez} /></g>
    <g class="zaber z0">
      <g transform="translate(130 -20)"><rect x="1180" y="120" width="210" height="230" rx="14" fill="#FFF" /><rect x="1180" y="120" width="210" height="60" rx="14" fill="#C8102E" /><text x="1285" y="163" text-anchor="middle" font-size="36" fill="#FFF">PROSINEC</text>
        ${[1, 6, 13, 19, 24].map((d, i) => html`<text key=${d} class="den" x="1285" y="308" text-anchor="middle" font-size="130" fill="#0E2238" style=${{ animationDelay: i * 0.5 + 's' }}>${d}</text>`)}</g>
      <g class="plave"><g class="obrat"><${Kapr} /></g></g>
      <clipPath id="kapr-vana"><rect x="318" y="300" width="964" height="180" /></clipPath><g clip-path="url(#kapr-vana)"><path class="hladina" d=${'M100 400' + 'q50-26 100 0t100 0'.repeat(7) + 'V480H100z'} fill="#3D9CC4" opacity=".75" /></g>
      <${Vana} />
    </g>
    <g class="zaber z1">
      <g transform="translate(800 400) scale(1.55)"><g class="dycha"><${Kapr} /></g></g>
      ${[['NEBREČÍ', 250, 560, -8], ['NESIMULUJE', 1290, 300, 7], ['NEPROTESTUJE', 1200, 640, -5]].map(([t, x, y, r], i) => html`<g key=${t} transform=${`translate(${x} ${y}) rotate(${r})`}><g class="razitko" style=${{ animationDelay: 0.35 + i * 0.75 + 's' }}><rect x="-205" y="-52" width="410" height="104" rx="14" fill="#FFF" stroke="#C8102E" stroke-width="10" /><text y="24" text-anchor="middle" font-size="70" fill="#C8102E">${t}</text></g></g>`)}
    </g>
    <g class="zaber z2 z3"><rect width="1600" height="900" fill="#DCEBF5" /><rect width="1600" height="330" fill="#143352" /><path d="M0 330H1600" stroke="#C8102E" stroke-width="16" /><${Retez} />
      <path d="M420 690V190Q420 160 450 160H1150Q1180 160 1180 190V690" fill="#FFF" fill-opacity=".25" stroke="#C8102E" stroke-width="22" /><path d=${Array.from({ length: 11 }, (_, i) => `M${490 + i * 62} 172V690`).join('') + Array.from({ length: 8 }, (_, i) => `M430 ${230 + i * 60}H1170`).join('')} stroke="#FFF" stroke-width="4" opacity=".7" />
      <path d="M340 690H1260" stroke="#C8102E" stroke-width="10" /></g>
    <g class="zaber z2">
      <g transform="translate(790 450) scale(1.35)"><g class="chyta"><${Kapr} /></g></g>
      ${[0, 1, 2].map(i => html`<g key=${i} class=${'strela s' + i}><g transform="scale(1.7)"><${Puk} /></g></g>`)}
      <g transform="translate(1390 440)"><g class="nula"><rect x="-120" y="-120" width="240" height="230" rx="18" fill="#071120" stroke="#D9A441" stroke-width="8" /><text y="-62" text-anchor="middle" font-size="42" fill="#D9A441">GÓLY</text><text y="82" text-anchor="middle" font-size="170" fill="#FFF">0</text></g></g>
    </g>
    <g class="zaber z3">
      <g transform="translate(800 250) scale(1.15)"><g class="pyse"><${Kapr} /><path d="M60 96L96 170L132 90" fill="none" stroke="#C8102E" stroke-width="16" /><circle cx="96" cy="186" r="38" fill="#D9A441" stroke="#F4D998" stroke-width="7" /><text x="96" y="204" text-anchor="middle" font-size="50" fill="#0A1524">1</text></g></g>
    </g>`,
  css: `
.r-kapr .plave{animation:kapr-plave 5.2s ease-in-out infinite;}
.r-kapr .obrat{animation:kapr-obrat 5.2s steps(1) infinite;}
.r-kapr .ocas{transform-origin:-150px 0;animation:kapr-ocas .35s ease-in-out infinite alternate;}
.r-kapr .hladina{animation:kapr-vlna 1.6s linear infinite;}
.r-kapr .den{opacity:0;animation:kapr-den .5s steps(1) forwards;}
.r-kapr .den:last-child{animation-name:kapr-stedry;}
.r-kapr .dycha{animation:kapr-dych 2.4s ease-in-out infinite;}
.r-kapr .razitko{animation:kapr-razitko .3s cubic-bezier(.3,1.5,.5,1) both;}
.r-kapr .strela{animation:.8s linear both;}
.r-kapr .s0{animation-name:kapr-s0;}.r-kapr .s1{animation-name:kapr-s1;animation-delay:.75s;}.r-kapr .s2{animation-name:kapr-s2;animation-delay:1.5s;}
.r-kapr .chyta{animation:kapr-chyta 2.3s ease-in-out both;}
.r-kapr .nula{animation:kapr-razitko .4s 2.2s cubic-bezier(.3,1.5,.5,1) both;}
.r-kapr .pyse{animation:kapr-dych 1.6s ease-in-out infinite;}
@keyframes kapr-plave{0%,100%{transform:translate(560px,400px);}48%{transform:translate(1030px,385px);}52%{transform:translate(1030px,400px);}}
@keyframes kapr-obrat{0%{transform:none;}50%{transform:scaleX(-1);}}
@keyframes kapr-ocas{from{transform:scaleX(1);}to{transform:scaleX(.55);}}
@keyframes kapr-vlna{to{transform:translateX(100px);}}
@keyframes kapr-den{0%,99%{opacity:1;}100%{opacity:0;}}
@keyframes kapr-stedry{0%,100%{opacity:1;}}
@keyframes kapr-dych{50%{transform:scale(1.035);}}
@keyframes kapr-razitko{from{opacity:0;transform:scale(2.4);}}
@keyframes kapr-s0{0%{transform:translate(-80px,820px);}50%{transform:translate(520px,300px);}100%{transform:translate(-120px,60px);}}
@keyframes kapr-s1{0%{transform:translate(1700px,820px);}50%{transform:translate(1080px,560px);}100%{transform:translate(1720px,300px);}}
@keyframes kapr-s2{0%{transform:translate(800px,1000px);}50%{transform:translate(800px,250px);}100%{transform:translate(620px,-140px);}}
@keyframes kapr-chyta{0%,100%{transform:none;}17%{transform:translate(-90px,-70px) rotate(-18deg);}33%{transform:none;}50%{transform:translate(90px,60px) rotate(14deg);}66%{transform:none;}83%{transform:translate(0,-90px) rotate(-6deg);}}
`,
};
