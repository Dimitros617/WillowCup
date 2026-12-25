// Vánoční hokejista, který hostovi přiveze další VrbCoiny.
import { html } from './lib.js';

export const Hokejista = () => html`<svg class="hokejista" viewBox="0 0 260 290" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">
  <g class="noha zadni"><path d="M158 192L190 250" stroke="#0E2238" stroke-width="32" /><path d="M171 217L180 233" stroke="#C8102E" stroke-width="32" stroke-linecap="butt" /><path d="M196 250l-26 12h38z" fill="#111" stroke="#111" stroke-width="8" /><path d="M164 277h50M176 268v8M202 268v8" stroke="#6F8496" stroke-width="5" /></g>
  <g class="noha predni"><path d="M138 192L122 248" stroke="#0E2238" stroke-width="34" /><path d="M132 214L127 231" stroke="#C8102E" stroke-width="34" stroke-linecap="butt" /><path d="M126 250l-32 12h44z" fill="#111" stroke="#111" stroke-width="8" /><path d="M86 277h56M100 268v8M130 268v8" stroke="#6F8496" stroke-width="5" /></g>
  <path d="M116 118L44 270H12" stroke="#A8692B" stroke-width="9" /><path d="M44 270H12" stroke="#111" stroke-width="11" />
  <path d="M112 112Q150 88 186 114L182 200Q146 214 112 200z" fill="#C8102E" />
  <path d="M112 176Q148 190 183 176L182 200Q146 214 112 200z" fill="#FFF" />
  <path d="M174 126Q170 158 106 146" stroke="#A50D26" stroke-width="28" /><path d="M126 145l-14-1" stroke="#FFF" stroke-width="28" stroke-linecap="butt" /><circle cx="101" cy="146" r="15" fill="#0E2238" />
  <path d="M124 124Q104 150 84 180" stroke="#C8102E" stroke-width="28" /><path d="M94 166l-7 11" stroke="#FFF" stroke-width="28" stroke-linecap="butt" /><circle cx="80" cy="188" r="15" fill="#0E2238" />
  <circle cx="142" cy="74" r="30" fill="#F3C5A3" />
  <path d="M112 78C104 104 122 128 146 126c24 0 36-22 28-50-10 8-22 10-34 8-10-2-20-4-28-6z" fill="#FFF" />
  <path d="M116 86q10-10 20 0 10-8 18 2-8 10-18 4-12 6-20-6z" fill="#DCE7EF" /><path d="M128 100q8 7 16 0" stroke="#A50D26" stroke-width="5" />
  <circle cx="135" cy="80" r="7.5" fill="#E88E78" /><circle cx="126" cy="66" r="4" fill="#0E2238" /><circle cx="146" cy="66" r="4" fill="#0E2238" />
  <path d="M112 54C116 18 160 6 186 34l22 30-14 6-20-18z" fill="#C8102E" /><path d="M112 54Q142 42 174 56" stroke="#FFF" stroke-width="15" /><circle cx="202" cy="70" r="11" fill="#FFF" />
</svg>`;

export const HO = 'Ho ho ho! Tady jsou další VrbCoiny!';
// Řekne to hlasem telefonu, když umí česky. Vrátí funkci, která hlas zastaví.
export function rekni(text) {
  const s = window.speechSynthesis; if (!s) return () => {};
  try {
    const voices = s.getVoices(), cs = voices.find(v => /^cs/i.test(v.lang));
    if (voices.length && !cs) return () => {};
    const u = new SpeechSynthesisUtterance(text); u.lang = 'cs-CZ'; if (cs) u.voice = cs; u.pitch = 0.6; u.rate = 0.95;
    s.cancel(); s.speak(u);
  } catch (e) {} // bez hlasu zůstane bublina
  return () => s.cancel();
}
