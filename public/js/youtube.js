import { html, React } from './lib.js';

const ORIGIN = 'https://www.youtube-nocookie.com';
const FADE = 2; // sekundy ztlumení na konci kousku

// Přehrávač YouTube v izolovaném rámu. Domlouvá se zprávami, takže se do režie
// nenačítá žádný cizí skript. bind dostane funkci na změnu hlasitosti.
// cut { from, len } začne až od from. S délkou skončí po len sekundách a na konci se ztlumí, bez ní dohraje.
// waiting: video se potichu načte, zastaví na začátku a čeká, až waiting zmizí.
export function Youtube({ video, cut, volume, waiting, bind, onPlaying, onEnd, onError }) {
  const ref = React.useRef(null), player = React.useRef(null);
  const now = React.useRef({}); now.current = { volume, waiting, onPlaying, onEnd, onError };
  React.useEffect(() => {
    // Rám může být v TV okně, zprávy pak chodí tam.
    const el = ref.current, win = el.ownerDocument.defaultView;
    let heard = false, ready = false, played = false, over = false, vol = Math.round(volume * 100);
    const post = win.toFrame || ((frame, text, origin) => frame.postMessage(text, origin));
    const send = (m) => { if (el.contentWindow) post(el.contentWindow, JSON.stringify({ id: video, channel: 'widget', ...m }), ORIGIN); };
    const command = (func, ...args) => send({ event: 'command', func, args });
    const finish = (what, ...args) => { if (over) return; over = true; now.current[what](...args); };
    const sing = () => { command('unMute'); command('setVolume', vol); command('playVideo'); };
    const message = (e) => {
      if (e.source !== el.contentWindow || e.origin !== ORIGIN) return;
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (!heard) { heard = true; command('addEventListener', 'onError'); command('addEventListener', 'onStateChange'); if (now.current.waiting) { command('mute'); command('playVideo'); } else sing(); }
      const state = m.event === 'onStateChange' ? m.info : m.info && m.info.playerState;
      if (now.current.waiting) {
        if (state === 1) { command('pauseVideo'); if (!ready) { ready = true; clearTimeout(stuck); command('seekTo', cut ? cut.from : 0, true); } }
        else if (m.event === 'onError') finish('onError', 'YouTube ho nepřehraje');
        return;
      }
      // Čas hlásí přehrávač sám, takže načítání ani reklama kousek nezkrátí.
      const at = m.info && m.info.currentTime;
      if (cut && cut.len && played && typeof at === 'number') {
        const left = cut.from + cut.len - at;
        if (left <= 0) { finish('onEnd'); return; }
        if (left < FADE) command('setVolume', Math.round(vol * left / FADE));
      }
      if (m.event === 'onError') finish('onError', m.info === 5 ? 'přehrávač YouTube hlásí chybu, zkus to znovu' : 'autor přehrávání mimo YouTube zakázal nebo video smazal');
      else if (state === 1 && !played) { played = true; command('setVolume', vol); now.current.onPlaying(); }
      else if (state === 0 && played) finish('onEnd');
    };
    win.addEventListener('message', message);
    const knock = setInterval(() => { if (heard) clearInterval(knock); else send({ event: 'listening' }); }, 250);
    const noNet = setTimeout(() => { if (!heard) finish('onError', 'YouTube neodpovídá, zkontroluj internet', true); }, 10000);
    const limit = (ms) => setTimeout(() => { if (!played) finish('onError', 'video se nerozjelo'); }, ms);
    let stuck = limit(45000); // rezerva na reklamu YouTube
    player.current = {
      volume: (x) => { vol = Math.round(x * 100); command('setVolume', vol); },
      start: () => { vol = Math.round(now.current.volume * 100); clearTimeout(stuck); stuck = limit(ready ? 10000 : 45000); if (heard) sing(); },
    };
    return () => { over = true; win.removeEventListener('message', message); clearInterval(knock); clearTimeout(noNet); clearTimeout(stuck); };
  }, [video]);
  const waited = React.useRef(waiting);
  React.useEffect(() => {
    if (waiting) return;
    if (waited.current) { waited.current = false; player.current.start(); }
    bind((x) => player.current.volume(x));
    return () => bind(null);
  }, [waiting]);
  // Adresa se po spuštění nesmí změnit, rám by se načetl znovu.
  const [src] = React.useState(() => ORIGIN + '/embed/' + video + '?' + new URLSearchParams({ autoplay: 1, enablejsapi: 1, playsinline: 1, controls: 0, rel: 0, iv_load_policy: 3, disablekb: 1, fs: 0, ...(waiting ? { mute: 1 } : {}), ...(cut ? { start: cut.from } : {}), origin: window.location.origin }));
  // Bez „escape“ zdědí omezení i panel otevřený z přehrávače a YouTube se v něm odmítne načíst.
  return html`<iframe ref=${ref} src=${src} title="YouTube" allow="autoplay; encrypted-media" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"></iframe>`;
}
