import { html, css, Fragment, React, ink, useFokus } from './lib.js';
import { Stage, Logo, Foto, LiveVideo, zoomCss } from './stage.js';
import { CATALOG, MAX, findTeams, plain } from './teams.js';
import { FUN, mince } from './fun.js';
import { Ikona } from './ikony.js';
import { OpravaTabulky, OpravaZapasu, PavoukRezie } from './upravy.js';
import { Qr, short, signed } from './scenes.js';

const QUICK = [
  ['save', 'Skvělý zákrok'], ['post', 'Tyčka!'], ['scrum', 'Šarvátka'],
  ['injury', 'Zraněný hráč'], ['timeout', 'Oddechový čas'],
];
const KEYS = [
  ['Mezerník', 'Spustit / přerušit čas'], ['A', 'Gól týmu vlevo'], ['L', 'Gól týmu vpravo'], ['X', 'Zajímavý moment'], ['Z', 'Vrátit poslední zápis'],
  ['1 2 3', 'Replay 5, 10, 15 sekund'], ['S', 'Zpomalit replay'], ['V', 'Souhrn'], ['N', 'Další záběr v souhrnu'], ['Esc', 'Zpět na kameru'],
  ['T', 'Tabulka na TV'], ['B', 'Sázky na TV'], ['P', 'Perličky'], ['R', 'Reklama'], ['M', 'Hudba'], ['?', 'Tato nápověda'],
];

// Smazání na dvě ťuknutí.
const Smazat = ({ x, title, label }) => html`<button class="smazat" onClick=${x.onDel} title=${title} aria-label=${label}>${x.delLabel}</button>`;
function B({ k, cls = '', children, ...rest }) {
  return html`<button class=${'b ' + cls} ...${rest}><span>${children}</span>${k ? html`<kbd>${k}</kbd>` : null}</button>`;
}
function Goal({ name, color, logo, k, act }) {
  return html`<button class="b gol-b" onClick=${act} style=${{ background: color, color: ink(color) }}><span><${Logo} id=${logo} size=${84} /><small>GÓL</small>${name}</span><kbd>${k}</kbd></button>`;
}

// Týmy tak, jak je má režie po stranách. Tlačítko Prohodit strany mění jen ovládání, TV ne.
const strany = (v) => {
  const h = { side: 'h', name: v.homeName, color: v.homeColor, logo: v.homeLogo, score: v.scoreH, onGoal: v.onGoalH };
  const a = { side: 'a', name: v.awayName, color: v.awayColor, logo: v.awayLogo, score: v.scoreA, onGoal: v.onGoalA };
  return v.swap ? [a, h] : [h, a];
};

// Zápas: všechno na jedné obrazovce bez posouvání, hlavní tlačítka u krajů.
function Hra({ v, open }) {
  const s = v.mainStep, [vlevo, vpravo] = strany(v);
  return html`<div class="hra">
    <div class="sl">
      <${Goal} name=${vlevo.name} color=${vlevo.color} logo=${vlevo.logo} k="A" act=${vlevo.onGoal} />
      <div class="mrizka">
        ${QUICK.map(([t, l]) => html`<${B} key=${t} onClick=${() => v.onQuick(t, l)} title="Zastaví čas a zapíše událost">${l}</>`)}
        <${B} k="P" onClick=${v.onFun} title="Výmluvy, hádky a další, čas běží dál">Perličky</>
        <div class="b puk"><span>Puk mimo vystřelil:</span></div>
        ${[vlevo, vpravo].map(t => html`<${B} key=${t.side} onClick=${() => v.onOut(t.side)} title="Zastaví čas a vyhodnotí sázky">${t.name}</>`)}
      </div>
    </div>

    <div class="stred">
      ${v.remote ? html`<p class="na-tv">${v.phase}${v.statusChip ? ', ' + v.statusChip.toLowerCase() : ''}<b>Na TV: ${(v.onAir || 'kamera').toLowerCase()}</b></p>` : html`<div class="nahled-obal"><div class="nahled"><${Stage} v=${v} main=${!v.tvOn} /></div></div>`}
      <div class="cas">
        <${B} onClick=${v.onMinus10} title="Ubere 10 sekund">−10 s</>
        <div class="hodiny"><b>${vlevo.score}</b><time>${v.clockDisplay}</time><b>${vpravo.score}</b></div>
        <${B} onClick=${v.onPlus10} title="Přidá 10 sekund">+10 s</>
      </div>
      ${v.soOn ? html`<div class="rada velka">
        <${B} cls="green" onClick=${v.onSOGoal}>${v.soTurn}: gól</>
        <${B} onClick=${v.onSOMiss}>${v.soTurn}: bez gólu</>
        ${v.soWinner ? html`<${B} cls="gold" onClick=${v.onSOFinish}>Vyhrává ${v.soWinner}</>` : null}
      </div>` : html`<div class="rada velka"><${B} cls=${s.kind} k=${s.clickOnly ? null : 'mezerník'} onClick=${s.act}>${s.label}</></div>`}
      ${v.countdown ? html`<div class="rada">
        <${B} cls="gold" k="V" onClick=${v.onSummary}>Pustit souhrn hned (${v.countdown})</>
        <${B} k="Esc" onClick=${v.onCancelCountdown}>Zrušit souhrn</>
      </div>` : v.onAir ? html`<div class="rada vysila">
        ${v.liveReplay ? html`<${B} cls=${v.slow ? 'on' : ''} k="S" onClick=${v.onSlow}>${v.slow ? 'Normální rychlost' : 'Zpomalit'}</>` : null}
        ${v.reelOn ? html`<${B} k="N" onClick=${v.onSkip}>Další záběr</>` : null}
        <${B} cls="red" k="Esc" onClick=${v.onLive}>${v.onAir} → zpět na kameru</>
      </div>` : html`<div class="rada">
        <${B} k="X" onClick=${v.onMoment} title="Uloží záběr do souhrnu, čas běží dál"><${Ikona} id=hvezda />Zajímavý moment</>
        <${B} k="Z" onClick=${v.onUndo} disabled=${!v.lastEvent} title="Vrátí poslední zápis"><${Ikona} id=zpet />${v.lastEvent || 'Zatím nic k vrácení'}</>
      </div>`}
    </div>

    <div class="sl">
      <${Goal} name=${vpravo.name} color=${vpravo.color} logo=${vpravo.logo} k="L" act=${vpravo.onGoal} />
      <div class="mrizka">
        <div class="trojice">
          ${[5, 10, 15].map((n, i) => html`<${B} key=${n} cls="fialova" k=${i + 1} disabled=${!v.canReplay} onClick=${() => v.onReplay(n)} title="Opakovaný záběr">${n} s</>`)}
        </div>
        <${B} cls="fialova" k="V" disabled=${!v.canSummary} onClick=${v.onSummary}>Souhrn</>
        <${B} k="T" onClick=${v.onTable}>Tabulka</>
        <${B} k="B" onClick=${v.onBets}>Sázky</>
        <${B} k="R" onClick=${v.onAd}>Reklama</>
        <${B} k="M" cls=${v.nowPlaying ? 'on' : ''} disabled=${!v.hasMusic} onClick=${v.onMusicQuick}>${v.nowPlaying ? 'Ztišit' : 'Hudba'}</>
        <${B} onClick=${() => open({ kind: 'live', id: v.liveFix.id })} title="Opraví skóre, čas, týmy nebo fázi">Opravit zápas</>
        <${B} cls=${v.swap ? 'on' : ''} onClick=${v.onSwap} title="Přehodí tlačítka týmů vlevo a vpravo, na TV se nic nezmění"><${Ikona} id=prohodit />Prohodit strany</>
        ${v.canSO ? html`<${B} onClick=${v.onSO}>Rozhodnout nájezdy</>` : null}
        ${v.canEnd ? html`<${B} onClick=${v.onEnd}>${v.endLabel}</>` : null}
        <${B} cls="nebezpeci" onClick=${v.onCancelMatch}>${v.cancelLabel}</>
      </div>
    </div>
  </div>`;
}

// Každý s každým, nebo dvě skupiny. U obojího je hned vidět, jak dlouho to potrvá.
function Skupiny({ v }) {
  const g = v.groups, volba = (on, x, info, off) => html`<${B} cls=${on ? 'on' : ''} aria-pressed=${on} disabled=${off} onClick=${x.act}><span>${x.label}<small>${info}</small></span></>`;
  return html`<div class="karta skupiny">
    <h2>Skupiny</h2>
    <div class="volby dve" role="group" aria-label="Systém turnaje">${volba(!g.on, g.toOne, g.one)}${volba(g.on, g.toTwo, g.can || g.on ? g.two : 'Jde od 6 týmů', !g.can && !g.on)}</div>
    ${g.on ? html`<${Fragment}>
      <p>Hraje se jen ve skupině. První dva postupují do semifinále, vítěz jedné skupiny hraje s druhým z té druhé.</p>
      <div class="skupiny-dve">${g.parts.map(p => html`<section key=${p.name}><h3>Skupina ${p.name}</h3>${p.teams.map(t => html`<div key=${t.id}><${Logo} id=${t.logo} color=${t.color} size=${26} /><span>${t.name}</span><${B} disabled=${t.stuck} aria-label=${t.name + ' ' + t.move.label} onClick=${t.move.act}>${t.move.label}</></div>`)}</section>`)}</div>
      <${B} cls=${g.played ? '' : 'gold'} disabled=${v.hasMatch} onClick=${g.draw.act}>${v.hasMatch ? 'Losovat jde jen mezi zápasy' : g.draw.label}</>
    </>` : null}
    ${g.left ? html`<p class="skupiny-konec">${g.left}</p>` : null}
  </div>`;
}

// Program turnaje. Bez all jen to, co se teprve bude hrát.
function Rozpis({ v, all }) {
  const wait = v.program.filter(g => !g.done), rows = all ? v.program : wait.slice(0, 5);
  const tym = (name, hint, color) => html`<span class=${name ? '' : 'nevi'}><i style=${{ background: color }}></i>${name || hint}</span>`;
  return html`<div class="karta rozpis-rezie">
    <h2>${all ? 'Rozpis zápasů' : 'Co se bude hrát'}</h2>
    ${all ? html`<p>${v.teamOpts.length < 2 ? 'Přidej aspoň dva týmy a rozpis se složí sám.' : `${v.teamOpts.length < 5 ? v.teamOpts.length + ' týmy' : v.teamOpts.length + ' týmů'}, ${v.groups.on ? 've dvou skupinách' : 'každý s každým'}, pak ${v.teamOpts.length > 3 ? 'semifinále, o 3. místo a finále' : 'finále'}. Po změně týmů nebo výsledku se přepočítá sám.`}</p>` : null}
    ${rows.length ? html`<ol>${rows.map(g => html`<li key=${g.n} class=${g.live ? 'hraje' : g.next ? 'dalsi' : g.done ? 'hotovo' : ''}>
      <b>${g.n}.</b><div>${tym(g.home, g.homeHint, g.homeColor)}${tym(g.away, g.awayHint, g.awayColor)}${g.tag === 'Skupina' && !g.group ? null : html`<small>${g.group ? 'Skupina ' + g.group : g.tag}</small>`}</div>
      ${g.done || g.live ? html`<strong>${g.sh} : ${g.sa}</strong>` : null}${g.live ? html`<em>Hraje se</em>` : g.next ? html`<em>Další</em>` : null}
      ${all && g.ready && !g.next ? html`<${B} onClick=${async () => { await g.onPrepare(); v.tabs.find(t => t.k === 'zapas').act(); }}>Hrát teď</>` : null}
    </li>`)}</ol>` : html`<p>${v.planOver ? 'Turnaj je odehraný.' : 'Rozpis je prázdný.'}</p>`}
    ${!all && wait.length > rows.length ? html`<p>Dál ještě ${wait.length - rows.length}, celý rozpis je v záložce Turnaj.</p>` : null}
  </div>`;
}

function Priprava({ v }) {
  const teams = v.teamOpts.map(o => html`<option key=${o.id} value=${o.id}>${o.name}</option>`);
  return html`<div class="priprava">
    <div class="sloupec">
      ${v.remote ? null : html`<div class="nahled"><${Stage} v=${v} main=${!v.tvOn} /></div>`}
      ${v.countdown ? html`<div class="rada">
        <${B} cls="gold" k="V" onClick=${v.onSummary}>Pustit souhrn hned (${v.countdown})</>
        <${B} k="Esc" onClick=${v.onCancelCountdown}>Zrušit souhrn</>
      </div>` : v.onAir ? html`<div class="rada">
        ${v.reelOn ? html`<${B} k="N" onClick=${v.onSkip}>Další záběr</>` : null}
        <${B} cls="red" k="Esc" onClick=${v.onLive}>${v.onAir} → zpět na kameru</>
      </div>` : null}
      ${v.postLine ? html`<div class="karta">
        <h2>Odehráno</h2>
        <div class="odehrano">${v.postLine}</div>
        <div class="rada">
          <${B} cls="fialova" k="V" disabled=${!v.canSummary} onClick=${v.onSummary}>Souhrn zápasu</>
          <${B} k="T" onClick=${v.onTable}>Tabulka</>
          <${B} cls=${v.finalDone ? 'gold' : ''} onClick=${v.onCeremony}>Vyhlášení vítězů</>
        </div>
      </div>` : null}
    </div>
    <div class="sloupec">
      <div class="karta">
        <h2>Další zápas</h2>
        ${v.setup.own && v.planLine ? html`<div class="rada mimo"><p>Vybráno ručně. Podle rozpisu je na řadě ${v.planLine}.</p><${B} onClick=${v.onPlan}>Vrátit podle rozpisu</></div>`
          : html`<p>${v.planOver ? 'Turnaj je odehraný. Další zápas si vyber ručně.' : v.planTag === 'Skupina' ? `Vybráno podle rozpisu. ${v.groups.on ? 'Ve skupinách' : 'Ve skupině'} zbývá ${v.groupLeft} z ${v.groupTotal}.` : v.planLine ? 'Vybráno podle rozpisu a výsledků.' : 'Vyber týmy.'}</p>`}
        <div class="dva">
          <label>Domácí<select value=${v.setup.homeId} onChange=${v.onSetupHome}>${teams}</select></label>
          <label>Hosté<select value=${v.setup.awayId} onChange=${v.onSetupAway}>${teams}</select></label>
        </div>
        <label>Fáze turnaje<select value=${v.setup.tag} onChange=${v.onSetupTag}>${v.tagOpts.map(o => html`<option key=${o} value=${o}>${o}</option>`)}</select></label>
        <div class="delka" role="group" aria-label="Délka zápasu"><span>Délka zápasu</span>
          ${['3', '5', '10'].map(n => html`<${B} key=${n} cls=${String(v.setup.min) === n ? 'on' : ''} aria-pressed=${String(v.setup.min) === n} onClick=${() => v.onLength(n)}>${n} min</>`)}
          <label>Jinak (minut)<input type="number" inputmode="numeric" min="1" max="30" value=${v.setup.min} onChange=${v.onSetupMin} aria-label="Délka zápasu v minutách" /></label>
        </div>
        <${B} cls="gold hlavni" disabled=${v.sameTeams || v.badLength} onClick=${v.onStartMatch}>${v.sameTeams ? 'Vyber dva různé týmy' : v.badLength ? 'Délka musí být 1 až 30 minut' : 'Zahájit zápas'}</>
      </div>
      <${Rozpis} v=${v} />
      ${v.evLogOn ? html`<div class="karta">
        <h2>Záznam událostí</h2>
        <div class="log">${v.evRows.map((e, i) => html`<div key=${i}><time>${e.when}</time><span>${e.label}</span></div>`)}</div>
      </div>` : null}
    </div>
  </div>`;
}

function Turnaj({ v, open }) {
  return html`<${Fragment}>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
      <div style=${css(`display:flex;align-items:center;justify-content:space-between;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>TÝMY</div>
        <button onClick=${v.onAddTeam} title="Přidá nový tým do turnaje" style=${css(`padding:5px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:700;font-size:12px;cursor:pointer;`)}>+ Přidat</button>
      </div>
      ${v.teamRows.map(tr => html`<div key=${tr.id} class="tym">
        <button class="tym-znak" onClick=${tr.onEdit} title="Barva a logo" aria-label=${'Upravit tým ' + tr.name} style=${{ background: tr.color }}><${Logo} id=${tr.logo} size=${40} /></button>
        <input value=${tr.name} onChange=${tr.onName} aria-label="Jméno týmu" />
        <span class="kod" title="Kód, kterým se tým přihlásí na mobilu"><small>Kód</small>${tr.code}</span>
        <button class="b" onClick=${tr.onEdit}>Upravit</button>
      </div>`)}
      <p class="kod-rada">Dej každému týmu jeho kód. Na mobilu si pak sám nastaví fotku, barvu, logo, píseň a popis.</p>
    </div>
    <${Skupiny} v=${v} />
    <${Rozpis} v=${v} all />
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>${v.groups.on ? 'TABULKY SKUPIN' : 'TABULKA SKUPINY'}</div>
      <div style=${css(`display:grid;grid-template-columns:24px 1fr 30px 30px 30px 30px 62px 36px;padding:4px 2px;font-size:10.5px;font-weight:700;letter-spacing:1px;color:#8296AD;`)}>
        <div>#</div><div>TÝM</div><div style=${css(`text-align:center;`)}>Z</div><div style=${css(`text-align:center;`)}>V</div><div style=${css(`text-align:center;`)}>R</div><div style=${css(`text-align:center;`)}>P</div><div style=${css(`text-align:center;`)}>SKÓRE</div><div style=${css(`text-align:center;`)}>B</div>
      </div>
      ${v.standRows.map((s, i) => html`<${Fragment} key=${i}>
        ${s.group && s.pos === 1 ? html`<h3 class="skupina-nazev">Skupina ${s.group}</h3>` : null}
        <div style=${css(`display:grid;grid-template-columns:24px 1fr 30px 30px 30px 30px 62px 36px;align-items:center;padding:5px 2px;border-top:1px solid #14243A;font-size:13.5px;`)}>
          <div style=${css(`color:#8296AD;`)}>${s.pos}</div>
          <div style=${css(`display:flex;align-items:center;gap:7px;min-width:0;`)}><${Logo} id=${s.logo} color=${s.color} size=${22} /><div style=${css(`color:#EDF3FA;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`)}>${s.name}</div></div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.z}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.v}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.r}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.p}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.sk}</div>
          <div style=${css(`text-align:center;color:#F4D998;font-weight:700;`)}>${s.b}</div>
        </div>
      </>`)}
      ${v.tableFix.on ? html`<div style=${css(`font-size:12.5px;color:#F4D998;`)}>${v.tableFix.order ? 'Pořadí je ruční, další zápasy ho nezmění.' : 'Některá čísla jsou upravená ručně.'}</div>` : null}
      <${B} onClick=${() => open({ kind: 'table' })}>Upravit tabulku</>
      <button onClick=${v.onToggleIntermission} title="Zobrazí / skryje velkou tabulku přes celý přenos – ideální na TV mezi zápasy" style=${css(`margin-top:4px;padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:13px;cursor:pointer;`)}>${v.intermissionBtnLabel}</button>
    </div>
    <${PavoukRezie} v=${v} onFix=${(id) => open({ kind: 'match', id })} onAdd=${(game) => open({ kind: 'new', game })} />
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>STATISTIKY TÝMŮ</div>
      <div style=${css(`display:grid;grid-template-columns:1fr 52px 52px 52px;padding:4px 2px;font-size:10.5px;font-weight:700;letter-spacing:1px;color:#8296AD;`)}>
        <div>TÝM</div><div style=${css(`text-align:center;`)}>ZÁPASY</div><div style=${css(`text-align:center;`)}>VÝHRY</div><div style=${css(`text-align:center;`)}>GÓLY</div>
      </div>
      ${v.statRows.map((s, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:grid;grid-template-columns:1fr 52px 52px 52px;align-items:center;padding:5px 2px;border-top:1px solid #14243A;font-size:13.5px;`)}>
          <div style=${css(`display:flex;align-items:center;gap:7px;`)}><div style=${css(`width:5px;height:14px;border-radius:2px;background:${s.color};`)}></div><div style=${css(`color:#EDF3FA;`)}>${s.name}</div></div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.z}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.v}</div>
          <div style=${css(`text-align:center;color:#F4D998;font-weight:700;`)}>${s.g}</div>
        </div>
      </>`)}
    </div>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>HISTORIE ZÁPASŮ</div>
      <${B} disabled=${v.teamOpts.length < 2} onClick=${() => open({ kind: 'new', game: { homeId: v.setup.homeId, awayId: v.setup.awayId, tag: v.setup.tag, sh: 0, sa: 0, so: false } })}>Dopsat výsledek ručně</>
      ${v.histEmpty ? html`<div style=${css(`font-size:13px;color:#8296AD;`)}>Zatím žádný odehraný zápas.</div>` : null}
      ${v.histRows.map((h, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #14243A;`)}>
          <div style=${css(`flex:1 1 0;min-width:0;`)}>
            <div style=${css(`font-size:13.5px;color:#EDF3FA;`)}>${h.line}</div>
            <div style=${css(`font-size:11px;color:#8296AD;margin-top:1px;`)}>${h.sub}</div>
          </div>
          <button onClick=${() => open({ kind: 'match', id: h.fix.id })} title="Opraví týmy, skóre nebo fázi" style=${css(`padding:8px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:700;font-size:13px;cursor:pointer;`)}>Opravit</button>
          <button onClick=${h.onPlay} disabled=${!h.canPlay} title="Pustí na TV souhrn zápasu z uložených záběrů" style=${css(`padding:8px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:13px;cursor:pointer;`)}>Souhrn</button>
              <button onClick=${h.onDel} title="Smazat záznam" style=${css(`min-width:36px;height:36px;padding:0 8px;border-radius:6px;border:1px solid #4A2630;background:transparent;color:#F08085;font-size:14px;cursor:pointer;line-height:1;`)}>${h.delLabel}</button>
        </div>
      </>`)}
    </div>
  </>`;
}

// Playlisty a reklamy na jedno ťuknutí.
const TIPS = {
  music: [['Hokejové písně CZ/SK', 'https://www.youtube.com/playlist?list=PL4XD1TH8pvrtNCIveu4HudtMIZH5ZIDdJ'], ['Hokejové songy a rock', 'https://www.youtube.com/playlist?list=PLDhaVO5BnyDREvx3MtzVfJkUXsN4ofevj'], ['Zavolejte stráže', 'https://www.youtube.com/watch?v=JqgoGMdIYaA']],
  ad: [['Vánoční reklamy', 'https://www.youtube.com/playlist?list=PL755A8BBF30CBACE8'], ['Kofola: zlaté prasátko', 'https://www.youtube.com/watch?v=f5hEBU725ec'], ['Škoda: Jedině Růčo', 'https://www.youtube.com/watch?v=hv54XKNu-R8'], ['Kaufland: Tak určitě!', 'https://www.youtube.com/watch?v=sh23AdNgfhA'], ['Reklamy 90. let', 'https://www.youtube.com/playlist?list=PLsf0IiTvpSlgk1_d8fhzo5qTzvXIx5DFI']],
};
function PridatYoutube({ v, kind, add }) {
  const [url, setUrl] = React.useState('');
  const send = async (e) => { e.preventDefault(); if (url.trim() && await add(url)) setUrl(''); };
  return html`<div class="balicek">
    <form class="rada yt-form" onSubmit=${send}>
      <input value=${url} onChange=${(e) => setUrl(e.target.value)} placeholder="Odkaz na video nebo playlist z YouTube" aria-label=${kind === 'ad' ? 'YouTube odkaz na reklamu' : 'YouTube odkaz na hudbu'} />
      <button class="b" disabled=${!!v.ytBusy || !url.trim()}>${v.ytBusy === kind ? 'Přidávám…' : 'Přidat'}</button>
    </form>
    ${v.ytErr[kind] ? html`<div class="chyba" role="alert">${v.ytErr[kind]}</div>` : null}
    <details><summary>Tipy z YouTube</summary>${TIPS[kind].map(([name, link]) => html`<button key=${link} class="b" disabled=${!!v.ytBusy} onClick=${() => add(link)}>+ ${name}</button>`)}</details>
    <p>${kind === 'music' ? 'Z odkazu s časem (Sdílet, Začít v) bude hrát od toho místa. ' : ''}Z playlistu se přidá prvních 15 videí. YouTube potřebuje internet a zní vždy z výchozího výstupu Windows.</p>
  </div>`;
}

// Od kdy a jak dlouho písnička hraje. Bez délky až do konce.
function Kousek({ t }) {
  const [from, setFrom] = React.useState(t.cut ? t.cut.from : ''), [len, setLen] = React.useState(t.cut ? t.cut.len : '');
  const same = from === (t.cut ? t.cut.from : '') && (!from || len === t.cut?.len);
  return html`<form class="kousek" onSubmit=${(e) => { e.preventDefault(); t.onCut(from, len); }}>
    <label>Od <input value=${from} onChange=${(e) => setFrom(e.target.value)} placeholder="začátku" aria-label=${'Začátek: ' + t.name} /></label>
    <label>Sekund <input inputMode="numeric" value=${len} onChange=${(e) => setLen(e.target.value)} placeholder="do konce" disabled=${!from} aria-label=${'Délka v sekundách: ' + t.name} /></label>
    <button class="b" disabled=${same}>Uložit</button>
  </form>`;
}

function Media({ v }) {
  return html`<${Fragment}>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>HUDBA DO PŘERUŠENÍ</div>
      <label title="Přidá skladby do playlistu – hrají při přerušení hry a vždy dohrají" style=${css(`display:block;padding:12px;border:1px dashed #2A3E58;border-radius:8px;text-align:center;color:#8FA3BC;font-size:13px;cursor:pointer;`)}>
        Klikni a vyber MP3 soubory
        <input type="file" accept="audio/*" multiple=${true} onChange=${v.onMusicFiles} style=${css(`display:none;`)} />
      </label>
      <div style=${css(`font-size:11.5px;color:#8296AD;line-height:1.4;`)}>${v.uploading ? 'Ukládám soubory…' : 'Skladby se ukládají do počítače s režií a příště tu budou.'}</div>
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
        <button onClick=${v.onAutoDJ} title="Auto DJ: při každém přerušení hry pustí jednu náhodnou skladbu, ta dohraje a pak je ticho" style=${css(`flex:1 1 0;padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>${v.autoDJLabel}</button>
        <button onClick=${v.onMusicQuick} title="Ručně pustí / zastaví náhodnou skladbu" style=${css(`flex:1 1 0;padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>${v.musicQuickLabel}</button>
      </div>
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
        <div style=${css(`font-size:12px;color:#7E93AC;min-width:64px;`)}>Hlasitost</div>
        <input type="range" min="0" max="1" step="0.05" value=${v.musicVol} onChange=${v.onMusicVol} title="Hlasitost hudby a reklamních videí" style=${css(`flex:1 1 0;accent-color:#D9A441;`)} />
      </div>
      ${v.nowPlaying ? html`
        <div style=${css(`display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:#14243A;`)}>
          <div style=${css(`width:8px;height:8px;border-radius:4px;background:#2EBD85;animation:wcPulse 1.2s ease infinite;`)}></div>
          <div style=${css(`flex:1 1 0;font-size:13px;color:#EDF3FA;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`)}>${v.nowPlaying}</div>
          <button onClick=${v.onSkipTrack} title="Přeskočí na jinou náhodnou skladbu" style=${css(`padding:5px 10px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-size:12px;font-weight:700;cursor:pointer;`)}>Další</button>
        </div>
      ` : null}
      <div class="balicek">
        <button class=${'b' + (v.packMusic ? ' on' : '')} aria-pressed=${v.packMusic} onClick=${v.onPackMusic}>Vestavěné skladby: ${v.packMusic ? 'zapnuto' : 'vypnuto'}</button>
        <details><summary>Vyzkoušet skladby</summary>${v.packTracks.map(t => html`<button key=${t.name} class="b" onClick=${t.onPlay}>${t.name}</button>`)}</details>
      </div>
      ${v.hasHits ? null : html`<div class="balicek">
        <button class="b" disabled=${!!v.ytBusy} onClick=${v.onHits}>${v.ytBusy === 'music' ? 'Přidávám…' : `Přidat ${v.hits} refrénů na přerušení`}</button>
        <p>České i zahraniční stadionové hity z YouTube, každý začne refrénem. Hrají samy, když je zapnutý Auto DJ a otevřené TV okno.</p>
      </div>`}
      <${PridatYoutube} v=${v} kind="music" add=${v.onYtMusic} />
      ${v.trackRows.map(t => html`<div class="skladba" key=${t.id}>
        <div style=${css(`display:flex;align-items:center;gap:8px;padding:5px 0;`)}>
          <button onClick=${t.onPlay} title="Pustí tuto skladbu" style=${css(`padding:5px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-size:12px;font-weight:700;cursor:pointer;`)}>Přehrát</button>
          <div style=${css(`flex:1 1 0;min-width:0;font-size:13px;color:#C7D4E4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`)}>${t.yt ? html`<${Ikona} id=prehrat />` : null}${t.name}</div>
          <${Smazat} x=${t} title="Smaže skladbu z playlistu i z počítače" label=${'Smazat skladbu ' + t.name} />
        </div>
        ${t.yt ? html`<details class="kousek-obal"><summary>${t.cut ? `Hraje od ${t.cut.from}${t.cut.len ? `, ${t.cut.len} s` : ' do konce'}` : 'Hraje celá, nastavit refrén'}</summary><${Kousek} key=${t.cut ? t.cut.from + '/' + t.cut.len : ''} t=${t} /></details>` : null}
      </div>`)}
    </div>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>REKLAMY · VIDEA</div>
      <label title="Přidá MP4 videa, která můžeš pouštět jako reklamní přestávku přes celý přenos" style=${css(`display:block;padding:12px;border:1px dashed #2A3E58;border-radius:8px;text-align:center;color:#8FA3BC;font-size:13px;cursor:pointer;`)}>
        Klikni a vyber MP4 videa
        <input type="file" accept="video/*" multiple=${true} onChange=${v.onVidFiles} style=${css(`display:none;`)} />
      </label>
      <div style=${css(`font-size:11.5px;color:#8296AD;line-height:1.4;`)}>Video překryje přenos jako reklamní přestávka a po skončení se samo vrátí kamera. Tlačítko „Reklama" v zápase vybírá náhodně.</div>
      <div class="balicek">
        <button class=${'b' + (v.packAds ? ' on' : '')} aria-pressed=${v.packAds} onClick=${v.onPackAds}>Vestavěné reklamy: ${v.packAds ? 'zapnuto' : 'vypnuto'}</button>
        <details><summary>Vyzkoušet reklamy</summary>${v.packSpots.map(t => html`<button key=${t.name} class="b" onClick=${t.onPlay}>${t.name}</button>`)}</details>
      </div>
      <${PridatYoutube} v=${v} kind="ad" add=${v.onYtAd} />
      ${v.vidRows.map((v, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #14243A;`)}>
          <button onClick=${v.onPlay} title="Přehraje toto video přes přenos" style=${css(`padding:5px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-size:12px;font-weight:700;cursor:pointer;`)}>Přehrát</button>
          <div style=${css(`flex:1 1 0;min-width:0;font-size:13px;color:#C7D4E4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`)}>${v.yt ? html`<${Ikona} id=prehrat />` : null}${v.name}</div>
          <${Smazat} x=${v} title="Smaže video ze seznamu i z počítače" label=${'Smazat video ' + v.name} />
        </div>
      </>`)}
    </div>
  </>`;
}

function Kamera({ v }) {
  const posuv = (label, value, onChange, min, max, off) => html`<label class="posuv"><span>${label}</span><input type="range" min=${min} max=${max} step="1" value=${value} disabled=${off} onChange=${onChange} /></label>`;
  return html`<div class="karta">
    <h2>Kamera a televize</h2>
    <select value=${v.camId} onChange=${v.onCamPick} title="Výběr kamery, GoPro se hlásí jako GoPro Webcam">${v.camOpts.map(c => html`<option key=${c.id} value=${c.id}>${c.label}</option>`)}</select>
    ${v.remote ? null : html`<select value=${v.micId} onChange=${v.onMicPick} title="Mikrofon, který nahrává jásot do uložených záběrů">${v.micOpts.map(m => html`<option key=${m.id} value=${m.id}>${m.label}</option>`)}</select>`}
    <div class="rada">
      <${B} onClick=${v.onStartCam}>${v.camInfo ? 'Restartovat kameru' : 'Spustit kameru'}</>
      <${B} onClick=${v.onRefreshCams}>Obnovit seznam</>
    </div>
    ${v.stream && !v.remote ? html`<div class="zoom-nahled"><${LiveVideo} stream=${v.stream} style=${css('display:block;width:100%;height:100%;object-fit:cover;' + zoomCss(v))} /></div>` : null}
    <${B} cls=${v.mirror ? 'on' : ''} onClick=${v.onMirror} title="Když kamera stojí na druhé straně stolu"><${Ikona} id=prohodit />Zrcadlit obraz: ${v.mirror ? 'zapnuto' : 'vypnuto'}</>
    ${posuv(`Přiblížení ${(v.zoom / 100).toFixed(2).replace('.', ',')}×`, v.zoom, v.onZoom, 100, 300)}
    ${posuv('Doleva / doprava', v.zoomX, v.onZoomX, 0, 100, v.zoom <= 100)}
    ${posuv('Nahoru / dolů', v.zoomY, v.onZoomY, 0, 100, v.zoom <= 100)}
    ${v.zoom > 100 ? html`<${B} onClick=${v.onZoomOff}>Zrušit přiblížení</>` : null}
    <p>${v.camInfo ? 'Kamera běží: ' + v.camInfo + '.' : 'Kamera je vypnutá.'} Windows musí mít obrazovku rozšířenou (Win + P → Rozšířit). V TV okně pak jednou klikni, přepne se na celou obrazovku.</p>
    ${v.camInfo ? html`<p>${v.micErr || (v.micLabel ? `Se záběry se nahrává i zvuk (${v.micLabel}). Na TV nehraje.` : 'Záběry se ukládají bez zvuku.')}</p>` : null}
  </div>`;
}

// Režie na tabletu v domácí síti.
function Tablet({ v }) {
  const url = v.guests.url && v.guests.url + 'administrace';
  return html`<div class="karta">
    <h2>Ovládání z tabletu</h2>
    ${!v.tablet ? html`<p>Tablet na domácí Wi-Fi bude ovládat všechno, co je tady. Kamera, zvuk i TV dál poběží na tomto počítači.</p>`
      : url ? html`<div class="sazky-karta"><${Qr} url=${url} size=${170} /><div>
        <p>Naskenuj kód tabletem, nebo na něm otevři <b>${short(url)}</b>.</p>
        <p>Heslo tu není: kdo je na tvojí Wi-Fi a zná adresu, může ovládat zápas i mazat data. Tenhle kód hostům neukazuj.</p>
        <p>${v.tablets ? 'Připojeno tabletů: ' + v.tablets : 'Zatím není připojený žádný tablet.'}</p>
      </div></div>` : html`<p>${v.guests.lan ? 'Počítač není připojený k žádné síti.' : 'Tablet se zatím nepřipojí. Ukonči appku, spusť ji přes start.bat a potvrď povolení pro domácí síť.'}</p>`}
    <${B} cls=${v.tablet ? 'on' : ''} onClick=${v.onTablet}>Ovládání z tabletu: ${v.tablet ? 'zapnuto' : 'vypnuto'}</>
  </div>`;
}

function Dalsi({ v }) {
  return html`<${Fragment}>
    ${v.remote ? null : html`<${Tablet} v=${v} />`}
    <${Kamera} v=${v} />
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>PŘENOS</div>
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
        <div style=${css(`font-size:13px;color:#9FB1C6;min-width:118px;`)}>Styl komentátora</div>
        <select value=${v.personaSel} onChange=${v.onPersona} title="Platí pro AI texty, připravené hlášky jsou pro všechny styly stejné" style=${css(`flex:1 1 0;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
          <option value="Mix">Mix – vtipný i epický</option>
          <option value="Ironik">Ironik – suchý humor</option>
          <option value="Epik">Epik – velké drama</option>
          <option value="Seriózní">Seriózní – profesionál</option>
        </select>
      </div>
      <button onClick=${v.onTts} title="Hlas prohlížeče přečte každý komentář nahlas (česky) – slyšet i na TV" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;text-align:left;`)}>${v.ttsLabel}</button>
      ${v.ttsOn ? html`
        <div style=${css(`display:flex;flex-direction:column;gap:8px;padding:10px;border:1px solid #1C2C40;border-radius:8px;background:#0E1928;`)}>
          <select value=${v.ttsEngine} onChange=${v.onTtsEngine} title="Zdroj hlasu: prohlížeč je zdarma; OpenAI a ElevenLabs zní výrazně přirozeněji, ale potřebují tvůj API klíč (placené, ~haléře za hlášku)" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)}>
            <option value="browser">Hlas prohlížeče (zdarma)</option>
            <option value="openai">OpenAI TTS (API klíč)</option>
            <option value="eleven">ElevenLabs (API klíč)</option>
          </select>
          ${v.engBrowser ? html`
            <select value=${v.voiceSel} onChange=${v.onVoicePick} title="Hlas ze systému / prohlížeče. Nejpřirozenější bývají hlasy Google nebo Microsoft (Natural); české jsou označené hvězdičkou" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)}>
              ${v.voiceOpts.map((v, i) => html`<${Fragment} key=${i}><option value=${v.id}>${v.label}</option></>`)}
            </select>
            <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
              <div style=${css(`font-size:12px;color:#7E93AC;min-width:64px;`)}>Rychlost</div>
              <input type="range" min="0.7" max="1.4" step="0.05" value=${v.ttsRate} onChange=${v.onTtsRate} title="Tempo řeči komentátora" style=${css(`flex:1 1 0;accent-color:#D9A441;`)} />
            </div>
            <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
              <div style=${css(`font-size:12px;color:#7E93AC;min-width:64px;`)}>Výška</div>
              <input type="range" min="0.6" max="1.4" step="0.05" value=${v.ttsPitch} onChange=${v.onTtsPitch} title="Nižší hodnota = hlubší hlas" style=${css(`flex:1 1 0;accent-color:#D9A441;`)} />
            </div>
            <div style=${css(`font-size:11.5px;color:#8296AD;line-height:1.4;`)}>Nejlépe zní „Google čeština" (Chrome) nebo „Microsoft … Online Natural" (Edge).</div>
          ` : null}
          ${v.engOpenAI ? html`
            ${v.remote ? html`<p>API klíč se zadává jen na počítači.</p>` : html`<input type="password" value=${v.oaiKey} onChange=${v.onOaiKey} placeholder="OpenAI API klíč (sk-…)" title="Klíč se ukládá jen v tomto prohlížeči a posílá přímo do OpenAI" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)} />`}
            <select value=${v.oaiVoice} onChange=${v.onOaiVoice} title="Hlas OpenAI (model gpt-4o-mini-tts, česky umí přirozeně)" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)}>
              <option value="ash">Ash – hlubší, komentátorský</option>
              <option value="onyx">Onyx – mužský, klidný</option>
              <option value="verse">Verse – mužský, výrazný</option>
              <option value="echo">Echo – mužský</option>
              <option value="alloy">Alloy – neutrální</option>
              <option value="nova">Nova – ženský, svěží</option>
              <option value="coral">Coral – ženský, vřelý</option>
              <option value="shimmer">Shimmer – ženský</option>
            </select>
            <div style=${css(`font-size:11.5px;color:#8296AD;line-height:1.4;`)}>Klíč vytvoříš na platform.openai.com → API keys. Hlas dostane instrukci mluvit jako nadšený hokejový komentátor.</div>
          ` : null}
          ${v.engEleven ? html`
            ${v.remote ? html`<p>API klíč se zadává jen na počítači.</p>` : html`<input type="password" value=${v.elKey} onChange=${v.onElKey} placeholder="ElevenLabs API klíč" title="Klíč se ukládá jen v tomto prohlížeči a posílá přímo do ElevenLabs" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)} />`}
            <input value=${v.elVoiceId} onChange=${v.onElVoiceId} placeholder="Voice ID (nepovinné – jinak hlas Liam)" title="ID hlasu z Voice Library / My Voices → ⋯ → Copy voice ID" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)} />
            <div style=${css(`font-size:11.5px;color:#8296AD;line-height:1.4;`)}>Model eleven_multilingual_v2 s velmi přirozenou češtinou. Klíč najdeš na elevenlabs.io → Profile → API keys.</div>
          ` : null}
          <button onClick=${v.onTtsTest} title="Přehraje ukázkovou hlášku zvoleným hlasem" style=${css(`padding:9px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:13px;cursor:pointer;`)}>Test hlasu</button>
          ${v.ttsErr ? html`<div style=${css(`font-size:12px;color:#F08085;line-height:1.4;`)}>${v.ttsErr}</div>` : null}
        </div>
      ` : null}
      <button onClick=${v.onSiren} title="Zvuky: výkřik při gólu a buzzer na konci zápasu" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;text-align:left;`)}>${v.sirenLabel}</button>
          <button onClick=${v.onAutoSum} title="Po konci zápasu se po pětisekundovém odpočtu pustí nejlepší záběry" style=${css(`padding:12px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;text-align:left;`)}>Automatický souhrn po zápase: ${v.autoSum ? 'zapnuto' : 'vypnuto'}</button>
          <button onClick=${v.onAi} disabled=${v.aiTest} title="Texty píše Claude Code nainstalovaný a přihlášený na tomto počítači" style=${css(`padding:12px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;text-align:left;`)}>AI texty přes Claude Code: ${v.aiTest ? 'zkouším…' : v.ai ? 'zapnuto' : 'vypnuto'}</button>
          ${v.aiErr ? html`<div role="alert" style=${css(`font-size:12.5px;color:#F08085;line-height:1.4;`)}>${v.aiErr}</div>` : null}
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
            <div style=${css(`font-size:13px;color:#9FB1C6;min-width:118px;`)}>Hláška každých ${v.commentSec} s</div>
            <input type="range" min="15" max="120" step="5" value=${v.commentSec} onChange=${v.onCommentSec} title="Jak často komentátor promluví sám od sebe během hry" style=${css(`flex:1 1 0;accent-color:#D9A441;`)} />
          </div>
          <select value=${v.outId} onChange=${v.onOutPick} title="Kam jde hudba, siréna, reklamy a hlas z ElevenLabs / OpenAI" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
            ${v.outOpts.map(o => html`<option key=${o.id} value=${o.id}>${o.label}</option>`)}
          </select>
          <button onClick=${v.onRefreshOuts} title="Prohlížeč názvy výstupů ukáže až po povolení mikrofonu. Nic se nenahrává" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>Načíst zvukové výstupy (TV / notebook)</button>
          ${v.outErr ? html`<div style=${css(`font-size:12.5px;color:#F08085;`)}>${v.outErr}</div>` : null}
          <div style=${css(`font-size:11.5px;color:#8296AD;line-height:1.5;`)}>Hlas prohlížeče hraje vždy do výchozího výstupu Windows. Ostatní zvuky jdou do výstupu vybraného tady.</div>
    </div>
    <${Zalohy} b=${v.backups} dir=${v.backupDir} />
    <div style=${css(`background:#101C2B;border:1px solid #2C1C20;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>DATA</div>
      <button onClick=${v.onPrune} disabled=${!v.oldClips} title="Nechá jen záběry posledního zápasu. Výsledky zůstanou" style=${css(`padding:12px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;text-align:left;`)}>${v.pruneLabel}</button>
          <button onClick=${v.onResetData} title="Smaže týmy, zápasy, záběry i nastavení. Hudba a reklamy zůstanou. Potvrzuje se druhým kliknutím" style=${css(`padding:10px;border-radius:8px;border:1px solid #4A2630;background:transparent;color:#F08085;font-weight:600;font-size:13px;cursor:pointer;`)}>${v.resetLabel}</button>
      <div style=${css(`font-size:11.5px;color:#8296AD;`)}>Vše se ukládá do složky data vedle appky. Uložené záběry: ${v.clipInfo}.</div>
    </div>
  </>`;
}

// Automatické zálohy a návrat k nim.
const kolik = (n, one, few, many) => n + ' ' + (n === 1 ? one : n > 1 && n < 5 ? few : many);
function kdy(at) {
  const d = new Date(at), time = d.toLocaleTimeString('cs', { hour: '2-digit', minute: '2-digit' }), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(at).setHours(0, 0, 0, 0)) / 864e5);
  return (days === 0 ? 'Dnes' : days === 1 ? 'Včera' : d.toLocaleDateString('cs')) + ' ' + time;
}
function Zalohy({ b, dir }) {
  const [all, setAll] = React.useState(false), rows = all ? b.rows : b.rows.slice(0, 4);
  return html`<section class="zalohy">
    <h2>Zálohy</h2>
    <p>Turnaj se zálohuje sám každých 5 minut a po každém zápase.</p>
    ${b.err ? html`<p class="zalohy-chyba" role="alert">Poslední záloha se nepovedla: ${b.err}.</p>` : null}
    <button class="b" disabled=${!!b.busy} onClick=${b.onNow}>${b.busy || 'Zálohovat teď'}</button>
    ${rows.map(r => html`<div class="zaloha" key=${r.id}>
      <div><strong>${kdy(r.at)}</strong>${r.why ? html` <em>${r.why}</em>` : null}<small>${kolik(r.matches, 'zápas', 'zápasy', 'zápasů')}, ${kolik(r.teams, 'tým', 'týmy', 'týmů')}, ${kolik(r.guests, 'sázkař', 'sázkaři', 'sázkařů')}${r.missing ? ', chybí ' + kolik(r.missing, 'soubor', 'soubory', 'souborů') : ''}</small></div>
      <button class="b" disabled=${!!b.busy} onClick=${r.onRestore}>${r.label}</button>
    </div>`)}
    ${b.rows.length > 4 ? html`<button class="b" onClick=${() => setAll(!all)}>${all ? 'Jen poslední' : `Všechny zálohy (${b.rows.length})`}</button>` : null}
    ${b.rows.length ? html`<p>Obnova vrátí celý turnaj i nastavení do té chvíle. Současný stav se předtím sám zazálohuje.</p>` : html`<p>Zatím tu žádná záloha není.</p>`}
    ${dir ? html`<p class="zalohy-kde">Složka se zálohami: ${dir}</p>` : null}
  </section>`;
}

// Kdo sázku vyhrál, rozhodne režie jedním ťuknutím. Omyl jde vrátit.
const bets = (n) => n === 1 ? '1 sázka' : n > 1 && n < 5 ? n + ' sázky' : n + ' sázek';
function Rozhodnout({ v }) {
  const { pending = [], decided = [] } = v.guests, [busy, setBusy] = React.useState(false);
  const run = async (f) => { setBusy(true); await f(); setBusy(false); };
  return html`<div class="karta">
    <h2>Rozhodnout sázky</h2>
    <p>Ťukni na to, co se stalo, a výhry se hned vyplatí. Co zapíšeš při hře nebo přes Perličky, se rozhodne samo.</p>
    ${pending.length ? pending.map(k => html`<div class="rozhodnout" key=${k.match + k.market}>
      <h3><${Ikona} id=${k.icon} />${k.title}</h3>
      <p>${k.count ? `${bets(k.count)}, ve hře ${k.stake.toLocaleString('cs-CZ')} ${mince(k.stake)}` : 'Zatím nikdo nevsadil'}${k.past ? ', minulý zápas' : ''}${k.closed ? ', sázení uzavřeno' : ''}</p>
      <div class="moznosti">${k.picks.map(p => html`<${B} key=${p.id} disabled=${busy} style=${{ borderColor: p.color || '#D9A441' }} onClick=${() => run(() => v.onDecide(k, p.id))}>${p.label}</>`)}</div>
      <div class="moznosti vedlejsi">${k.custom ? html`<${B} disabled=${busy} onClick=${() => run(() => v.onCloseCustom(k))}>${k.closed ? 'Znovu otevřít sázení' : 'Uzavřít sázení'}</>` : null}<${B} disabled=${busy} onClick=${() => run(() => v.onDecide(k, null))}>${k.count ? 'Vrátit vklady' : 'Zrušit sázku'}</></div>
    </div>`) : html`<p>Teď není co rozhodovat. Zábavná sázka se tu objeví, jakmile na ni někdo vsadí.</p>`}
    ${decided.length ? html`<h2>Rozhodnuté ručně</h2><div class="rozhodnute">${decided.map(x => html`<div key=${x.id}><span>${x.label}<small>${x.void ? 'Vklady jsou zpátky.' : x.winners.length ? 'Vyhráli: ' + x.winners.map(w => `${w.name} ${signed(w.won)}`).join(', ') : x.count ? 'Nikdo netrefil.' : 'Nikdo nevsadil.'}</small></span><${B} disabled=${busy} onClick=${() => run(() => v.onUndecide(x.id))}>Vrátit</></div>`)}</div>` : null}
  </div>`;
}

function VlastniSazka({ v }) {
  const [title, setTitle] = React.useState(''), [picks, setPicks] = React.useState(['Ano', 'Ne']), [busy, setBusy] = React.useState(false);
  const good = title.trim().length >= 3 && picks.filter(p => p.trim()).length >= 2;
  const send = async (e) => { e.preventDefault(); setBusy(true); if (await v.onCustom({ title, picks })) { setTitle(''); setPicks(['Ano', 'Ne']); } setBusy(false); };
  return html`<form class="karta" onSubmit=${send}>
    <h2>Vypsat vlastní sázku</h2>
    <p>Hosté ji uvidí v mobilu mezi sázkami Pro zasmání, i když se zrovna nehraje.</p>
    <label>Otázka<input value=${title} maxLength="60" placeholder="Kdo sní nejvíc cukroví" onChange=${(e) => setTitle(e.target.value)} /></label>
    <label>Možnosti</label>
    <div class="moznosti">${picks.map((p, i) => html`<input key=${i} value=${p} maxLength="24" aria-label=${'Možnost ' + (i + 1)} placeholder=${'Možnost ' + (i + 1)} onChange=${(e) => setPicks(picks.map((x, j) => j === i ? e.target.value : x))} />`)}</div>
    <div class="moznosti vedlejsi">
      <${B} type="button" disabled=${picks.length > 5} onClick=${() => setPicks([...picks, ''])}>Přidat možnost</>
      <${B} type="button" disabled=${picks.length < 3} onClick=${() => setPicks(picks.slice(0, -1))}>Ubrat možnost</>
    </div>
    <${B} cls="on" type="submit" disabled=${!good || busy}>Vypsat sázku</>
  </form>`;
}

// Sázky hostů z mobilu.
function Sazky({ v }) {
  const g = v.guests;
  return html`<${Fragment}>
    <div class="karta">
      <h2>Připojení mobilů</h2>
      ${g.url ? html`<div class="sazky-karta"><${Qr} url=${g.url} size=${170} /><div>
        <p>Host připojený na tvoji Wi-Fi naskenuje kód, nebo otevře <b>${short(g.url)}</b>. Vidí jen sázky${v.tablet ? '' : ', do režie se nedostane'}.</p>
        ${g.urls.length > 1 ? html`<label>Když se mobil nepřipojí, zkus jinou adresu<select value=${g.url} onChange=${v.onGuestUrl}>${g.urls.map(u => html`<option key=${u} value=${u}>${short(u)}</option>`)}</select></label>` : null}
      </div></div>` : html`<p>${g.err ? 'Sázky z mobilu neběží: ' + g.err + '.' : g.lan ? 'Počítač není připojený k žádné síti.' : 'Mobily se zatím nepřipojí. Ukonči appku, spusť ji přes start.bat a jednou potvrď povolení pro domácí síť.'}</p>`}
      <${B} cls=${v.scene && v.scene.kind === 'bets' ? 'on' : ''} k="B" onClick=${v.onBets}>${v.scene && v.scene.kind === 'bets' ? 'Skrýt sázky z TV' : 'Ukázat sázky na TV'}</>
      <p>QR kód v rohu televize</p>
      <div class="volby" role="group" aria-label="QR kód v rohu televize">${[['on', 'Pořád'], ['auto', 'Mimo hru'], ['off', 'Vypnuto']].map(([id, label]) => html`<${B} key=${id} cls=${v.qrMode === id ? 'on' : ''} aria-pressed=${v.qrMode === id} onClick=${() => v.onQrMode(id)}>${label}</>`)}</div>
      <${B} cls=${v.betsOn ? 'on' : ''} onClick=${v.onBetsOn}>Sázení: ${v.betsOn ? 'zapnuto' : 'vypnuto'}</>
    </div>
    <${Rozhodnout} v=${v} />
    <${VlastniSazka} v=${v} />
    <div class="karta">
      <h2>Sázkaři</h2>
      ${g.table.length ? html`<div class="sazkari">${g.table.map(r => html`<div key=${r.name}><span>${r.name}</span><b>${r.balance.toLocaleString('cs-CZ')}</b><b class=${r.net > 0 ? 'plus' : r.net < 0 ? 'minus' : ''}>${signed(r.net)}</b><${Smazat} x=${r} title="Smaže sázkaře i jeho sázky" label=${'Smazat sázkaře ' + r.name} /></div>`)}</div><p>Vlevo zůstatek, vpravo čistá výhra nebo prohra bez VrbCoinů přidaných navíc.</p>
        <${B} cls="nebezpeci" onClick=${v.onClearGuests}>${v.clearGuestsLabel}</>` : html`<p>Zatím se nikdo nepřihlásil. Každý host dostane 1 000 VrbCoinů.</p>`}
    </div>
  </>`;
}

// Gólová píseň týmu z YouTube.
function PisenTymu({ t }) {
  const [url, setUrl] = React.useState(''), [text, setText] = React.useState(''), [group, setGroup] = React.useState(t.songs[0].id), s = t.songRow;
  const list = t.songs.find(g => g.id === group) || t.songs[0], found = list.songs.map((x, n) => ({ ...x, n })).filter(x => plain(x.name).includes(plain(text)));
  const send = async (e) => { e.preventDefault(); if (url.trim() && await t.onSong(url)) setUrl(''); };
  return html`<${Fragment}>
    ${s ? html`<div class="pisen-tymu"><span>${s.name}</span><button class="b" onClick=${s.onPlay}>${s.playing ? 'Zastavit' : 'Přehrát'}</button><button class="b" onClick=${s.onDel}>Odebrat</button></div>
      ${s.yt ? html`<${Kousek} key=${s.name + (s.cut ? s.cut.from + '/' + s.cut.len : '')} t=${s} />` : null}` : html`<p class="pisen-nic">Zatím bez písně. Vyber ji ze seznamu, nebo vlož odkaz.</p>`}
    <form class="rada" onSubmit=${send}>
      <input value=${url} onChange=${(e) => setUrl(e.target.value)} placeholder="Odkaz na písničku z YouTube, klidně i s časem" aria-label="Odkaz na gólovou píseň" />
      <button class="b" disabled=${t.songBusy || !url.trim()}>${t.songBusy ? 'Hledám…' : s ? 'Vyměnit' : 'Použít'}</button>
    </form>
    ${t.songErr ? html`<div class="chyba" role="alert">${t.songErr}</div>` : null}
    <div class="rada katalog-hlava">
      ${t.songs.map(g => html`<${B} key=${g.id} cls=${g.id === list.id ? 'on' : ''} onClick=${() => setGroup(g.id)}>${g.label}</>`)}
      <input value=${text} onChange=${(e) => setText(e.target.value)} placeholder="Hledat písničku" aria-label="Hledat písničku" />
    </div>
    <div class="katalog pisne">
      ${found.map(x => html`<button key=${list.id + x.n} class=${x.on ? 'on' : ''} aria-pressed=${x.on} onClick=${() => t.onPickSong(list.id, x.n)}><${Ikona} id=nota />${x.name}</button>`)}
      ${found.length ? null : html`<p>Nic takového tu není. Zkus jinou skupinu nebo vlož odkaz z YouTube.</p>`}
    </div>
  </>`;
}

// Kód pro mobil, fotka a co o sobě tým napsal.
function PopisTymu({ t }) {
  return html`<${Fragment}>
    <div class="kod-tymu">
      ${t.codeUrl ? html`<${Qr} url=${t.codeUrl} size=${150} />` : null}
      <div><strong>${t.code}</strong><p>${t.codeUrl ? 'Tým naskenuje QR kód, nebo na stránce sázek napíše tohle číslo.' : 'Tohle číslo tým napíše na mobilu na stránce sázek.'}</p>
        <button class="b" onClick=${t.onNewCode}>${t.codeLabel}</button></div>
    </div>
    ${t.photo ? html`<div class="kod-tymu"><${Foto} id=${t.photo} width=${240} /><button class="b" onClick=${t.onNoPhoto}>Odebrat fotku</button></div>` : html`<p class="pisen-nic">Fotku tým vyfotí na mobilu. Ukáže se před zápasem, u gólu a při vyhlášení.</p>`}
    <label class="popis">Kdo hraje<input value=${t.players || ''} onChange=${t.onPlayers} maxLength=${MAX.players} placeholder="Děda, Petr a Jana" /></label>
    <label class="popis">O týmu<textarea rows="3" value=${t.info || ''} onChange=${t.onInfo} maxLength=${MAX.info} placeholder="Podklad pro komentátora: přezdívky, rivalové, slavné prohry…"></textarea></label>
  </>`;
}

// Úprava týmu. Všechno platí hned, zavření nic neruší.
function EditorTymu({ t }) {
  const [group, setGroup] = React.useState('nhl'), [tab, setTab] = React.useState('logo');
  const [text, setText] = React.useState('');
  const [url, setUrl] = React.useState('');
  const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); t.onClose(); } };
  const found = findTeams(group, text), okno = useFokus();
  return html`<div class="napoveda" onClick=${t.onClose} onKeyDown=${esc}><div class="editor" ref=${okno} tabIndex="-1" role="dialog" aria-label="Úprava týmu" onClick=${(e) => e.stopPropagation()}>
    <div class="editor-hlava">
      <div class="tym-znak velky" style=${{ background: t.color }}><${Logo} id=${t.logo} size=${72} /></div>
      <input value=${t.name} onChange=${t.onName} onFocus=${(e) => e.target.select()} aria-label="Jméno týmu" maxLength="40" />
      <${B} cls="gold" onClick=${t.onClose}>Hotovo</>
    </div>
    <h3>Barva</h3>
    <div class="barvy">
      ${t.palette.map(c => html`<button key=${c} class=${c.toLowerCase() === t.color.toLowerCase() ? 'on' : ''} style=${{ background: c }} onClick=${() => t.onColor(c)} aria-label=${'Barva ' + c}></button>`)}
      <label class="vlastni"><input type="color" value=${t.color} onChange=${(e) => t.onColor(e.target.value)} />Vlastní</label>
    </div>
    <div class="volby" role="group" aria-label="Co nastavit">${[['logo', 'Logo'], ['pisen', 'Gólová píseň'], ['popis', 'Mobil, fotka a popis']].map(([id, label]) => html`<${B} key=${id} cls=${tab === id ? 'on' : ''} aria-pressed=${tab === id} onClick=${() => setTab(id)}>${label}</>`)}</div>
    ${tab === 'pisen' ? html`<${PisenTymu} key=${t.id} t=${t} />` : tab === 'popis' ? html`<${PopisTymu} t=${t} />` : html`<${Fragment}>
    <form class="rada" onSubmit=${(e) => { e.preventDefault(); if (url.trim()) t.onUrl(url); }}>
      <input value=${url} onChange=${(e) => setUrl(e.target.value)} placeholder="Vlož adresu obrázku z internetu (https://…)" aria-label="Adresa obrázku" />
      <button class="b" disabled=${t.busy || !url.trim()}>${t.busy ? 'Stahuji…' : 'Použít'}</button>
      <a class="b" target="_blank" rel="noreferrer" href=${'https://www.google.com/search?' + new URLSearchParams({ tbm: 'isch', q: t.name + ' hockey logo' })}>Najít na Googlu</a>
      ${t.logo ? html`<button type="button" class="b" onClick=${t.onNoLogo}>Bez loga</button>` : null}
    </form>
    ${t.err ? html`<div class="chyba" role="alert">${t.err}</div>` : null}
    <div class="rada katalog-hlava">
      ${CATALOG.map(g => html`<${B} key=${g.id} cls=${g.id === group ? 'on' : ''} onClick=${() => setGroup(g.id)}>${g.label}</>`)}
      <input value=${text} onChange=${(e) => setText(e.target.value)} placeholder="Hledat tým" aria-label="Hledat tým" />
    </div>
    <div class="katalog">
      ${found.map(c => html`<button key=${c.abbr} disabled=${t.busy} onClick=${() => t.onPick(c)}><span class="logo-tymu"><img src=${c.logo} alt="" loading="lazy" referrerPolicy="no-referrer" /></span>${c.name}</button>`)}
      ${found.length ? null : html`<p>Nic takového tu není. Zkus jinou skupinu nebo vlož adresu obrázku.</p>`}
    </div>
    </>`}
    <div class="rada"><${B} cls="nebezpeci" disabled=${!t.canDel} onClick=${t.onDel}>${t.delLabel}</></div>
  </div></div>`;
}

// Perličky pro sázky: ťukne se na tým, čas běží dál.
function Perlicky({ v }) {
  return html`<div class="napoveda" onClick=${v.onFun}><div class="perlicky" ref=${useFokus()} tabIndex="-1" role="dialog" aria-label="Perličky" onClick=${(e) => e.stopPropagation()}>
    <p>Komu se to stalo? Zápis vyhodnotí sázky, čas běží dál. Omyl vrátíš tlačítkem pod časomírou${v.remote ? '' : ' nebo klávesou Z'}.</p>
    ${FUN.map(f => html`<div key=${f.type}><span><${Ikona} id=${f.icon} />${f.name}</span>
      ${strany(v).map(t => html`<${B} key=${t.side} style=${{ borderColor: t.color }} onClick=${() => v.onFunPick(f, t.side)}>${t.name}</>`)}</div>`)}
    <${B} k="Esc" onClick=${v.onFun}>Zavřít</>
  </div></div>`;
}

function Napoveda({ v }) {
  return html`<div class="napoveda" onClick=${v.onHelp}><div ref=${useFokus()} tabIndex="-1" role="dialog" aria-label="Klávesové zkratky">
    <h2>Klávesové zkratky</h2>
    <dl>${KEYS.map(([k, t]) => html`<div key=${k}><dt><kbd>${k}</kbd></dt><dd>${t}</dd></div>`)}</dl>
    <p>Fungují v režii i v TV okně. Klikni kamkoli pro zavření.</p>
  </div></div>`;
}

// Ruční opravy. Co je otevřené, si drží každé zařízení samo.
function Oprava({ v, d, onClose }) {
  if (d.kind === 'table') return html`<${OpravaTabulky} v=${v} onClose=${onClose} />`;
  if (d.kind === 'new') return html`<${OpravaZapasu} v=${v} label="Dopsat výsledek" game=${d.game} onSave=${v.onAddResult} onClose=${onClose} />`;
  if (d.kind === 'live') return v.liveFix && v.liveFix.id === d.id ? html`<${OpravaZapasu} v=${v} live=${true} label="Opravit rozehraný zápas" game=${v.liveFix} onSave=${v.liveFix.onSave} onClose=${onClose} />` : null;
  const h = v.histRows.find(x => x.fix.id === d.id);
  return h ? html`<${OpravaZapasu} v=${v} label="Opravit výsledek" game=${h.fix} names=${{ home: h.homeName, away: h.awayName }} onSave=${h.onFix} onClose=${onClose} />` : null;
}

export function Panel({ v }) {
  const [dialog, setDialog] = React.useState(null);
  return html`<div class=${'rezie' + (v.remote ? ' dalka' : '')}>
    <header>
      <div class="logo">CC</div>
      <nav>${v.tabs.map(t => html`<button key=${t.k} class=${t.on ? 'on' : ''} aria-current=${t.on ? 'page' : null} onClick=${t.act}>${t.label}</button>`)}</nav>
      <div class="stavy">
        ${v.onAir && v.tab !== 'zapas' ? html`<button class="stav zle" onClick=${v.onLive}>${v.onAir} → zpět na kameru</button>` : null}
        <button class=${'stav ' + (v.camInfo ? 'ok' : 'zle')} onClick=${v.camInfo ? null : v.onStartCam} title=${v.camInfo || 'Spustit kameru'}>${v.camInfo ? 'Kamera běží' : 'Spustit kameru'}</button>
        <button class=${'stav ' + (v.tvOn ? 'ok' : 'zle')} onClick=${v.onOpenTv}>${v.tvOn ? 'TV připojená' : 'Otevřít TV okno'}</button>
        <button class="stav" onClick=${v.onHelp} aria-label="Klávesové zkratky">?</button>
      </div>
    </header>
    ${[v.saveErr && 'Ukládání nefunguje: ' + v.saveErr + '. Běží ještě černé okno serveru?', v.camErr].filter(Boolean).map(t => html`<div key=${t} class="hlaska" role="alert">${t}</div>`)}
    ${v.notice ? html`<div class="hlaska" role="alert"><span>${v.notice}</span><button onClick=${v.onCloseNotice}>Zavřít</button></div>` : null}
    ${v.tab === 'zapas' ? (v.hasMatch ? html`<${Hra} v=${v} open=${setDialog} />` : html`<${Priprava} v=${v} />`) : html`<div class="karty"><div>
      ${v.tab === 'turnaj' ? html`<${Turnaj} v=${v} open=${setDialog} />` : v.tab === 'hudba' ? html`<${Media} v=${v} />` : v.tab === 'sazky' ? html`<${Sazky} v=${v} />` : html`<${Dalsi} v=${v} />`}
    </div></div>`}
    ${v.toast ? html`<div class="toast" role="status">${v.toast}</div>` : null}
    ${v.edit ? html`<${EditorTymu} key=${v.edit.id} t=${v.edit} />` : null}
    ${dialog ? html`<${Oprava} v=${v} d=${dialog} onClose=${() => setDialog(null)} />` : null}
    ${v.funOn ? html`<${Perlicky} v=${v} />` : null}
    ${v.help ? html`<${Napoveda} v=${v} />` : null}
  </div>`;
}
