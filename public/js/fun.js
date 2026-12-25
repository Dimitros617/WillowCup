// Perličky: co se děje kolem stolu. Režie je zapisuje jedním ťuknutím, hosté na ně sázejí.
export const FUN = [
  { type: 'excuse', icon: '🙄', name: 'Výmluva', title: 'Kdo se dřív vymluví na hřiště', says: ['{t} hlásí technickou závadu. Za všechno může hřiště.', 'Slyšíme výmluvu! {t} prý hraje proti větru.'] },
  { type: 'argue', icon: '🗣️', name: 'Hádka s rozhodčím', title: 'Kdo se dřív pohádá s rozhodčím', says: ['{t} vysvětluje rozhodčímu pravidla. Bez úspěchu.', 'Diskuse s rozhodčím! {t} žádá video.'] },
  { type: 'crawl', icon: '🔦', name: 'Lezení pod stůl', title: 'Kdo dřív poleze pro puk pod stůl', says: ['{t} mizí pod stolem. Pátrací akce začíná.', 'Puk je pod gaučem a {t} jde do akce!'] },
  { type: 'spill', icon: '🥤', name: 'Rozlité pití', title: 'Komu se dřív rozlije pití', says: ['Potopa! {t} upravuje kvalitu ledu.', 'Rolba na led! {t} má rozlito.'] },
  { type: 'swear', icon: '🤬', name: 'Sprosté slovo', title: 'Komu dřív ujede sprosté slovo', says: ['{t} použil výraz, který se do vysílání nehodí.', 'Pípnutí! {t} platí do prasátka.'] },
  { type: 'dance', icon: '🕺', name: 'Taneček', title: 'Kdo dřív předvede vítězný taneček', says: ['{t} tančí! Porota dává devět bodů z deseti.', 'Tohle nacvičovali celý advent. {t} a jejich taneček!'] },
];
