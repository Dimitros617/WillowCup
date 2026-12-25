// Výběr záběrů do souhrnu a texty k nim. Bez závislosti na prohlížeči.

// Které události si zaslouží záběr a jak moc jsou zajímavé.
export const WEIGHT = { goal: 100, soWin: 90, soGoal: 60, post: 50, save: 50, moment: 45, scrum: 30, injury: 25 };
const PRE = 6, POST = 1.5;

// Nejlepší momenty v časovém pořadí. Co se stalo těsně u sebe, ukáže se jednou.
export function planSummary(events, hasClip, max = 6) {
  const picked = [];
  events.filter(e => WEIGHT[e.type] && hasClip(e))
    .sort((a, b) => WEIGHT[b.type] - WEIGHT[a.type] || b.t - a.t)
    .forEach(e => { if (picked.length < max && !picked.some(p => Math.abs(p.t - e.t) < 5000)) picked.push(e); });
  picked.sort((a, b) => a.t - b.t);
  const goals = picked.filter(e => e.type === 'goal');
  // Zpomalené opakování všech gólů jen v krátkém souhrnu, jinak jen u posledního.
  return picked.map(ev => ({ ev, pre: PRE, post: POST, slow: ev.type === 'goal' && (goals.length <= 3 || ev === goals[goals.length - 1]) }));
}

// Nejlepší góly turnaje do vyhlášení: přednost mají pozdější fáze a góly vítěze.
const STAGE = { 'Finále': 4, 'Semifinále 1': 3, 'Semifinále 2': 3, 'O 3. místo': 2 };
export function bestGoals(history, winner, hasClip, max = 5) {
  return history.flatMap(m => (m.events || []).filter(e => (e.type === 'goal' || e.type === 'soWin') && hasClip(e)).map(ev => ({ ev, tag: m.tag, rank: (STAGE[m.tag] || 1) + (ev.teamId === winner ? 2 : 0) })))
    .sort((a, b) => b.rank - a.rank || b.ev.t - a.ev.t).slice(0, max).sort((a, b) => a.ev.t - b.ev.t)
    .map(({ ev, tag }) => ({ ev, tag, pre: PRE, post: POST, slow: false }));
}

export function goalStory(ev) {
  const mine = ev.side === 'h' ? ev.sh : ev.sa, theirs = ev.side === 'h' ? ev.sa : ev.sh;
  if (mine == null || theirs == null) return 'skóruje';
  if (mine === 1 && theirs === 0) return 'otevírá skóre';
  if (mine === theirs) return 'srovnává';
  if (mine - 1 === theirs) return 'jde do vedení';
  if (mine > theirs) return 'zvyšuje náskok';
  return 'snižuje';
}

export function clipText(ev, rnd = Math.random) {
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const sc = ev.sh != null ? ev.sh + ':' + ev.sa : '';
  const who = ev.teamName || 'Střelec';
  switch (ev.type) {
    case 'goal': return pick([
      who + ' ' + goalStory(ev) + '! Na kostce svítí ' + sc + '.',
      'Tady to spadlo! ' + who + ' ' + goalStory(ev) + ', je to ' + sc + '.',
      'Podívejte se na tu trefu! ' + who + ' ' + goalStory(ev) + ', stav ' + sc + '.',
    ]);
    case 'save': return pick(['A tohle je zákrok večera! Brankář vytáhl nemožné.', 'Brankář říká ne! Tohle měl být gól.']);
    case 'post': return pick(['Tyčka! O milimetry, za stavu ' + sc + '.', 'Slyšeli jste to cinknutí? Puk jen orazítkoval tyč.']);
    case 'scrum': return pick(['Před brankou to vřelo, nikdo nechtěl ustoupit.', 'Tady šly emoce přes mantinel.']);
    case 'injury': return pick(['Bolestivý moment, figurka zůstala ležet. Publikum ztichlo.', 'Tohle bolelo i u obrazovek.']);
    case 'soGoal': return pick([who + ' proměňuje nájezd s ledovým klidem!', 'Nájezd jako z učebnice, ' + who + ' se nemýlí.']);
    case 'soWin': return 'A je rozhodnuto! ' + who + ' bere vítězství v nájezdech.';
    default: return pick(['Tohle stálo za zopakování.', 'Moment, který si musíme pustit ještě jednou.']);
  }
}

// ctx: { scope: 'match' | 'period', period, home, away, sh, sa }
export function frameTexts(ctx) {
  const sc = ctx.sh + ':' + ctx.sa;
  const lead = ctx.sh === ctx.sa ? null : (ctx.sh > ctx.sa ? ctx.home : ctx.away);
  const best = Math.max(ctx.sh, ctx.sa) + ':' + Math.min(ctx.sh, ctx.sa);
  if (ctx.scope === 'period') return {
    intro: 'Podívejme se, co přinesla ' + ctx.period + '. třetina zápasu ' + ctx.home + ' proti ' + ctx.away + '.',
    outro: lead ? 'Po ' + ctx.period + '. třetině vede ' + lead + ' ' + best + '. Za chvíli pokračujeme!' : 'Zatím nerozhodně ' + sc + '. Za chvíli pokračujeme!',
  };
  return {
    intro: 'Tohle byl zápas ' + ctx.home + ' proti ' + ctx.away + '. Tady jsou nejlepší momenty!',
    outro: lead ? 'Vítězem je ' + lead + ', konečný stav ' + best + '. ChristmasCup pokračuje!' : 'Bez vítěze, ' + sc + '. ChristmasCup pokračuje!',
  };
}
