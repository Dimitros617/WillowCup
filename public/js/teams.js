// Katalog týmů: [zkratka, jméno, barva, logo]. Obrázky v repozitáři nejsou, patří
// klubům. Stáhnou se do databáze, až když si tým někdo vybere.
const NHL = `ANA Anaheim Ducks #F47A38|BOS Boston Bruins #FFB81C|BUF Buffalo Sabres #1F5FBF|CGY Calgary Flames #D2001C|CAR Carolina Hurricanes #CE1126|CHI Chicago Blackhawks #CF0A2C|COL Colorado Avalanche #8A2B45|CBJ Columbus Blue Jackets #2B5FA8|DAL Dallas Stars #00875A|DET Detroit Red Wings #CE1126|EDM Edmonton Oilers #FF4C00|FLA Florida Panthers #C8102E|LAK Los Angeles Kings #A2AAAD|MIN Minnesota Wild #1E7A4C|MTL Montréal Canadiens #C8203A|NSH Nashville Predators #FFB81C|NJD New Jersey Devils #CE1126|NYI New York Islanders #F47D30|NYR New York Rangers #1F5BD1|OTT Ottawa Senators #DA1A32|PHI Philadelphia Flyers #F74902|PIT Pittsburgh Penguins #FCB514|SJS San Jose Sharks #00839C|SEA Seattle Kraken #68C3CF|STL St. Louis Blues #2F6FD0|TBL Tampa Bay Lightning #2A62C9|TOR Toronto Maple Leafs #1F56C4|UTA Utah Mammoth #6CACE4|VAN Vancouver Canucks #0F8A5F|VGK Vegas Golden Knights #B9975B|WSH Washington Capitals #C8102E|WPG Winnipeg Jets #3A78C9`;
const ELH = `CEB Motor České Budějovice #1F5FBF 4zj2z-ceb|HKR Mountfield Hradec Králové #C8102E j9qyt-hkr|KVA Energie Karlovy Vary #F2C500 hokejv-byd|KLA Rytíři Kladno #2B6CC4 7wb9o-kla|KOM Kometa Brno #2F7FE0 8oo52-kom|LIB Bílí Tygři Liberec #3D8BE0 i5lg4-lib|LIT Verva Litvínov #F2C500 ifboo-lit|MBL Mladá Boleslav #1E9A50 k1yj3-mbl|OLO Olomouc #D8232A y4tmv-olo|PCE Dynamo Pardubice #D8232A PCE-2x|PLZ Škoda Plzeň #2E7DD1 pijgb-plz|SPA Sparta Praha #B3203A wueb1-spa|TRI Oceláři Třinec #D8232A ccek3-tri|VIT Vítkovice Ridera #2B6CC4 65gcx-vit`;
const STATY = `CZE Česko #D7141A cz|SVK Slovensko #2B5FB8 sk|CAN Kanada #D80621 ca|USA USA #3C5FB0 us|SWE Švédsko #FECC02 se|FIN Finsko #2F6FD0 fi|SUI Švýcarsko #DA291C ch|GER Německo #FFCE00 de|LAT Lotyšsko #A4343A lv|DEN Dánsko #C8102E dk|NOR Norsko #BA0C2F no|AUT Rakousko #ED2939 at|SLO Slovinsko #3D8BE0 si|FRA Francie #3355C0 fr|GBR Velká Británie #3355B0 gb|KAZ Kazachstán #00AFCA kz|HUN Maďarsko #477050 hu|ITA Itálie #1E9A50 it|POL Polsko #DC143C pl|UKR Ukrajina #2F7FE0 ua`;

const read = (text, logo) => text.split('|').map(row => {
  const [, abbr, name, color, key] = /^(\S+) (.+) (#\w{6})(?: (\S+))?$/.exec(row);
  return { abbr, name, color, logo: logo(key || abbr) };
});
export const CATALOG = [
  { id: 'nhl', label: 'NHL', teams: read(NHL, k => `https://assets.nhle.com/logos/nhl/svg/${k}${k === 'WSH' ? '_secondary' : ''}_light.svg`) },
  { id: 'elh', label: 'Česká extraliga', teams: read(ELH, k => `https://www.hokej.cz/files/logos/${k}.png`) },
  { id: 'staty', label: 'Národní týmy', teams: read(STATY, k => `https://flagcdn.com/${k}.svg`) },
];
const ALL = CATALOG.flatMap(g => g.teams);

export const PALETTE = ['#E5484D', '#3E7BFA', '#2EBD85', '#EAB308', '#A855F7', '#F97316', '#14B8A6', '#EC4899', '#94A3B8'];
export const MAX = { name: 40, players: 120, info: 400 }; // délky textů, které o sobě tým píše
// Čtyřmístný kód, kterým se tým přihlásí na mobilu. Každý tým má jiný.
export function newCode(teams) {
  for (;;) {
    const code = String(1000 + crypto.getRandomValues(new Uint32Array(1))[0] % 9000);
    if (!teams.some(t => t.code === code)) return code;
  }
}
export const withCodes = (teams) => teams.reduce((out, t) => [...out, /^\d{4}$/.test(t.code) ? t : { ...t, code: newCode([...teams, ...out]) }], []);

export const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
// Hledá bez diakritiky, ve jménu i ve zkratce.
export function findTeams(group, text) {
  const q = plain(text);
  return CATALOG.find(g => g.id === group).teams.filter(t => !q || plain(t.name).includes(q) || plain(t.abbr) === q);
}
export function abbrOf(name) {
  const known = ALL.find(t => t.name === name);
  return known ? known.abbr : (name || '???').replace(/\s/g, '').slice(0, 3).toUpperCase();
}
// Jméno z katalogu smí nahradit jen výchozí nebo dřív vybrané, nikdy vlastní.
export const canRename = (name) => !name.trim() || /^(Tým \d+|Nový tým)$/.test(name) || ALL.some(t => t.name === name);
