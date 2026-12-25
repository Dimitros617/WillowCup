import { Ikona } from './ikony.js';
import { html, css, Fragment, React } from './lib.js';

import { Youtube } from './youtube.js';
import { Scene, QrRoh, kurz } from './scenes.js';
import { REKLAMY } from './reklamy/index.js';

const { useEffect, useRef, useState } = React;

// Odpočet do konce replaye. Čas bere přímo z videa, takže sedí i při zpomalení.
function Odpocet({ left }) {
  const ref = useRef(null), [s, setS] = useState(null);
  useEffect(() => {
    const win = ref.current.ownerDocument.defaultView, iv = win.setInterval(() => setS(left()), 100);
    return () => win.clearInterval(iv);
  }, []);
  return html`<div ref=${ref} class="replay-cas">${s === null ? '\u00a0' : s.toFixed(1).replace('.', ',') + ' s'}</div>`;
}

// Nápis v přechodu: krátký co největší, dlouhý (gól s názvem týmu) se vejde na dva řádky.
const size = (title) => title.length <= 9 ? 210 : title.length <= 20 ? 140 : title.length <= 34 ? 100 : 76;

// Přenos se kreslí na pevné plátno 1600×900 a pak se zvětší podle okna,
// takže náhled v režii i TV vypadají stejně.
const W = 1600, H = 900;

export function LiveVideo({ stream, style }) {
  const ref = useRef(null);
  useEffect(() => {
    const v = ref.current;
    v.muted = true;
    if (v.srcObject !== stream) v.srcObject = stream;
    if (stream) v.play().catch(() => {});
    return () => { v.srcObject = null; };
  }, [stream]);
  return html`<video ref=${ref} autoPlay playsInline muted style=${style}></video>`;
}

// Logo na světlé dlaždici, aby bylo vidět na každé barvě. Bez loga jen barva týmu.
export function Logo({ id, color, size }) {
  return id ? html`<span class="logo-tymu" style=${{ width: size, height: size, borderRadius: Math.max(4, size / 8), padding: Math.max(2, size / 14) }}><img src=${'/files/' + id} alt="" /></span>`
    : color ? html`<div style=${{ width: 7, height: Math.min(26, size), borderRadius: 2, flexShrink: 0, background: color }}></div>` : null;
}

// Celoplošný titulek se dvěma týmy: začátek zápasu, prodloužení a souhrn.
function Card({ c }) {
  return html`<div class="karta-tv">
    <div class="karta-pul leva" style=${css(`background:linear-gradient(100deg,${c.h.color},#0A1524 85%);`)}></div>
    <div class="karta-pul prava" style=${css(`background:linear-gradient(260deg,${c.a.color},#0A1524 85%);`)}></div>
    <div class="karta-titul">${c.title}</div>
    <div class="karta-tymy"><div><${Logo} id=${c.h.logo} size=${220} />${c.h.name}</div><b>${c.score}</b><div><${Logo} id=${c.a.logo} size=${220} />${c.a.name}</div></div>
    <div class="karta-pod">${c.sub}</div>
  </div>`;
}

// Vestavěná reklama na smyšlenou značku. Záběr .zN je vidět v kroku N a teprve tehdy se rozběhnou jeho animace.
function Spot({ ad: { spot, step } }) {
  const end = step >= spot.lines.length, film = REKLAMY[spot.id];
  if (film) return html`<div class=${`spot film r-${spot.id.slice(2)} jen-${step}`} style=${{ '--barva': spot.color }}>
    <style>${film.css}</style>
    <svg class="scena" viewBox="0 0 1600 900" aria-hidden="true"><${film.Scena} /></svg>
    ${end ? html`<div class="film-konec"><div class="spot-znacka">${spot.brand}</div><div class="spot-slogan">${spot.slogan}</div></div>`
      : html`<div class="film-veta" key=${step}>${spot.lines[step]}</div>`}
  </div>`;
  return html`<div class=${'spot' + (end ? ' konec' : '')} style=${{ '--barva': spot.color }}>
    <div class="spot-paprsky"></div>
    <div class="spot-ikona" key=${end ? 'k' : 'i'}><${Ikona} id=${spot.icon} /></div>
    ${end ? html`<div class="spot-znacka">${spot.brand}</div><div class="spot-slogan">${spot.slogan}</div>`
      : html`<div class="spot-veta" key=${step}>${spot.lines[step]}</div>`}
  </div>`;
}

// main = okno, ve kterém se opravdu přehrávají replaye a reklamy (se zvukem).
export function Stage({ v, main }) {
  const box = useRef(null);
  const [k, setK] = useState(0);
  useEffect(() => {
    const el = box.current;
    const fit = () => setK(Math.min(el.clientWidth / W, el.clientHeight / H));
    fit();
    // Pozorovatel i události musí patřit oknu, ve kterém prvek opravdu je.
    const win = el.ownerDocument.defaultView;
    const ro = new win.ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fill = 'position:absolute;inset:0;width:100%;height:100%;background:#000;';
  const elsewhere = html`<div style=${css(`position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:54px;letter-spacing:4px;color:#8FA3BC;`)}>PRÁVĚ BĚŽÍ NA TV</div>`;
  return html`<div ref=${box} style=${css(`position:absolute;inset:0;overflow:hidden;background:#000;`)}>
    <div style=${css(`position:absolute;left:50%;top:50%;width:${W}px;height:${H}px;overflow:hidden;background:#000;transform:translate(-50%,-50%) scale(${k});`)}>
    <${LiveVideo} stream=${v.stream} style=${css(fill + 'object-fit:cover;')} />
    ${v.noCamBg ? html`
      <div style=${css(`position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,#0D1B2E 0%,#060B13 70%);display:flex;align-items:center;justify-content:center;`)}>
        <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:64px;letter-spacing:6px;color:rgba(255,255,255,.07);`)}>CHRISTMASCUP</div>
      </div>
    ` : null}
    ${v.bugOn ? html`
  <div style=${css(`position:absolute;top:18px;left:18px;z-index:3;display:flex;align-items:stretch;height:56px;border-radius:6px;overflow:hidden;box-shadow:0 8px 28px rgba(0,0,0,.55);font-family:'Barlow Condensed',sans-serif;animation:wcSlideUp .4s ease;`)}>
    <div style=${css(`width:56px;display:flex;align-items:center;justify-content:center;background:#D9A441;color:#0A1524;font-style:italic;font-weight:700;font-size:24px;letter-spacing:1px;`)}>CC</div>
    <div style=${css(`display:flex;align-items:center;gap:10px;padding:0 16px;background:#0E1D30;`)}>
      <${Logo} id=${v.homeLogo} color=${v.homeColor} size=${42} />
      <div style=${css(`font-weight:600;font-size:24px;letter-spacing:1px;color:#DDE7F2;`)}>${v.homeAbbr}</div>
      <div style=${css(`font-weight:700;font-size:32px;color:#FFFFFF;min-width:24px;text-align:center;`)}><span class="cislo" key=${v.scoreH}>${v.scoreH}</span></div>
    </div>
    <div style=${css(`display:flex;align-items:center;gap:10px;padding:0 16px;background:#0E1D30;border-left:1px solid #1C2E44;`)}>
      <div style=${css(`font-weight:700;font-size:32px;color:#FFFFFF;min-width:24px;text-align:center;`)}><span class="cislo" key=${v.scoreA}>${v.scoreA}</span></div>
      <div style=${css(`font-weight:600;font-size:24px;letter-spacing:1px;color:#DDE7F2;`)}>${v.awayAbbr}</div>
      <${Logo} id=${v.awayLogo} color=${v.awayColor} size=${42} />
    </div>
    <div style=${css(`display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 16px;background:#071120;border-left:1px solid #1C2E44;min-width:86px;`)}>
      <div style=${css(`font-weight:700;font-size:26px;color:#F2F6FB;line-height:1;font-variant-numeric:tabular-nums;`)}>${v.clockDisplay}</div>
      <div style=${css(`font-weight:600;font-size:13px;letter-spacing:1px;white-space:nowrap;color:#8FA3BC;margin-top:2px;`)}>${v.phase.toUpperCase()}</div>
    </div>
    ${v.statusChip ? html`
      <div style=${css(`display:flex;align-items:center;padding:0 14px;background:#D9A441;color:#0A1524;font-weight:700;font-size:17px;letter-spacing:2px;animation:wcFlash 1.6s ease infinite;`)}>${v.statusChip}</div>
    ` : null}
  </div>
` : null}
    ${v.countdown ? html`<div class=${'odpocet' + (v.qrCorner ? ' vedle-qr' : '')}><span>SOUHRN ZA</span><b key=${v.countdown}>${v.countdown}</b></div>` : null}
    ${v.goalOn ? html`
      <div class="gol" key=${v.goal.line}>
        <div class="gol-pas" style=${css(`background:${v.goal.color};`)}></div>
        <div class="gol-text">
          <${Logo} id=${v.goal.logo} size=${250} />
          <div>
          <div class="gol-nadpis">GÓÓÓL!</div>
          <div class="gol-tym">${v.goal.name}</div>
          <div class="gol-stav">${v.goal.line}</div>
          </div>
        </div>
      </div>
    ` : null}
    ${v.soOn ? html`
  <div style=${css(`position:absolute;left:50%;bottom:104px;transform:translateX(-50%);z-index:4;background:rgba(7,17,32,.94);border:1px solid #23364E;border-top:3px solid #D9A441;border-radius:8px;padding:14px 22px;display:flex;flex-direction:column;gap:8px;box-shadow:0 10px 40px rgba(0,0,0,.6);animation:wcSlideUp .35s ease;`)}>
    <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:20px;letter-spacing:3px;color:#F4D998;text-align:center;`)}>SAMOSTATNÉ NÁJEZDY</div>
    ${v.soRows.map((r, i) => html`<${Fragment} key=${i}>
      <div style=${css(`display:flex;align-items:center;gap:12px;`)}>
        <div style=${css(`width:7px;height:18px;border-radius:2px;background:${r.color};`)}></div>
        <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-weight:600;font-size:22px;width:150px;color:#E8EEF6;`)}>${r.name}</div>
        <div style=${css(`font-size:20px;letter-spacing:6px;color:#F4D998;font-variant-numeric:tabular-nums;`)}>${r.dots}</div>
      </div>
    </>`)}
  </div>
` : null}
    <div style=${css(`position:absolute;left:0;right:0;bottom:0;z-index:2;height:78px;display:flex;align-items:stretch;background:linear-gradient(180deg,rgba(8,16,28,.93),rgba(5,10,18,.98));border-top:2px solid #D9A441;`)}>
  <div style=${css(`display:flex;flex-direction:column;justify-content:center;padding:0 18px;background:#D9A441;color:#0A1524;`)}>
    <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:25px;letter-spacing:1px;line-height:1;`)}>CHRISTMASCUP</div>
    <div style=${css(`display:flex;align-items:center;gap:6px;margin-top:3px;`)}>
      <div style=${css(`width:8px;height:8px;border-radius:4px;background:#C81E2B;animation:wcPulse 1.4s ease infinite;`)}></div>
      <div style=${css(`font-weight:700;font-size:12px;letter-spacing:3px;`)}>ŽIVĚ</div>
    </div>
  </div>
  <div style=${css(`flex:1 1 0;display:flex;flex-direction:column;justify-content:center;padding:0 22px;min-width:0;`)}>
    <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2.5px;color:#D9A441;`)}>${v.commentLabel}</div>
    <div style=${css(`font-size:23px;font-weight:500;color:#F2F6FB;line-height:1.18;max-height:54px;overflow:hidden;margin-top:2px;`)}>${v.commentText}</div>
  </div>
  ${v.strip ? html`
    <div style=${css(`display:flex;flex-direction:column;justify-content:center;padding:0 20px;border-left:1px solid #1C2E44;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2.5px;color:#7E93AC;`)}>KURZ NA VÍTĚZE</div>
      <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-weight:600;font-size:22px;color:#F4D998;margin-top:2px;white-space:nowrap;`)}>${v.homeAbbr} ${kurz(v.strip[0].odds)} ${v.awayAbbr} ${kurz(v.strip[1].odds)}</div>
    </div>
  ` : null}
  ${v.lastGoalOn ? html`
    <div style=${css(`display:flex;flex-direction:column;justify-content:center;padding:0 20px;border-left:1px solid #1C2E44;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2.5px;color:#7E93AC;`)}>POSLEDNÍ GÓL</div>
      <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-weight:600;font-size:22px;color:#F4D998;margin-top:2px;white-space:nowrap;`)}>${v.lastGoalLine}</div>
    </div>
  ` : null}
</div>
    ${v.intermissionOn ? html`
  <div data-screen-label="Přestávková tabulka" style=${css(`position:absolute;inset:0;z-index:6;background:rgba(4,8,14,.96);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:24px;`)}>
    <div style=${css(`display:flex;align-items:center;gap:14px;`)}>
      <div style=${css(`width:52px;height:52px;border-radius:8px;background:#D9A441;color:#0A1524;display:flex;align-items:center;justify-content:center;font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:24px;`)}>CC</div>
      <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:44px;letter-spacing:4px;color:#F2F6FB;`)}>PRŮBĚŽNÁ TABULKA</div>
    </div>
    <div style=${css(`width:min(780px,86%);display:flex;flex-direction:column;border:1px solid #1C2E44;border-radius:10px;overflow:hidden;`)}>
      <div style=${css(`display:grid;grid-template-columns:44px 1fr 52px 52px 52px 52px 90px 60px;padding:10px 18px;background:#0C1929;font-size:13px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>
        <div>#</div><div>TÝM</div><div style=${css(`text-align:center;`)}>Z</div><div style=${css(`text-align:center;`)}>V</div><div style=${css(`text-align:center;`)}>R</div><div style=${css(`text-align:center;`)}>P</div><div style=${css(`text-align:center;`)}>SKÓRE</div><div style=${css(`text-align:center;`)}>B</div>
      </div>
      ${v.standRows.map((s, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:grid;grid-template-columns:44px 1fr 52px 52px 52px 52px 90px 60px;align-items:center;padding:10px 18px;background:rgba(14,29,48,.75);border-top:1px solid #14243A;font-family:'Barlow Condensed',sans-serif;font-size:22px;`)}>
          <div style=${css(`color:#7E93AC;font-weight:600;`)}>${s.pos}</div>
          <div style=${css(`display:flex;align-items:center;gap:10px;`)}><${Logo} id=${s.logo} color=${s.color} size=${34} /><div style=${css(`font-weight:600;color:#EDF3FA;`)}>${s.name}</div></div>
          <div style=${css(`text-align:center;color:#B9C8DA;`)}>${s.z}</div>
          <div style=${css(`text-align:center;color:#B9C8DA;`)}>${s.v}</div>
          <div style=${css(`text-align:center;color:#B9C8DA;`)}>${s.r}</div>
          <div style=${css(`text-align:center;color:#B9C8DA;`)}>${s.p}</div>
          <div style=${css(`text-align:center;color:#B9C8DA;`)}>${s.sk}</div>
          <div style=${css(`text-align:center;color:#F4D998;font-weight:700;`)}>${s.b}</div>
        </div>
      </>`)}
    </div>
    ${v.lastResultLine ? html`
      <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-size:24px;letter-spacing:1px;color:#B9C8DA;`)}>${v.lastResultLine}</div>
    ` : null}
  </div>
` : null}
    ${v.replayOn ? html`
      <div style=${css(`position:absolute;inset:0;z-index:7;background:#000;`)}>
        ${main ? html`<video ref=${v.replayRef} playsInline muted style=${css(fill + 'object-fit:cover;')}></video>` : elsewhere}
        <div class="replay-roh" style=${{ right: v.qrCorner ? 266 : 34 }}>
        <div style=${css(`background:#C81E2B;color:#FFFFFF;padding:8px 16px;border-radius:6px;font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:24px;letter-spacing:3px;animation:wcFlash 1.2s ease infinite;`)}>${v.replayBadge}</div>
        ${v.liveReplay ? html`<${Odpocet} left=${v.replayLeft} />` : null}
        </div>
        <div class="replay-ram"></div>
        ${v.reel ? html`
          <div class="titulek" key=${v.reel.n}>
            <div class="titulek-hlava"><b>${v.reel.n}/${v.reel.of}</b><span>${v.reel.when}</span><strong>${v.reel.label}</strong></div>
            <div class="titulek-text">${v.reel.text}</div>
          </div>
        ` : null}
      </div>
    ` : null}
    ${v.adOn ? html`
      <div style=${css(`position:absolute;inset:0;z-index:7;background:#000;`)}>
        ${v.spot ? html`<${Spot} ad=${v.spot} />` : v.ytAd && main ? html`<div class="yt-cela"><${Youtube} key=${v.ytAd.video} ...${v.ytAd} /></div>` : main && !v.ytAd ? html`<video ref=${v.adRef} playsInline style=${css(fill + 'object-fit:contain;')}></video>` : elsewhere}
        <div style=${css(`position:absolute;top:18px;left:18px;background:#D9A441;color:#0A1524;padding:8px 16px;border-radius:6px;font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:22px;letter-spacing:3px;`)}>REKLAMNÍ PŘESTÁVKA</div>
      </div>
    ` : null}
    ${v.ytFrames.filter(y => main || !y.waiting).map(y => html`<div key=${y.no} class=${'yt-hudba' + (y.waiting ? ' ceka' : '')} aria-hidden=${!!y.waiting}>${main ? html`<${Youtube} ...${y} />` : html`<div><${Ikona} id=nota />HRAJE NA TV</div>`}<p><${Ikona} id=nota />${y.name}</p></div>`)}
    ${v.showStart ? html`
      <div style=${css(`position:absolute;inset:0;z-index:8;background:radial-gradient(ellipse at 50% 35%,#0E1E33 0%,#060B13 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;`)}>
        <div style=${css(`width:88px;height:88px;border-radius:14px;background:#D9A441;color:#0A1524;display:flex;align-items:center;justify-content:center;font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:42px;box-shadow:0 14px 50px rgba(217,164,65,.35);`)}>CC</div>
        <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:58px;letter-spacing:5px;color:#F2F6FB;line-height:1;`)}>CHRISTMASCUP</div>
        <div style=${css(`font-size:15px;font-weight:600;letter-spacing:3px;color:#7E93AC;`)}>RODINNÝ STIGA HOKEJ · ŽIVÝ PŘENOS</div>
      </div>
    ` : null}
    ${v.scene ? html`<${Scene} s=${v.scene} guests=${v.guests} />` : null}
    ${v.qrCorner ? html`<${QrRoh} url=${v.guests.url} ram=${v.replayOn} />` : null}
    ${v.card ? html`<${Card} c=${v.card} />` : null}
    ${v.wipe ? html`
      <div class=${'predel ' + v.wipe} key=${v.wipe}>
        <div class="pas zlaty"></div>
        <div class="pas tmavy"><div class="pas-napis">
          <div class="pas-logo"><b>CC</b><span>CHRISTMASCUP</span></div>
          <strong style=${{ fontSize: size(v.wipeText.title) }}>${v.wipeText.title}</strong>
          <em>${v.wipeText.sub}</em>
        </div></div>
      </div>
    ` : null}
    </div>
  </div>`;
}
