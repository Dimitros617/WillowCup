import { html, css, Fragment } from './lib.js';
import { Stage } from './stage.js';

function Zapas({ v }) {
  return html`<${Fragment}>
    ${v.noMatch ? html`
      <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>NOVÝ ZÁPAS</div>
        <div style=${css(`display:grid;grid-template-columns:1fr 1fr;gap:8px;`)}>
          <select value=${v.setupHome} onChange=${v.onSetupHome} title="Domácí tým" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
            ${v.teamOpts.map((o, i) => html`<${Fragment} key=${i}><option value=${o.id}>${o.name}</option></>`)}
          </select>
          <select value=${v.setupAway} onChange=${v.onSetupAway} title="Hostující tým" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
            ${v.teamOpts.map((o, i) => html`<${Fragment} key=${i}><option value=${o.id}>${o.name}</option></>`)}
          </select>
        </div>
        <div style=${css(`display:grid;grid-template-columns:1fr 76px 76px;gap:8px;`)}>
          <select value=${v.setupTag} onChange=${v.onSetupTag} title="Fáze turnaje – Skupina se počítá do tabulky, ostatní plní play-off pavouka" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
            ${v.tagOpts.map((o, i) => html`<${Fragment} key=${i}><option value=${o}>${o}</option></>`)}
          </select>
          <select value=${v.setupPeriods} onChange=${v.onSetupPeriods} title="Počet třetin" style=${css(`width:100%;padding:9px 8px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
            <option value="1">1×</option><option value="2">2×</option><option value="3">3×</option>
          </select>
          <input type="number" min="1" max="30" value=${v.setupMin} onChange=${v.onSetupMin} title="Minut na třetinu" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)} />
        </div>
        <button onClick=${v.onStartMatch} disabled=${v.startDisabled} title="Připraví zápas, skóre a časomíru. Hru pak spustíš tlačítkem Spustit hru nebo mezerníkem" style=${css(`padding:12px;border-radius:8px;border:none;background:#D9A441;color:#0A1524;font-weight:700;font-size:15px;cursor:pointer;`)}>Zahájit zápas</button>
        ${v.startHint ? html`<div style=${css(`font-size:12.5px;color:#F08085;`)}>${v.startHint}</div>` : null}
      </div>
      ${v.postOn ? html`
        <div style=${css(`background:#101C2B;border:1px solid #2C3E1C;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
          <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>ODEHRÁNO</div>
          <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-weight:600;font-size:22px;color:#EDF3FA;`)}>${v.postLine}</div>
          <button onClick=${v.onMakeReel} disabled=${v.reelDisabled} style=${css(`padding:11px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:14px;cursor:pointer;`)}>${v.reelBtnLabel}</button>
          <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.4;`)}>Sestřih vytvoř před startem dalšího zápasu – pak se záznam kamery maže.</div>
        </div>
      ` : null}
    ` : null}
    ${v.hasMatch ? html`
                  <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
        <div style=${css(`display:flex;align-items:center;justify-content:space-between;`)}>
          <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>ČASOMÍRA · ${v.periodDisplay}</div>
          <div style=${css(`display:flex;gap:6px;`)}>
            <button onClick=${v.onMinus10} title="Oprava času: ubere 10 sekund" style=${css(`padding:5px 10px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:700;font-size:12px;cursor:pointer;`)}>−10 s</button>
            <button onClick=${v.onPlus10} title="Oprava času: přidá 10 sekund" style=${css(`padding:5px 10px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:700;font-size:12px;cursor:pointer;`)}>+10 s</button>
          </div>
        </div>
        <div style=${css(`display:flex;align-items:center;gap:12px;`)}>
          <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:52px;color:#F2F6FB;line-height:1;font-variant-numeric:tabular-nums;min-width:128px;`)}>${v.clockDisplay}</div>
          <button onClick=${v.onToggleClock} title="Spustí / přeruší časomíru (klávesa mezerník). Při přerušení může hrát hudba, při spuštění sama ztichne" style=${css(`flex:1 1 0;padding:14px;border-radius:8px;border:none;background:${v.clockBtnBg};color:#0A1524;font-weight:700;font-size:16px;cursor:pointer;`)}>${v.clockBtnLabel}</button>
        </div>
        <div style=${css(`display:flex;align-items:center;gap:6px;`)}>
          <div style=${css(`font-size:12px;color:#7E93AC;min-width:56px;`)}>Třetina</div>
          ${v.periodChips.map((p, i) => html`<${Fragment} key=${i}>
            <button onClick=${p.onClick} title="Ručně přepne na tuto třetinu. Čas na hodinách zůstane; při 00:00 se nastaví plný čas" style=${p.style}>${p.label}</button>
          </>`)}
        </div>
        ${v.periodBtnOn ? html`
          <button onClick=${v.onNextPeriod} title="Spustí další třetinu s plným časem na hodinách" style=${css(`padding:11px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:14px;cursor:pointer;`)}>Zahájit další třetinu</button>
        ` : null}
        ${v.soAvailable ? html`
          <button onClick=${v.onStartSO} title="Otevře režim samostatných nájezdů – týmy se střídají, výsledek se ukazuje na TV" style=${css(`padding:11px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:14px;cursor:pointer;`)}>Remíza → samostatné nájezdy</button>
        ` : null}
      </div>
                  <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>GÓLY</div>
        <div style=${css(`display:grid;grid-template-columns:1fr 1fr;gap:8px;`)}>
          <button onClick=${v.onGoalH} title="Připíše gól domácím: zastaví čas, spustí sirénu, animaci na TV a gólový komentář" style=${css(`padding:16px 8px;border-radius:8px;border:none;background:${v.homeColor};color:#FFFFFF;font-weight:700;font-size:15px;cursor:pointer;text-shadow:0 1px 4px rgba(0,0,0,.45);`)}>GÓL · ${v.homeName}</button>
          <button onClick=${v.onGoalA} title="Připíše gól hostům: zastaví čas, spustí sirénu, animaci na TV a gólový komentář" style=${css(`padding:16px 8px;border-radius:8px;border:none;background:${v.awayColor};color:#FFFFFF;font-weight:700;font-size:15px;cursor:pointer;text-shadow:0 1px 4px rgba(0,0,0,.45);`)}>GÓL · ${v.awayName}</button>
        </div>
        <button onClick=${v.onUndo} title="Smaže poslední zápis z logu událostí; gól se odečte i ze skóre. Záchrana při překliknutí" style=${css(`padding:8px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:12.5px;cursor:pointer;`)}>Vrátit poslední událost</button>
        <div style=${css(`display:grid;grid-template-columns:1fr 1fr;gap:8px;`)}>
          <button onClick=${v.onMusicQuick} title="Pustí / zastaví náhodnou skladbu z playlistu (nahraješ v záložce Média)" style=${css(`padding:8px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:12.5px;cursor:pointer;`)}>${v.musicQuickLabel}</button>
          <button onClick=${v.onPlayAd} title="Přehraje náhodné reklamní video přes celý přenos (MP4 nahraješ v záložce Média)" style=${css(`padding:8px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:12.5px;cursor:pointer;`)}>Pustit reklamu</button>
        </div>
      </div>
                  <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>RYCHLÉ SITUACE · zastaví čas</div>
        <div style=${css(`display:grid;grid-template-columns:1fr 1fr;gap:8px;`)}>
          ${v.quickEvents.map((q, i) => html`<${Fragment} key=${i}>
            <button onClick=${q.onClick} title=${q.title} style=${css(`padding:11px 8px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13.5px;cursor:pointer;`)}>${q.label}</button>
          </>`)}
        </div>
      </div>
                  <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>OPAKOVANÝ ZÁBĚR</div>
        <div style=${css(`display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;`)}>
          <button onClick=${v.onReplay5} disabled=${v.replayDisabled} title="Přehraje posledních 5 sekund záznamu kamery přes celý přenos" style=${css(`padding:11px 8px;border-radius:8px;border:1px solid #3A2E4E;background:#1B1530;color:#E3D7FA;font-weight:700;font-size:14px;cursor:pointer;`)}>5 s</button>
          <button onClick=${v.onReplay10} disabled=${v.replayDisabled} title="Přehraje posledních 10 sekund záznamu kamery přes celý přenos" style=${css(`padding:11px 8px;border-radius:8px;border:1px solid #3A2E4E;background:#1B1530;color:#E3D7FA;font-weight:700;font-size:14px;cursor:pointer;`)}>10 s</button>
          <button onClick=${v.onReplay15} disabled=${v.replayDisabled} title="Přehraje posledních 15 sekund záznamu kamery přes celý přenos" style=${css(`padding:11px 8px;border-radius:8px;border:1px solid #3A2E4E;background:#1B1530;color:#E3D7FA;font-weight:700;font-size:14px;cursor:pointer;`)}>15 s</button>
        </div>
        ${v.replayHint ? html`<div style=${css(`font-size:11.5px;color:#61758C;`)}>${v.replayHint}</div>` : null}
      </div>
                  ${v.soOn ? html`
        <div style=${css(`background:#101C2B;border:1px solid #4A3A1C;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
          <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#F4D998;`)}>NÁJEZDY · ${v.soTurnLabel}</div>
          <div style=${css(`display:grid;grid-template-columns:1fr 1fr;gap:8px;`)}>
            <button onClick=${v.onSOGoal} title="Tým na řadě nájezd proměnil – zapíše se plný puk a zazní komentář" style=${css(`padding:12px 8px;border-radius:8px;border:none;background:#2EBD85;color:#06231A;font-weight:700;font-size:14px;cursor:pointer;`)}>Proměnil</button>
            <button onClick=${v.onSOMiss} title="Tým na řadě neproměnil – zapíše se prázdný puk" style=${css(`padding:12px 8px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:700;font-size:14px;cursor:pointer;`)}>Neproměnil</button>
          </div>
          ${v.soWinnerLine ? html`
            <button onClick=${v.onSOFinish} title="Připíše vítězný gól z nájezdů do skóre a nájezdy uzavře" style=${css(`padding:11px;border-radius:8px;border:none;background:#D9A441;color:#0A1524;font-weight:700;font-size:14px;cursor:pointer;`)}>${v.soWinnerLine}</button>
          ` : null}
        </div>
      ` : null}
                  <div style=${css(`display:grid;grid-template-columns:1fr 1fr;gap:8px;`)}>
        <button onClick=${v.onEnd} title="Uloží výsledek do tabulky a historie a ukáže přestávkovou tabulku na TV. Potvrzuje se druhým kliknutím" style=${css(`padding:11px;border-radius:8px;border:none;background:#2EBD85;color:#06231A;font-weight:700;font-size:14px;cursor:pointer;`)}>${v.endLabel}</button>
        <button onClick=${v.onCancelMatch} title="Zahodí rozehraný zápas bez uložení výsledku. Potvrzuje se druhým kliknutím" style=${css(`padding:11px;border-radius:8px;border:1px solid #4A2630;background:transparent;color:#F08085;font-weight:600;font-size:13px;cursor:pointer;`)}>${v.cancelLabel}</button>
      </div>
    ` : null}
              ${v.evLogOn ? html`
      <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>ZÁZNAM UDÁLOSTÍ</div>
        ${v.evRows.map((e, i) => html`<${Fragment} key=${i}>
          <div style=${css(`display:flex;align-items:baseline;gap:10px;padding:5px 0;border-bottom:1px solid #14243A;`)}>
            <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-weight:600;font-size:15px;color:#D9A441;min-width:74px;font-variant-numeric:tabular-nums;`)}>${e.when}</div>
            <div style=${css(`font-size:13.5px;color:#C7D4E4;flex:1 1 0;`)}>${e.label}</div>
          </div>
        </>`)}
      </div>
    ` : null}
  </>`;
}

function Turnaj({ v }) {
  return html`<${Fragment}>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
      <div style=${css(`display:flex;align-items:center;justify-content:space-between;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>TÝMY · klik na barvu ji změní</div>
        <button onClick=${v.onAddTeam} title="Přidá nový tým do turnaje" style=${css(`padding:5px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:700;font-size:12px;cursor:pointer;`)}>+ Přidat</button>
      </div>
      ${v.teamRows.map((tr, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:flex;align-items:center;gap:8px;`)}>
          <button onClick=${tr.onColor} title="Změnit barvu" style=${css(`width:28px;height:28px;flex:0 0 28px;border-radius:7px;border:1px solid rgba(255,255,255,.22);cursor:pointer;background:${tr.color};`)}></button>
          <input value=${tr.name} onChange=${tr.onName} title="Jméno týmu / hráče – propíše se do skóre, tabulek i komentářů" style=${css(`flex:1 1 0;min-width:0;padding:8px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)} />
          <button onClick=${tr.onDel} title="Smazat tým" style=${css(`width:28px;height:28px;flex:0 0 28px;border-radius:7px;border:1px solid #4A2630;background:transparent;color:#F08085;font-size:15px;cursor:pointer;line-height:1;`)}>×</button>
        </div>
      </>`)}
    </div>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>TABULKA SKUPINY</div>
      <div style=${css(`display:grid;grid-template-columns:24px 1fr 30px 30px 30px 30px 62px 36px;padding:4px 2px;font-size:10.5px;font-weight:700;letter-spacing:1px;color:#61758C;`)}>
        <div>#</div><div>TÝM</div><div style=${css(`text-align:center;`)}>Z</div><div style=${css(`text-align:center;`)}>V</div><div style=${css(`text-align:center;`)}>R</div><div style=${css(`text-align:center;`)}>P</div><div style=${css(`text-align:center;`)}>SKÓRE</div><div style=${css(`text-align:center;`)}>B</div>
      </div>
      ${v.standRows.map((s, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:grid;grid-template-columns:24px 1fr 30px 30px 30px 30px 62px 36px;align-items:center;padding:5px 2px;border-top:1px solid #14243A;font-size:13.5px;`)}>
          <div style=${css(`color:#61758C;`)}>${s.pos}</div>
          <div style=${css(`display:flex;align-items:center;gap:7px;min-width:0;`)}><div style=${css(`width:5px;height:14px;border-radius:2px;flex:0 0 5px;background:${s.color};`)}></div><div style=${css(`color:#EDF3FA;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`)}>${s.name}</div></div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.z}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.v}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.r}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.p}</div>
          <div style=${css(`text-align:center;color:#9FB1C6;`)}>${s.sk}</div>
          <div style=${css(`text-align:center;color:#F4D998;font-weight:700;`)}>${s.b}</div>
        </div>
      </>`)}
      <button onClick=${v.onToggleIntermission} title="Zobrazí / skryje velkou tabulku přes celý přenos – ideální na TV mezi zápasy" style=${css(`margin-top:4px;padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:13px;cursor:pointer;`)}>${v.intermissionBtnLabel}</button>
    </div>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>PLAY-OFF</div>
      ${v.bracketRows.map((b, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:flex;align-items:center;gap:10px;padding:7px 10px;border:1px solid #1C2C40;border-radius:8px;background:#0E1928;`)}>
          <div style=${css(`font-size:11px;font-weight:700;letter-spacing:1px;color:#D9A441;min-width:92px;`)}>${b.title}</div>
          <div style=${css(`font-size:13.5px;color:#C7D4E4;`)}>${b.line}</div>
        </div>
      </>`)}
    </div>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>STATISTIKY HRÁČŮ</div>
      <div style=${css(`display:grid;grid-template-columns:1fr 52px 52px 52px;padding:4px 2px;font-size:10.5px;font-weight:700;letter-spacing:1px;color:#61758C;`)}>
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
      ${v.histEmpty ? html`<div style=${css(`font-size:13px;color:#61758C;`)}>Zatím žádný odehraný zápas.</div>` : null}
      ${v.histRows.map((h, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid #14243A;`)}>
          <div style=${css(`flex:1 1 0;min-width:0;`)}>
            <div style=${css(`font-size:13.5px;color:#EDF3FA;`)}>${h.line}</div>
            <div style=${css(`font-size:11px;color:#61758C;margin-top:1px;`)}>${h.sub}</div>
          </div>
          <button onClick=${h.onDel} title="Smazat záznam" style=${css(`width:26px;height:26px;flex:0 0 26px;border-radius:6px;border:1px solid #4A2630;background:transparent;color:#F08085;font-size:14px;cursor:pointer;line-height:1;`)}>×</button>
        </div>
      </>`)}
    </div>
  </>`;
}

function Media({ v }) {
  return html`<${Fragment}>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>HUDBA DO PŘESTÁVEK</div>
      <label title="Přidá skladby do playlistu – hrají při přerušení hry, při spuštění hry samy ztichnou" style=${css(`display:block;padding:12px;border:1px dashed #2A3E58;border-radius:8px;text-align:center;color:#8FA3BC;font-size:13px;cursor:pointer;`)}>
        Klikni a vyber MP3 soubory
        <input type="file" accept="audio/*" multiple=${true} onChange=${v.onMusicFiles} style=${css(`display:none;`)} />
      </label>
      <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.4;`)}>Skladby zůstávají jen do obnovení stránky – po startu je nahraj znovu.</div>
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
        <button onClick=${v.onAutoDJ} title="Auto DJ: po každém přerušení hry sám pustí náhodnou skladbu" style=${css(`flex:1 1 0;padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>${v.autoDJLabel}</button>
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
      ${v.trackRows.map((t, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #14243A;`)}>
          <button onClick=${t.onPlay} title="Pustí tuto skladbu" style=${css(`padding:5px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-size:12px;font-weight:700;cursor:pointer;`)}>Přehrát</button>
          <div style=${css(`flex:1 1 0;min-width:0;font-size:13px;color:#C7D4E4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`)}>${t.name}</div>
          <button onClick=${t.onDel} title="Odebere skladbu z playlistu" style=${css(`width:24px;height:24px;flex:0 0 24px;border-radius:6px;border:1px solid #4A2630;background:transparent;color:#F08085;font-size:13px;cursor:pointer;line-height:1;`)}>×</button>
        </div>
      </>`)}
    </div>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>REKLAMY · VIDEA</div>
      <label title="Přidá MP4 videa, která můžeš pouštět jako reklamní přestávku přes celý přenos" style=${css(`display:block;padding:12px;border:1px dashed #2A3E58;border-radius:8px;text-align:center;color:#8FA3BC;font-size:13px;cursor:pointer;`)}>
        Klikni a vyber MP4 videa
        <input type="file" accept="video/*" multiple=${true} onChange=${v.onVidFiles} style=${css(`display:none;`)} />
      </label>
      <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.4;`)}>Video překryje přenos jako reklamní přestávka a po skončení se samo vrátí kamera. Tlačítko „Pustit reklamu" v zápase vybírá náhodně. Soubory vydrží jen do obnovení stránky.</div>
      ${v.vidRows.map((v, i) => html`<${Fragment} key=${i}>
        <div style=${css(`display:flex;align-items:center;gap:8px;padding:5px 0;border-bottom:1px solid #14243A;`)}>
          <button onClick=${v.onPlay} title="Přehraje toto video přes přenos" style=${css(`padding:5px 12px;border-radius:6px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-size:12px;font-weight:700;cursor:pointer;`)}>Přehrát</button>
          <div style=${css(`flex:1 1 0;min-width:0;font-size:13px;color:#C7D4E4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;`)}>${v.name}</div>
          <button onClick=${v.onDel} title="Odebere video ze seznamu" style=${css(`width:24px;height:24px;flex:0 0 24px;border-radius:6px;border:1px solid #4A2630;background:transparent;color:#F08085;font-size:13px;cursor:pointer;line-height:1;`)}>×</button>
        </div>
      </>`)}
    </div>
  </>`;
}

function Dalsi({ v }) {
  return html`<${Fragment}>
    <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>PŘENOS</div>
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
        <div style=${css(`font-size:13px;color:#9FB1C6;min-width:118px;`)}>Styl komentátora</div>
        <select value=${v.personaSel} onChange=${v.onPersona} title="Projeví se až po napojení AI, připravené hlášky jsou pro všechny styly stejné" style=${css(`flex:1 1 0;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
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
            <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.4;`)}>Nejlépe zní „Google čeština" (Chrome) nebo „Microsoft … Online Natural" (Edge).</div>
          ` : null}
          ${v.engOpenAI ? html`
            <input type="password" value=${v.oaiKey} onChange=${v.onOaiKey} placeholder="OpenAI API klíč (sk-…)" title="Klíč se ukládá jen v tomto prohlížeči a posílá přímo do OpenAI" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)} />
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
            <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.4;`)}>Klíč vytvoříš na platform.openai.com → API keys. Hlas dostane instrukci mluvit jako nadšený hokejový komentátor.</div>
          ` : null}
          ${v.engEleven ? html`
            <input type="password" value=${v.elKey} onChange=${v.onElKey} placeholder="ElevenLabs API klíč" title="Klíč se ukládá jen v tomto prohlížeči a posílá přímo do ElevenLabs" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)} />
            <input value=${v.elVoiceId} onChange=${v.onElVoiceId} placeholder="Voice ID (nepovinné – jinak hlas George)" title="ID hlasu z Voice Library / My Voices → ⋯ → Copy voice ID" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:13.5px;outline:none;`)} />
            <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.4;`)}>Model eleven_multilingual_v2 s velmi přirozenou češtinou. Klíč najdeš na elevenlabs.io → Profile → API keys.</div>
          ` : null}
          <button onClick=${v.onTtsTest} title="Přehraje ukázkovou hlášku zvoleným hlasem" style=${css(`padding:9px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#F4D998;font-weight:700;font-size:13px;cursor:pointer;`)}>Test hlasu</button>
          ${v.ttsErr ? html`<div style=${css(`font-size:12px;color:#F08085;line-height:1.4;`)}>${v.ttsErr}</div>` : null}
        </div>
      ` : null}
      <button onClick=${v.onSiren} title="Zvuky: siréna při gólu a buzzer na konci třetiny" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;text-align:left;`)}>${v.sirenLabel}</button>
      <button onClick=${v.onToggleIntermission} title="Zobrazí / skryje velkou tabulku přes celý přenos – ideální na TV mezi zápasy" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;text-align:left;`)}>${v.intermissionBtnLabel}</button>
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
            <div style=${css(`font-size:13px;color:#9FB1C6;min-width:118px;`)}>Hláška každých ${v.commentSec} s</div>
            <input type="range" min="15" max="120" step="5" value=${v.commentSec} onChange=${v.onCommentSec} title="Jak často komentátor promluví sám od sebe během hry" style=${css(`flex:1 1 0;accent-color:#D9A441;`)} />
          </div>
          <select value=${v.outId} onChange=${v.onOutPick} title="Kam jde hudba, siréna, reklamy a hlas z ElevenLabs / OpenAI" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
            ${v.outOpts.map(o => html`<option key=${o.id} value=${o.id}>${o.label}</option>`)}
          </select>
          <button onClick=${v.onRefreshOuts} title="Prohlížeč názvy výstupů ukáže až po povolení mikrofonu. Nic se nenahrává" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>Načíst zvukové výstupy (TV / notebook)</button>
          ${v.outErr ? html`<div style=${css(`font-size:12.5px;color:#F08085;`)}>${v.outErr}</div>` : null}
          <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.5;`)}>Hlas prohlížeče hraje vždy do výchozího výstupu Windows. Ostatní zvuky jdou do výstupu vybraného tady.</div>
    </div>
    <div style=${css(`background:#101C2B;border:1px solid #2C1C20;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:8px;`)}>
      <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>DATA</div>
      <button onClick=${v.onResetData} title="Smaže týmy, výsledky i nastavení uložené v prohlížeči. Potvrzuje se druhým kliknutím" style=${css(`padding:10px;border-radius:8px;border:1px solid #4A2630;background:transparent;color:#F08085;font-weight:600;font-size:13px;cursor:pointer;`)}>${v.resetLabel}</button>
      <div style=${css(`font-size:11.5px;color:#61758C;`)}>Týmy, výsledky a nastavení se ukládají do prohlížeče.</div>
    </div>
  </>`;
}

export function Panel({ v }) {
  return html`<div class="rezie">
    <div class="levy">
      <div style=${css(`display:flex;align-items:center;gap:10px;`)}>
        <div style=${css(`width:34px;height:34px;border-radius:8px;background:#D9A441;color:#0A1524;display:flex;align-items:center;justify-content:center;font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:17px;`)}>CC</div>
        <div style=${css(`flex:1 1 0;`)}>
          <div style=${css(`font-family:'Barlow Condensed',sans-serif;font-style:italic;font-weight:700;font-size:19px;letter-spacing:1.5px;color:#F2F6FB;line-height:1;`)}>CHRISTMASCUP · REŽIE</div>
          <div style=${css(`font-size:11px;color:#7E93AC;margin-top:2px;`)}>Mezerník = spustit / přerušit čas</div>
        </div>
      </div>
      <div class="nahled"><${Stage} v=${v} main=${!v.tvOn} /></div>

      ${v.replayOn || v.adOn ? html`<div style=${css(`background:#101C2B;border:1px solid #C81E2B;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
        <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>PRÁVĚ BĚŽÍ · ${v.replayOn ? v.replayBadge : 'REKLAMA'}</div>
        <div style=${css(`display:flex;gap:8px;`)}>
          ${v.replayOn && !v.reelOn ? html`<button onClick=${v.onToggleSlow} style=${css(`flex:1 1 0;padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>${v.slowLabel}</button>` : null}
          <button onClick=${v.replayOn ? v.onCloseReplay : v.onCloseAd} style=${css(`flex:1 1 0;padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>Zavřít a vrátit kameru</button>
        </div>
      </div>` : null}
      ${v.notice ? html`<div role="alert" style=${css(`padding:10px 12px;border-radius:8px;border:1px solid #4A2630;color:#F08085;font-size:13px;`)}>${v.notice}</div>` : null}

      <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
        <div style=${css(`display:flex;justify-content:space-between;`)}>
          <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>TELEVIZE</div>
          <div style=${css(`font-size:12px;font-weight:700;color:${v.tvOn ? '#2EBD85' : '#F08085'};`)}>${v.tvOn ? 'Okno otevřené' : 'Okno zavřené'}</div>
        </div>
        <button onClick=${v.onOpenTv} title="Otevře čistý přenos na druhé obrazovce" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer; background:${v.tvOn ? '#152435' : '#D9A441'};color:${v.tvOn ? '#DCE6F2' : '#0A1524'};font-weight:700;`)}>${v.tvOn ? 'Přenést TV okno dopředu' : 'Otevřít TV okno'}</button>
        <div style=${css(`font-size:11.5px;color:#61758C;line-height:1.4;`)}>Windows musí mít obrazovku rozšířenou (Win + P → Rozšířit). V TV okně pak jednou klikni, přepne se na celou obrazovku.</div>
      </div>

      <div style=${css(`background:#101C2B;border:1px solid #1C2C40;border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:10px;`)}>
        <div style=${css(`display:flex;justify-content:space-between;`)}>
          <div style=${css(`font-size:11px;font-weight:700;letter-spacing:2px;color:#7E93AC;`)}>KAMERA</div>
          <div style=${css(`font-size:12px;font-weight:700;color:${v.camInfo ? '#2EBD85' : '#F08085'};`)}>${v.camInfo || 'Vypnutá'}</div>
        </div>
        <select value=${v.camId} onChange=${v.onCamPick} title="Výběr kamery, GoPro se hlásí jako GoPro Webcam" style=${css(`width:100%;padding:9px 10px;border-radius:8px;border:1px solid #24364D;background:#0F1B2A;color:#E8EEF6;font-size:14px;outline:none;`)}>
          ${v.camOpts.map(c => html`<option key=${c.id} value=${c.id}>${c.label}</option>`)}
        </select>
        <div style=${css(`display:grid;grid-template-columns:1fr 1fr;gap:8px;`)}>
          <button onClick=${v.onStartCam} title="Spustí vybranou kameru" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;background:${v.camInfo ? '#152435' : '#D9A441'};color:${v.camInfo ? '#DCE6F2' : '#0A1524'};font-weight:700;`)}>${v.camInfo ? 'Restartovat kameru' : 'Spustit kameru'}</button>
          <button onClick=${v.onRefreshCams} title="Znovu načte seznam připojených kamer" style=${css(`padding:10px;border-radius:8px;border:1px solid #26384F;background:#152435;color:#DCE6F2;font-weight:600;font-size:13px;cursor:pointer;`)}>Obnovit seznam</button>
        </div>
        ${v.camErr ? html`<div role="alert" style=${css(`font-size:12.5px;color:#F08085;`)}>${v.camErr}</div>` : null}
      </div>
    </div>

    <div class="pravy">
      <div style=${css(`display:flex;border-bottom:1px solid #1B2A3D;`)}>
        ${v.tabRows.map(t => html`<button key=${t.label} onClick=${t.onClick} title=${t.title} style=${t.style}>${t.label}</button>`)}
      </div>
      <div class="karty">
        ${v.isTabZapas ? html`<${Zapas} v=${v} />` : null}
        ${v.isTabTurnaj ? html`<${Turnaj} v=${v} />` : null}
        ${v.isTabHudba ? html`<${Media} v=${v} />` : null}
        ${v.isTabDalsi ? html`<${Dalsi} v=${v} />` : null}
      </div>
    </div>
  </div>`;
}
