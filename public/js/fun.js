// Perličky: co se děje kolem stolu. Režie je zapisuje jedním ťuknutím, hosté na ně sázejí.
export const FUN = [
  { type: 'excuse', icon: 'vymluva', name: 'Výmluva', title: 'Kdo se dřív vymluví na hřiště', says: ['{t} hlásí technickou závadu. Za všechno může hřiště.', 'Slyšíme výmluvu! {t} prý hraje proti větru.'] },
  { type: 'argue', icon: 'hadka', name: 'Hádka s rozhodčím', title: 'Kdo se dřív pohádá s rozhodčím', says: ['{t} vysvětluje rozhodčímu pravidla. Bez úspěchu.', 'Diskuse s rozhodčím! {t} žádá video.'] },
  { type: 'crawl', icon: 'lupa', name: 'Lezení pod stůl', title: 'Kdo dřív poleze pro puk pod stůl', says: ['{t} mizí pod stolem. Pátrací akce začíná.', 'Puk je pod gaučem a {t} jde do akce!'] },
  { type: 'spill', icon: 'kapka', name: 'Rozlité pití', title: 'Komu se dřív rozlije pití', says: ['Potopa! {t} upravuje kvalitu ledu.', 'Rolba na led! {t} má rozlito.'] },
  { type: 'swear', icon: 'vykricnik', name: 'Sprosté slovo', title: 'Komu dřív ujede sprosté slovo', says: ['{t}: zazněl výraz, který se do vysílání nehodí.', 'Pípnutí! {t} platí do prasátka.'] },
  { type: 'dance', icon: 'nota', name: 'Taneček', title: 'Kdo dřív předvede vítězný taneček', says: ['{t} tančí! Porota dává devět bodů z deseti.', '{t} a vítězný taneček! Tohle se nacvičovalo celý advent.'] },
];

// 1 VrbCoin, 2 VrbCoiny, 5 VrbCoinů.
export const mince = (n) => (n = Math.abs(Math.round(n))) === 1 ? 'VrbCoin' : n > 1 && n < 5 ? 'VrbCoiny' : 'VrbCoinů';

// Možnost sázky podle id. Přesný výsledek má místo seznamu mřížku kurzů od stavu
// zápasu nahoru: odds[o kolik víc dají domácí][o kolik víc dají hosté].
export function pickOf(market, id) {
  if (!market.odds) return market.picks.find(p => p.id === id);
  const s = /^(\d{1,3})-(\d{1,3})$/.exec(id); if (!s) return undefined;
  const odds = market.odds[s[1] - market.from[0]]?.[s[2] - market.from[1]];
  return odds ? { id: Number(s[1]) + '-' + Number(s[2]), label: Number(s[1]) + ' : ' + Number(s[2]), odds } : undefined;
}
