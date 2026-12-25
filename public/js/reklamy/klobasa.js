// Klobása U Mantinelu: fronta v kruhu, trefa hořčicí a gól, který nikdo nevidí.
import { html } from '../lib.js';
import { Figurka, Puk, Snih, Retez } from './kulisy.js';

const OBRYS = '#5E1E0E', TMA = '#0E2238';
// Klobása vodorovně, střed v počátku, délka asi 400. Nakousnutá má vpravo řez.
const Klobasa = ({ kus }) => html`<g stroke-linecap="round" fill="none">
  <path d="M-150-14Q0 56 150-14" stroke=${OBRYS} stroke-width="100" /><path d="M-150-14Q0 56 150-14" stroke="#B5482A" stroke-width="86" />
  <path d="M-146-34Q0 32 146-34" stroke="#E08A5C" stroke-width="12" /><path d="M-104-22l-22 50M-44-4l-16 56M26-2l-6 58M94-18l6 56" stroke=${OBRYS} stroke-width="11" />
  ${kus ? html`<ellipse cx="172" cy="-24" rx="27" ry="44" transform="rotate(-24 172 -24)" fill="#F0B08E" stroke=${OBRYS} stroke-width="7" /><path d="M164-40v2M180-26v2M168-8v2" stroke="#FFF1E2" stroke-width="10" />` : html`<path d="M-198-32l-18-12M198-32l18-12" stroke=${OBRYS} stroke-width="12" />`}
</g>`;
// Postavy do fronty: počátek u nohou, výška asi 300.
const Fanda = ({ bunda, cepice, vous }) => html`<g stroke=${TMA} stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-26-70V-8M26-70V-8" stroke-width="34" /><path d="M-56-60L-48-168Q0-196 48-168L56-60z" fill=${bunda} /><path d="M-46-150Q-74-110-20-100M46-150Q74-110 20-100" fill="none" stroke-width="10" />
  <circle cy="-210" r="38" fill="#F3C5A3" /><path d="M-40-216C-40-272 40-272 40-216z" fill=${cepice} /><circle cy="-264" r="13" fill="#FFF" /><path d="M-40-176H40M26-172V-116" stroke=${cepice} stroke-width="20" />
  <path d="M-13-206v2M13-206v2" stroke-width="9" /><path d=${vous ? 'M-10-188h20' : 'M-11-190q11-9 22 0'} fill="none" stroke="#7A1420" /></g>`;
const Snehulak = () => html`<g stroke="#7E9BB5" stroke-width="6"><circle cy="-62" r="62" fill="#FFF" /><circle cy="-150" r="46" fill="#FFF" /><circle cy="-218" r="35" fill="#FFF" />
  <path d="M-32-246H32M-22-250V-292H22V-250z" fill="#0E2238" stroke=${TMA} stroke-width="8" /><path d="M0-216l40 9-40 7z" fill="#EE7F22" stroke="none" /><path d="M-14-226v2M14-226v2M0-160v2M0-134v2" stroke=${TMA} stroke-width="10" stroke-linecap="round" /><path d="M-44-158l-42-34M44-158l42-34" stroke="#6B4423" stroke-width="8" stroke-linecap="round" /></g>`;
const Mikulas = () => html`<g stroke=${TMA} stroke-width="6" stroke-linejoin="round"><path d="M74 0V-250q0-34-26-30-20 6-10 26" fill="none" stroke="#D9A441" stroke-width="10" stroke-linecap="round" />
  <path d="M-66 0L-44-172Q0-194 44-172L66 0z" fill="#C8102E" /><path d="M-12-150h24V0h-24z" fill="#F4D998" stroke="none" /><circle cy="-206" r="36" fill="#F3C5A3" /><path d="M-36-204Q-40-110 0-96Q40-110 36-204Q0-168-36-204z" fill="#FFF" />
  <path d="M-36-224L-30-276L0-314L30-276L36-224z" fill="#FFF" /><path d="M0-296v56M-16-270h32" stroke="#C8102E" stroke-width="8" /><path d="M-13-208v2M13-208v2" stroke-width="9" stroke-linecap="round" /></g>`;
const RADA = [() => html`<${Fanda} bunda="#2E7D5B" cepice="#C8102E" />`, () => html`<${Figurka} cislo="8" tvar="unava" />`, Snehulak, () => html`<${Fanda} bunda="#E0A92E" cepice="#2F6FB0" vous />`, Mikulas];

// Hlavní hrdina zblízka: počátek u krku, dres sahá pod okraj.
const Hrdina = ({ skvrna, tvar }) => html`<g stroke=${TMA} stroke-width="8" stroke-linejoin="round" stroke-linecap="round">
  <path d="M-150 20Q0-50 150 20Q236 50 252 210L270 620H-270L-252 210Q-236 50-150 20z" fill="#FFF" /><path d="M-172 230V620M172 230V620" fill="none" /><path d="M-168 330H168V392H-168z" fill="#C8102E" stroke="none" /><path d="M-62-14Q0 66 62-14" fill="#C8102E" />
  ${skvrna}<circle cy="-120" r="108" fill="#F3C5A3" /><path d="M-112-138C-118-290 118-290 112-138z" fill="#C8102E" /><path d="M-116-142H116" stroke="#FFF" stroke-width="34" /><circle cy="-262" r="30" fill="#FFF" />${tvar}</g>`;
const Skvrna = () => html`<path d="M0-74Q20-46 50-62Q52-30 88-26Q62 0 84 34Q48 32 38 58L34 118Q24 138 14 118L10 62Q-14 60-20 82Q-34 92-38 72L-36 44Q-64 46-82 26Q-56 4-78-22Q-44-28-42-58Q-18-46 0-74z" fill="#F2C21A" stroke="#A87A00" stroke-width="7" />`;
const Hala = ({ led = 330 }) => html`<g><rect width="1600" height="900" fill="#143352" /><rect y=${led} width="1600" height="600" fill="#DCEBF5" /><rect y=${led - 14} width="1600" height="80" fill="#FFF" /><path d=${`M0 ${led - 14}H1600`} stroke="#C8102E" stroke-width="16" /><path d=${`M0 ${led + 62}H1600`} stroke="#E0B93A" stroke-width="14" /></g>`;
const FAN = ['#C8102E', '#2F6FB0', '#E0A92E', '#2E7D5B', '#8A4FA0'];

export default {
  Scena: () => html`
    <g class="zaber z0"><rect width="1600" height="900" fill="#17375C" /><path d="M0 330Q400 260 800 320T1600 300V900H0z" fill="#9DBAD3" /><path d="M0 560Q800 520 1600 560V900H0z" fill="#EDF3FA" />
      <g transform="translate(0 470)"><g class="zpet">${[0, 1, 2, 3].map(k => RADA.map((_, i) => { const x = k * 500 + i * 100; return html`<g key=${x}><path d=${`M${x - 34} 0L${x - 28}-98Q${x}-116 ${x + 28}-98L${x + 34} 0z`} fill=${['#2E7D5B', '#C8102E', '#F7FAFD', '#E0A92E', '#A50D26'][i]} stroke="#3B5876" stroke-width="5" /><circle cx=${x} cy="-122" r="23" fill=${i === 2 ? '#F7FAFD' : '#E3BFA6'} stroke="#3B5876" stroke-width="5" /><path d=${i === 4 ? `M${x - 22}-132l6-28 16-22 16 22 6 28z` : `M${x - 24}-126q24-46 48 0z`} fill=${['#C8102E', '#C8102E', '#0E2238', '#2F6FB0', '#FFF'][i]} /></g>`; }))}</g></g>
      <g class="vpred"><g id="klobasa-rada">${RADA.map((P, i) => html`<g key=${i} transform=${`translate(${100 + i * 200} 730) scale(1.12)`}><g class="kolebe" style=${{ animationDelay: -i * 0.23 + 's' }}><${P} /></g></g>`)}</g><use href="#klobasa-rada" x="-1000" /><use href="#klobasa-rada" x="1000" /></g>
      <g stroke=${TMA} stroke-width="8" stroke-linejoin="round"><path d="M1160 250H1640V760H1160z" fill="#8A4B2A" /><path d="M1160 610H1640M1160 685H1640" stroke="#5F3018" /><path d="M1226 330H1640V540H1226z" fill="#FFE2A0" />
        <g transform="translate(1335 540)"><g class="kolebe"><path d="M-86 10Q-80-90 0-94Q80-90 86 10z" fill="#FFF" /><circle cy="-126" r="44" fill="#F3C5A3" /><path d="M-40-150q-30-50 14-54 26-24 52 0 44 4 14 54z" fill="#FFF" /><path d="M-15-128v2M15-128v2" stroke-width="10" stroke-linecap="round" /><path d="M-30-106q15-16 30 0q15-16 30 0" fill="none" stroke="#6B4423" stroke-width="12" stroke-linecap="round" /></g></g>
        <path d="M1200 536H1640V572H1200z" fill="#D9A441" /><g transform="translate(1500 510) scale(.38)"><${Klobasa} /></g>
        ${[0, 1, 2, 3, 4, 5].map(i => html`<path key=${i} d=${`M${1130 + i * 85} 250h85v60q-42 44-85 0z`} fill=${i % 2 ? '#FFF' : '#C8102E'} />`)}
        <rect x="1130" y="140" width="450" height="104" rx="14" fill="#0E2238" stroke="#D9A441" /><text x="1355" y="212" text-anchor="middle" font-size="58" fill="#F4D998" stroke="none">U MANTINELU</text></g>
      <g transform="translate(560 250)"><path d="M0 60V160" stroke="#6B4423" stroke-width="16" /><g class="cedule"><rect x="-230" y="-90" width="460" height="160" rx="14" fill="#F4D998" stroke="#6B4423" stroke-width="10" /><text y="-28" text-anchor="middle" font-size="44" fill=${TMA}>ODTUD JEŠTĚ</text><text y="48" text-anchor="middle" font-size="76" fill="#C8102E">52 KOL</text></g></g>
      <${Snih} kolik=${14} /></g>

    <g class="zaber z1"><${Hala} led=${420} /><${Retez} />
      <g transform="translate(640 200)"><rect x="-270" y="-112" width="540" height="214" rx="18" fill="#071120" stroke="#D9A441" stroke-width="8" /><text y="-62" text-anchor="middle" font-size="42" fill="#FFF">00:07</text><g text-anchor="middle" font-size="42" fill="#D9A441"><text x="-150" y="-10">HOŘČICE</text><text x="150" y="-10">DRES</text></g>
        <g text-anchor="middle" font-size="104" fill="#FFF"><text class="pred" x="-150" y="84">0</text><g transform="translate(-150 84)"><text class="po bod" fill="#F2C21A">1</text></g><text y="76">:</text><text x="150" y="84">0</text></g></g>
      <g transform="translate(1160 360)"><g class="zasah"><${Hrdina} skvrna=${html`<g transform="translate(-20 170) scale(1.25)"><g class="plac"><${Skvrna} /></g></g>`} tvar=${html`
        <g class="pred"><path d="M-40-96v4M40-96v4" stroke-width="22" /><path d="M-44-58Q0-14 44-58" fill="none" stroke="#7A1420" /></g>
        <g class="po"><circle cx="-40" cy="-96" r="25" fill="#FFF" /><circle cx="40" cy="-96" r="25" fill="#FFF" /><path d="M-36-86v2M36-86v2" stroke-width="20" /><ellipse cy="-42" rx="20" ry="24" fill="#7A1420" /></g>`} /></g></g>
      ${[0, 1, 2, 3].map(i => html`<g key=${i} class="let-x" style=${{ animationDelay: 0.35 + i * 0.07 + 's' }}><g class="let-y" style=${{ animationDelay: 0.35 + i * 0.07 + 's' }}><circle r=${34 - i * 7} fill="#F2C21A" stroke="#A87A00" stroke-width="7" /></g></g>`)}
      <g stroke=${TMA} stroke-width="8" stroke-linejoin="round" stroke-linecap="round"><path d="M-60 790L190 620" stroke-width="130" /><path d="M-60 790L190 620" stroke="#2F6FB0" stroke-width="114" />
        <g transform="translate(180 660) rotate(48)"><g class="stisk"><path d="M-62 0V-160Q-62-190-26-200L-10-262H10L26-200Q62-190 62-160V0Q0 20-62 0z" fill="#F2C21A" /><path d="M-30-200H30" stroke="#A87A00" stroke-width="16" /><path d="M-58-160H58V-116H-58z" fill="#FFF" stroke="none" /><text y="-126" text-anchor="middle" font-size="29" fill=${TMA} stroke="none">HOŘČICE</text></g>
          <path d="M-84-88Q-90-14-40-4H40Q74-14 60-36" fill="#F3C5A3" />${[0, 1, 2].map(i => html`<rect key=${i} x="-20" y=${-98 + i * 32} width="94" height="34" rx="17" fill="#F3C5A3" />`)}</g></g></g>

    <g class="zaber z2"><${Hala} led=${360} />
      ${Array.from({ length: 22 }, (_, i) => { const r = i % 2, x = 30 + i * 74; return html`<g key=${i} transform=${`translate(${x} ${r ? 350 : 250})`}><g class="skace" style=${{ animationDelay: 1 + i * 7 % 5 * 0.06 + 's' }}><g class="ruce" stroke=${FAN[i % 5]} stroke-width="20" stroke-linecap="round"><path d="M-34-40L-56-122M34-40L56-122" /></g><path d="M-46 0V-36Q0-72 46-36V0z" fill=${FAN[i % 5]} /><circle cy="-82" r="29" fill="#F3C5A3" /><path d="M-30-88a30 30 0 0 1 60 0z" fill=${FAN[(i + 2) % 5]} /><g class="ruce"><circle cy="-70" r="9" fill="#7A1420" /></g></g></g>`; })}
      <path d="M0 346H1600V424H0z" fill="#FFF" /><path d="M0 346H1600" stroke="#C8102E" stroke-width="16" /><path d="M0 424H1600" stroke="#E0B93A" stroke-width="14" />
      <path d="M850 690H1590" stroke="#C8102E" stroke-width="10" />
      <path d="M960 690V360Q960 330 990 330H1450Q1480 330 1480 360V690" fill="#F7FBFF" stroke="#C8102E" stroke-width="22" /><g class="sit"><path d=${Array.from({ length: 8 }, (_, i) => `M${1015 + i * 58} 342V690`).join('') + Array.from({ length: 6 }, (_, i) => `M972 ${390 + i * 54}H1468`).join('')} stroke="#9FB1C6" stroke-width="4" /></g>
      <g class="puk"><g transform="scale(1.5)"><${Puk} /></g></g>
      <g transform="translate(1160 690) scale(1.05)"><g class="golman"><${Figurka} dres="#2F6FB0" cislo="1" tvar="krik" /></g></g>
      <g transform="translate(1220 318)"><g class="zare"><circle cy="-40" r="150" fill="#FF2A3C" opacity=".35" /><circle cy="-40" r="96" fill="#FF2A3C" opacity=".5" /></g><path d="M-44 0V-44a44 44 0 0 1 88 0V0z" fill="#8E1020" stroke=${TMA} stroke-width="8" /><g class="zare"><path d="M-36-4V-44a36 36 0 0 1 72 0V-4z" fill="#FF4A55" /><path d="M-14-60v20" stroke="#FFF" stroke-width="12" stroke-linecap="round" /></g><path d="M-62 4H62" stroke=${TMA} stroke-width="20" stroke-linecap="round" /></g>
      <g class="zare"><rect width="1600" height="900" fill="#FF2A3C" opacity=".1" /></g>
      <g transform="translate(430 390) scale(1.1)"><${Hrdina} skvrna=${html`<g transform="translate(-20 170) scale(1.25)"><${Skvrna} /></g>`} tvar=${html`<path d="M-84-66h2M84-66h2" stroke="#EE9A86" stroke-width="34" />
        <g class="kouka"><circle cx="-38" cy="-98" r="25" fill="#FFF" /><circle cx="42" cy="-98" r="25" fill="#FFF" /><path d="M-28-88v2M52-88v2" stroke-width="22" /></g><g class="blaho" fill="none"><path d="M-62-92q24-26 48 0M18-92q24-26 48 0" /></g>
        <g transform="translate(4 -46)"><g class="zvyka"><path d="M-38-10Q0 4 38-10Q28 24 0 24Q-28 24-38-10z" fill="#7A1420" /></g></g>`} />
        <g class="ruka"><path d="M330 420L236 190" stroke=${TMA} stroke-width="116" stroke-linecap="round" /><path d="M330 420L236 190" stroke="#FFF" stroke-width="100" stroke-linecap="round" /><g transform="translate(206 60) rotate(52) scale(-.8 .8)"><${Klobasa} kus /></g><g transform="translate(226 130)" fill="#F3C5A3" stroke=${TMA} stroke-width="8"><circle r="54" /><path d="M-50-14Q-10-34 20-14M-52 12Q-10-6 24 14" fill="none" stroke-linecap="round" /></g></g></g></g>

    <g class="zaber z3"><rect width="1600" height="900" fill="#0A1A30" /><g transform="translate(800 250)"><g class="paprsky"><circle r="1100" fill="none" /><path d=${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6, p = q => `${Math.round(1100 * Math.cos(q))} ${Math.round(1100 * Math.sin(q))}`; return `M0 0L${p(a)}L${p(a + 0.24)}z`; }).join('')} fill="#D9A441" opacity=".28" /></g><circle r="330" fill="#F4D998" opacity=".22" /><circle r="240" fill="#FFF1C4" opacity=".3" /></g>
      <path d="M0 540H1600V900H0z" fill="#1B3A5E" /><path d="M0 540H1600" stroke="#D9A441" stroke-width="10" /><path class="reflektor" d="M130 0L560 540H1000L190 0z" fill="#FFF" /><path class="reflektor r2" d="M1470 0L1040 540H600L1410 0z" fill="#FFF" /><${Retez} />
      <g transform="translate(330 540)"><g class="slavi"><${Figurka} cislo="8" tvar="krik" /></g></g><g transform="translate(1250 540)"><g class="slavi" style=${{ animationDelay: '-.3s' }}><${Figurka} dres="#2F6FB0" cislo="5" tvar="krik" /></g></g>
      <g class="trofej" stroke-linejoin="round"><g stroke="#8A5F14" stroke-width="8"><path d="M640 330Q520 320 540 390Q560 450 690 430M960 330Q1080 320 1060 390Q1040 450 910 430" fill="none" stroke-width="34" /><path d="M640 330Q520 320 540 390Q560 450 690 430M960 330Q1080 320 1060 390Q1040 450 910 430" fill="none" stroke="#D9A441" stroke-width="20" /><path d="M620 300H980Q970 440 840 466V500H890V536H710V500H760V466Q630 440 620 300z" fill="#D9A441" /><path d="M660 322Q672 400 730 432" fill="none" stroke="#FFE9A8" stroke-width="14" stroke-linecap="round" /></g>
        <g transform="translate(1010 214) rotate(12)" stroke="#6B4423" stroke-width="8"><path d="M-62 66V-20Q-92-70-30-78H34Q92-70 62-20V66z" fill="#C98D4B" /><path d="M-44 50V-22Q-62-56-24-60H26Q62-56 44-22V50z" fill="#F4DDB0" stroke="none" /></g>
        <path d="M520 254H1080L1040 312H560z" fill="#FFF" stroke="#9FB1C6" stroke-width="8" /><path d="M566 258q-6-54 48-50q36-34 66 4q40 8 26 46z" fill="#F2C21A" stroke="#A87A00" stroke-width="7" /><g transform="translate(810 182) rotate(-6) scale(.98)"><${Klobasa} /></g>
        ${[700, 800, 900].map((x, i) => html`<path key=${x} class="para" d=${`M${x} 118q-22-20 0-40t0-40`} fill="none" stroke="#FFF" stroke-width="10" stroke-linecap="round" style=${{ animationDelay: -i * 0.7 + 's' }} />`)}</g></g>`,
  css: `
.r-klobasa .vpred{animation:klobasa-vpred 9s linear infinite;}
.r-klobasa .zpet{animation:klobasa-zpet 7s linear infinite;}
.r-klobasa .kolebe{animation:klobasa-kolebe .9s ease-in-out infinite;}
.r-klobasa .cedule{animation:klobasa-kolebe 2.6s ease-in-out infinite;}
.r-klobasa .let-x{opacity:0;animation:klobasa-letx .85s linear forwards;}
.r-klobasa .let-y{animation:klobasa-lety .85s both;}
.r-klobasa .stisk{animation:klobasa-stisk .5s .15s ease-in-out both;}
.r-klobasa .pred{animation:klobasa-zmiz .01s 1.2s both;}
.r-klobasa .po{animation:klobasa-objev .01s 1.2s both;}
.r-klobasa .bod{animation:klobasa-bod .45s 1.2s cubic-bezier(.3,1.5,.5,1) both;}
.r-klobasa .plac{animation:klobasa-plac .3s 1.2s cubic-bezier(.3,1.6,.5,1) both;}
.r-klobasa .zasah{animation:klobasa-zasah .5s 1.2s ease-out,klobasa-dych 2s 1.8s ease-in-out infinite;}
.r-klobasa .skace{animation:klobasa-skok .46s 1s ease-in-out infinite;}
.r-klobasa .ruce{animation:klobasa-objev .01s 1s both;}
.r-klobasa .puk{animation:klobasa-puk 1s linear both;}
.r-klobasa .sit{transform-origin:1390px 420px;animation:klobasa-sit .4s .95s ease-out;}
.r-klobasa .golman{animation:klobasa-golman .5s .75s ease-in both;}
.r-klobasa .zare{opacity:0;animation:klobasa-blik .8s 1s steps(1) infinite;}
.r-klobasa .ruka{animation:klobasa-ruka 2.8s ease-in-out infinite;}
.r-klobasa .kouka{animation:klobasa-kouka 2.8s steps(1) infinite;}
.r-klobasa .blaho{animation:klobasa-blaho 2.8s steps(1) infinite;}
.r-klobasa .zvyka{animation:klobasa-zvyka .4s ease-in-out infinite alternate;}
.r-klobasa .paprsky{animation:klobasa-toc 40s linear infinite;}
.r-klobasa .reflektor{opacity:.16;animation:klobasa-reflektor 1.7s ease-in-out infinite alternate;}.r-klobasa .r2{animation-delay:-.9s;}
.r-klobasa .trofej{animation:klobasa-trofej .7s cubic-bezier(.3,1.35,.5,1) both;}
.r-klobasa .slavi{animation:klobasa-skok .6s ease-in-out infinite;}
.r-klobasa .para{animation:klobasa-para 2.1s linear infinite;}
@keyframes klobasa-vpred{to{transform:translateX(1000px);}}
@keyframes klobasa-zpet{to{transform:translateX(-500px);}}
@keyframes klobasa-kolebe{0%,100%{transform:rotate(-2deg);}50%{transform:rotate(2deg);}}
@keyframes klobasa-letx{0%{opacity:1;transform:translateX(375px);}99%{opacity:1;}100%{opacity:0;transform:translateX(1140px);}}
@keyframes klobasa-lety{0%{transform:translateY(484px);animation-timing-function:cubic-bezier(.33,.67,.67,1);}45%{transform:translateY(345px);animation-timing-function:cubic-bezier(.33,0,.67,.33);}100%{transform:translateY(530px);}}
@keyframes klobasa-stisk{50%{transform:scaleX(.72);}}
@keyframes klobasa-zmiz{from{opacity:1;}to{opacity:0;}}
@keyframes klobasa-objev{from{opacity:0;}to{opacity:1;}}
@keyframes klobasa-bod{from{opacity:0;transform:scale(2.6);}to{opacity:1;}}
@keyframes klobasa-plac{0%{opacity:0;transform:scale(.1);}1%{opacity:1;}}
@keyframes klobasa-zasah{25%{transform:translate(26px,6px) rotate(3deg);}}
@keyframes klobasa-dych{50%{transform:translateY(7px);}}
@keyframes klobasa-skok{50%{transform:translateY(-26px);}}
@keyframes klobasa-puk{0%,30%{transform:translate(-80px,640px);}100%{transform:translate(1390px,420px);}}
@keyframes klobasa-sit{40%{transform:translate(8px,-7px);}}
@keyframes klobasa-golman{to{transform:rotate(-24deg);}}
@keyframes klobasa-blik{0%{opacity:1;}50%{opacity:0;}}
@keyframes klobasa-ruka{0%,12%,100%{transform:none;}34%,76%{transform:translate(-124px,14px);}}
@keyframes klobasa-kouka{0%{opacity:1;}30%{opacity:0;}85%{opacity:1;}}
@keyframes klobasa-blaho{0%{opacity:0;}30%{opacity:1;}85%{opacity:0;}}
@keyframes klobasa-zvyka{from{transform:scale(1,.6);}to{transform:scale(.85,1.2);}}
@keyframes klobasa-toc{to{transform:rotate(360deg);}}
@keyframes klobasa-reflektor{to{opacity:.3;}}
@keyframes klobasa-trofej{from{transform:translateY(420px);}}
@keyframes klobasa-para{0%{opacity:0;transform:translateY(24px);}40%{opacity:.7;}100%{opacity:0;transform:translateY(-30px);}}
`,
};
