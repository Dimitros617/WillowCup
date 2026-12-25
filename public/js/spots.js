// Vestavěné reklamy na smyšlené značky: pár vět, závěr a slogan.
export const SPOTS = [
  { id: 's-rizek', icon: 'pribor', color: '#B4541A', brand: 'Babiččin řízek', slogan: 'Přesilovka v housce.',
    lines: ['Poslední minuta. Nohy už nejedou.', 'Soupeř tlačí a lavička je prázdná.', 'Je čas vystřídat.'] },
  { id: 's-salat', icon: 'miska', color: '#9A7B12', brand: 'Bramborový salát Přesilovka', slogan: 'Vydrží do Silvestra.',
    lines: ['Každá rodina má jediný správný recept.', 'Všechny ostatní jsou zakázané uvolnění.', 'O okurkách rozhodne video.'] },
  { id: 's-kapr', icon: 'ryba', color: '#1D6FA5', brand: 'Kapr Gólman', slogan: 'Jistota v brance i ve vaně.',
    lines: ['Celý prosinec trénoval ve vaně.', 'Nebrečí. Nesimuluje. Neprotestuje.', 'A nikdo mu nedal gól.'] },
  { id: 's-pojistovna', icon: 'kolo', color: '#23765A', brand: 'Strejdova pojišťovna', slogan: 'Všechno bude dobrý.',
    lines: ['Zlomená figurka? Ztracený puk?', 'Uražená babička?', 'Škodu nahlaste u stolu. Strejda nad ní mávne rukou.'] },
  { id: 's-cukrovi', icon: 'susenka', color: '#A33A5E', brand: 'Cukroví Buly', slogan: 'Kdo zaváhá, má po vhazování.',
    lines: ['Dvanáct druhů.', 'Šest hodin práce.', 'Zmizí za jedno střídání.'] },
  { id: 's-servis', icon: 'klic', color: '#4A5B78', brand: 'Taťkův servis figurek', slogan: 'Opraveno do Tří králů.',
    lines: ['Skřípe táhlo? Stávkuje levé křídlo?', 'Stačí olej a kladivo.', 'A slova, která děti nesmí slyšet.'] },
  { id: 's-caj', icon: 'hrnek', color: '#8A3B1E', brand: 'Čaj Prodloužení', slogan: 'Hřeje i po siréně.',
    lines: ['Zima na stadionu.', 'Zima v obýváku, protože se větrá.', 'Termoska ale drží.'] },
  { id: 's-klobasa', icon: 'klobasa', color: '#A8261E', brand: 'Klobása U Mantinelu', slogan: 'Bez ní to není hokej.',
    lines: ['Fronta delší než základní část.', 'Hořčice na dresu od první minuty.', 'Gól jste neviděli. Stálo to za to.'] },
].map(s => ({ ...s, name: s.brand }));
