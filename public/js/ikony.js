// Jednotné čárové ikony pro mobil, režii i televizi. Berou barvu a velikost okolního textu.
import { html } from './lib.js';

const kruh = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const bublina = 'M4 5h16v11h-9l-4 4v-4H4z';
const TVARY = {
  pohar: 'M7 4h10v6a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 15v4M8 20h8',
  branka: 'M4 19V6h16v13M4 11h16M4 15h16M9.3 6v13M14.7 6v13',
  hodiny: kruh(12, 12, 9) + 'M12 7v5l3 2',
  presypky: 'M6 3h12M6 21h12M7 3c0 6 10 12 10 18M17 3c0 6-10 12-10 18',
  najezd: 'M18 3l-6 14H6v3h8L21 4M3 9h4M3 13h3',
  naskok: 'M5 20v-5M12 20v-9M19 20V4',
  pocet: 'M9.5 4l-2 16M16.5 4l-2 16M4 9h16.5M3.5 15H20',
  oba: kruh(9, 12, 6) + kruh(15, 12, 6),
  tiket: 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4zM14 6v2M14 11v2M14 16v2',
  terc: kruh(12, 12, 9) + kruh(12, 12, 5) + kruh(12, 12, 1),
  vystrel: 'M7 17L19 5M11 5h8v8M4 21h7',
  vlajka: 'M5 21V4h14l-3.5 4.5L19 13H5',
  zvonek: 'M5 17h14l-2-3v-4a5 5 0 0 0-10 0v4zM10.5 20.5h3',
  hokejky: 'M5 3l11 15h4M19 3L8 18H4',
  kriz: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z',
  hvezda: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3-5.6-3.1-5.6 3.1L7.6 14 3 9.6l6.3-.8z',
  vymluva: bublina + 'M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01',
  hadka: 'M3 4h11v8H8l-3 3v-3H3zM17 9h4v8h-2v3l-3-3h-6v-2',
  lupa: kruh(10.5, 10.5, 6.5) + 'M15.5 15.5L21 21',
  stit: 'M12 3l8 3v5c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6zM8.5 12l2.5 2.5 4.5-5',
  kapka: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  vykricnik: bublina + 'M12 8v3M12 13.5h.01',
  nota: 'M9 18V5l10-2v13' + kruh(6.5, 18, 2.5) + kruh(16.5, 16, 2.5),
  prehrat: 'M7 4l13 8-13 8z',
  nahoru: 'M6 15l6-6 6 6',
  dolu: 'M6 9l6 6 6-6',
  prohodit: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  zamek: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2',
  kalendar: 'M4 6h16v14H4zM4 10.5h16M8.5 3v4M15.5 3v4',
  zpet: 'M9 5L4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3',
  pribor: 'M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 2-4 6-4 10h4',
  miska: 'M3 11h18a9 9 0 0 1-18 0zM8 20h8M8 7V5M12 7V3M16 7V5',
  ryba: 'M3 12c4-7 11-7 14 0-3 7-10 7-14 0zM17 12l4-4v8zM7.5 11h.01',
  kolo: kruh(12, 12, 9) + kruh(12, 12, 4) + 'M9.2 9.2L5.6 5.6M14.8 9.2l3.6-3.6M9.2 14.8l-3.6 3.6M14.8 14.8l3.6 3.6',
  susenka: kruh(12, 12, 9) + 'M9 9h.01M15 8.5h.01M12 13h.01M8 15h.01M16 15h.01',
  klic: 'M20 7a5 5 0 0 1-7 5.5L6.5 19a2 2 0 0 1-3-3L10 9.5A5 5 0 0 1 16 3l-2.5 3L15 8.5l2.5 1z',
  hrnek: 'M5 9h12v7a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM17 11h1.5a2.5 2.5 0 0 1 0 5H17M9 6V3M13 6V3',
  klobasa: 'M4 8c0-4 5-4 5 0 0 4 3 7 7 7 4 0 4 5 0 5C9 20 4 15 4 8zM9 12l-3 2M13 15l-2 3',
};
export const Ikona = ({ id }) => html`<svg class="ikona" viewBox="0 0 24 24" aria-hidden="true"><path d=${TVARY[id] || TVARY.hvezda} /></svg>`;
// Prázdné místo na mobilu: proč tu nic není a co s tím. Načítání (ceka) se ukáže až po chvilce, aby neproblikávalo.
export const Prazdno = ({ icon, title, text, action, onAction, ceka, maly }) => html`<div class=${'prazdno' + (ceka ? ' ceka' : '') + (maly ? ' maly' : '')} role=${ceka ? 'status' : null}>
  <span class="prazdno-ikona"><${Ikona} id=${icon} /></span><h2>${title}</h2>${text ? html`<p>${text}</p>` : null}
  ${action ? html`<button type="button" class="vedle" onClick=${onAction}>${action}</button>` : null}</div>`;
