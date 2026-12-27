# ChristmasCup

Živý přenos rodinného stiga hokeje: GoPro nad hřištěm, čistý obraz na televizi, režie na notebooku. Přechody, replaye a automatické souhrny jako v televizi. Hosté sázejí z mobilu virtuální VrbCoiny. Všechno běží lokálně, bez instalace dalších balíčků.

## Zapojení

1. **GoPro → notebook přes USB-C.** Kamera se musí hlásit jako webkamera „GoPro Webcam“. Pokud se v seznamu kamer neobjeví, nainstaluj z webu GoPro program GoPro Webcam a zapni v něm kameru.
2. **Notebook → televize přes HDMI.** Surface Pro 9 HDMI nemá, potřebuje redukci z USB-C. Druhý USB-C port zbude na GoPro, nabíjí se přes Surface Connect. Ve Windows stiskni `Win + P` a zvol **Rozšířit**.
3. Na televizi zapni **herní režim**. Vypne dodatečné zpracování obrazu, které přidává zpoždění.

## Spuštění

Potřebuješ [Node.js](https://nodejs.org) 22.13 nebo novější a Chrome (případně Edge).

1. Dvojklik na `start.bat`. Černé okno nech otevřené.
2. Klikni na **Spustit kameru** a povol přístup. Příště se kamera spustí sama. GoPro má při prvním spuštění přednost před vestavěnou kamerou. Přiblížení a posun obrazu jsou v záložce **Nastavení**, platí i pro replaye. Když kamera stojí na druhé straně stolu, zapni tam **Zrcadlit obraz**. Záběr každé události končí až 10 s po stisku tlačítka, takže je v něm i oslava. Ukládá se i zvuk z místnosti: při prvním spuštění povol mikrofon, vybereš nebo vypneš ho tamtéž. Na TV zvuk ze záznamů nehraje, je jen v uložených souborech.
3. Klikni na **Otevřít TV okno** a povol správu oken. Okno se otevře na televizi. Když ne, přetáhni ho tam.
4. Klikni jednou do TV okna, přepne se na celou obrazovku.

## Ovládání

Při zápase je všechno na jedné obrazovce. Velké tlačítko uprostřed nabízí vždy krok, který právě dává smysl: spustit hru, přerušit, uložit. Hraje se na jeden čas, délku (třeba 3 nebo 5 minut) nastavíš před zápasem. Remíza ve skupině platí, v play-off se nabídne prodloužení o minutu nebo nájezdy a uložit ji nejde.

| Klávesa | Co dělá | Klávesa | Co dělá |
|---|---|---|---|
| Mezerník | spustit / přerušit čas | `V` | souhrn |
| `A` / `L` | gól týmu vlevo / vpravo | `N` | další záběr v souhrnu |
| `X` | zajímavý moment (čas běží dál) | `T` | tabulka na TV |
| `Z` | vrátit poslední zápis | `R` | reklama |
| `1` `2` `3` | replay 5, 10, 15 s | `M` | hudba |
| `S` | zpomalit replay | `B` | sázky na TV |
| `Esc` | zpět na kameru | `P` | perličky |

Nápovědu ukáže `?` nebo `F1`. Když při replayi nebo souhrnu spustíš čas, TV se sama vrátí na kameru.

## Týmy a loga

V záložce **Turnaj** klikni u týmu na **Upravit**. Barvu vybereš z nabídky nebo vlastní. Logo jde vzít z katalogu (NHL, česká extraliga, vlajky národních týmů), nebo vložit adresu obrázku z internetu. **Gólovou píseň** vyťukáš ze seznamu (stadionové hity, tvoje hudba, vestavěné skladby), nebo vložíš odkaz na YouTube, klidně s časem (Sdílet, Začít v): po gólu týmu zazní výkřik a hned po něm ona, i s vypnutým Auto DJ. Začátek a délku jde upravit. Vlastní jméno týmu výběr z katalogu nepřepíše.

### Tým na mobilu

Každý tým má čtyřmístný **kód**, vidíš ho v záložce **Turnaj**. Někdo z týmu na stránce sázek klepne na **Hraju za tým** a napíše ho, nebo naskenuje QR kód z **Upravit**, **Mobil, fotka a popis**. Pak si tým sám nastaví jméno, fotku, barvu, logo, gólovou píseň, sestavu a pár vět o sobě. Sázet může ze stejného mobilu taky.

- **Fotka** se ukáže před zápasem, u gólu a při vyhlášení vítězů. Nevhodnou odebereš v úpravě týmu.
- **Sestavu a popis** používá komentátor. Se zapnutou AI se posílají Claude spolu se stavem zápasu, s hlasem z internetu je dostane i služba, která text čte.
- **Nový kód** tým na všech mobilech odhlásí. Po 10 špatných pokusech se mobil na 5 minut zablokuje.
- Úpravy se ukládají, jen když je na počítači otevřená režie.

Loga se stáhnou do složky `data`, na přenos pak internet není potřeba. V repozitáři nejsou, patří klubům.

## Rozpis zápasů

Zadej týmy v záložce **Turnaj** a celý program je hotový: každý s každým, pak semifinále (1. se 4., 2. s 3.), zápas o 3. místo a finále. U dvou a tří týmů jde skupina rovnou do finále. Pořadí se skládá tak, aby tým pokud možno nehrál dvakrát po sobě.

Od šesti týmů jde v **Turnaj** přepnout na **Dvě skupiny**. U obou možností je vidět počet zápasů a odhad času, pod nimi kdy turnaj asi skončí. Odhad se řídí tím, jak rychle se zápasy opravdu střídají. **Vylosovat skupiny na TV** odhalí týmy jeden po druhém, tým jde i přesunout ručně. Hraje se jen uvnitř skupin, postupují první dva: vítěz A s druhým z B a vítěz B s druhým z A. Tým přidaný po losu přibude do menší skupiny. Losuj před prvním zápasem, po něm se změna přepočítá do tabulek a zápasy mezi skupinami se přestanou počítat.

Další zápas je v záložce **Zápas** vždycky předvyplněný, stačí **Zahájit zápas**. Když někdo chybí, vyber v rozpisu jiný zápas přes **Hrát teď** a zbytek se přeskládá sám. Rozpis vidí i hosté na mobilu v **Turnaj**, další zápas je i pod tabulkou na TV. První zápas play-off skupinu uzavře, i kdyby v ní něco chybělo.

## Ruční opravy

Když se něco pokazí, jde to opravit rukou na počítači i na tabletu:

- **Rozehraný zápas:** **Opravit zápas** změní skóre, zbývající čas, týmy i fázi. Nastavený čas nebo **+10 s** znovu otevře zápas ukončený omylem.
- **Odehraný zápas:** v záložce **Turnaj** u zápasu **Opravit**. Tabulka, pavouk i sázky na vítěze a výsledek se přepočítají. **Dopsat výsledek ručně** přidá zápas, který se hrál mimo aplikaci.
- **Tabulka:** **Upravit tabulku** přepíše kterékoli číslo a šipkami složí vlastní pořadí. Další zápasy se k upraveným číslům přičtou, ruční pořadí ale nezmění. Vše vrátí **Zrušit ruční úpravy**.
- **Pavouk:** po skupině se nasadí sám. Ke každému zápasu play-off jde vybrat jiné týmy, nebo nasadit semifinále podle tabulky dřív, než skupina skončí. **Připravit zápas** ho předvyplní na záložce **Zápas**, **Zapsat výsledek** ho rovnou uloží.

## Ovládání z tabletu

V **Nastavení** zapni **Ovládání z tabletu** a naskenuj tam zobrazený QR kód, nebo na tabletu otevři adresu počítače s `/administrace`. Tablet pak ovládá zápas, turnaj, sázky, média i nastavení. Kamera, zvuk a TV dál běží na počítači a režie tam musí zůstat otevřená. API klíče se zadávají jen na počítači.

Heslo tu není: ovládat může každý, kdo je na stejné Wi-Fi a zná adresu. Ve výchozím stavu je ovládání vypnuté.

## Sázky z mobilu

Host se připojí na stejnou Wi-Fi, naskenuje QR kód z televize a zadá přezdívku. Dostane 1 000 VrbCoinů a sází na vítěze, góly i vlastní tip na konečný výsledek, nebo na věci kolem stolu: kdo se vymluví na hřiště, poleze pod stůl nebo rozlije pití. Je to jen hra, VrbCoiny nejdou koupit ani vyměnit za peníze.

- **Průběh a turnaj:** v **Průběh** je časová osa zápasu, v **Turnaj** rozpis, tabulka, pavouk a výsledky. Ťuknutí na odehraný zápas ukáže jeho průběh.
- **QR kód v rohu TV:** v záložce **Sázky** nastavíš **Pořád**, **Mimo hru** nebo **Vypnuto**.
- **Kurzy** se mění podle skóre, zbývajícího času, dřívějších výsledků a sázek ostatních. Platí kurz z chvíle vsazení. Vlastní vklady host ve svém kurzu nevidí, na televizi se proto může o kousek lišit.
- **Nechtěná sázka:** v **Tikety** jde do minuty zrušit a vrátí se celý vklad. Neplatí, když od vsazení uběhly víc než 3 sekundy hry nebo se stalo něco, co mění její šance.
- **Pojistka 3 sekundy:** když se to, na co sázíš, stane hned po sázce, vklad se vrátí. V obýváku je to totiž vidět dřív, než to někdo zapíše.
- **Perličky** (`P`): věci kolem stolu zapisuje režie, ťukne na tým a čas běží dál. Tyčky, šarvátky a zraněné figurky se berou z běžných tlačítek.
- **Ruční rozhodnutí:** záložka **Sázky** ukazuje zábavné sázky, na které někdo čeká. Ťukni na to, co se stalo, nebo vklady vrať. Rozhodnutí jde vzít zpět.
- **Vlastní sázka:** v záložce **Sázky** napiš otázku a 2 až 6 možností. Funguje i mimo zápas, sázení uzavřeš a výsledek rozhodneš ručně.
- **Chci další VrbCoiny:** komu dojdou, dostane tímhle tlačítkem dalších 1 000, kolikrát chce. Kdo má všechno vsazené na běžící zápas, počká na jeho konec. Do výsledku se nepočítá, rozhoduje jen vyhráno minus prohráno.
- **Sázkaři:** z jednoho mobilu jich jde založit pět. Jednoho smaže režie křížkem v záložce **Sázky**.
- **Vrácený zápis** (`Z`) opraví i výplaty. Zahozený zápas vrátí vklady.

Při spuštění se `start.bat` zeptá na povolení portu 4180 ve firewallu Windows. Platí jen pro zařízení ve stejné síti a jen dokud je okno appky otevřené, pak se firewall sám vrátí do původního stavu. Když povolení odmítneš, appka jede bez mobilů. Mobily se dostanou jen k sázkám, režie zůstává na tomto počítači. Wi-Fi pro hosty často spojení mezi zařízeními blokuje, použij hlavní síť.

Kdyby se počítač vypnul dřív než appka, vrátí firewall `uklid-firewall.bat`.

## Vyhlášení vítězů

Tlačítko **Vyhlášení vítězů** je po zápase na záložce **Zápas** a v záložce **Turnaj**. Na TV se odhalí 3., 2. a 1. místo, pustí se nejlepší góly turnaje a nakonec zúčtování sázkařů. O pořadí rozhoduje finále a zápas o 3. místo, bez nich tabulka skupiny. Část přeskočíš klávesou `N`, ukončíš `Esc`.

## Hudba a reklamy

V záložce **Média** jsou vestavěné skladby (varhany s lidovkami, Vltava, rolničky, bubny kotle) a reklamy na smyšlené značky. Obojí jde vypnout. Vlastní MP3 a MP4 přidáš tamtéž a hrají se dohromady. Auto DJ pustí při každém přerušení hry jednu skladbu. Ta hraje nejdéle do svého konce. Jakmile spustíš čas, ztichne každá hudba, ať ji pustil Auto DJ, gól nebo ty. Stejná skladba se vrátí nejdřív po pěti jiných a další video z YouTube se načítá předem. Při gólu zazní krátký výkřik (`public/audio/gol.mp3`) a hudba začne hned po něm.

Přidat jde i odkaz z YouTube, z playlistu se vezme prvních 15 videí. Reklama běží přes celou TV, písnička v okénku v rohu. Okénko je vidět jen u obrazu z kamery, u tabulky, sázek, replaye a reklam se schová a písnička hraje dál. Video se nestahuje, hraje ho přehrávač YouTube, takže potřebuje internet, může začít vlastní reklamou a zní z výchozího výstupu Windows. Videa, která autor mimo YouTube nepovolil, appka přeskočí.

### Refrény do přerušení

V **Médiích** ťukni na **Přidat 28 refrénů na přerušení** a zapni **Auto DJ při přerušení**. Při zastavení času pak hraje náhodný refrén. U každé písničky z YouTube jde nastavit, od kdy hraje. Bez vyplněné délky hraje do konce. Začátky v sadě jsou odhad podle nejpřehrávanější části videa.

## Souhrn

Ke gólům, zákrokům, tyčkám, šarvátkám, zraněním, nájezdům a zajímavým momentům se samy ukládají záběry. Po konci zápasu se odpočítá 5 sekund a pustí se nejvýš šest nejlepších, góly i zpomaleně. Odpočet jde zrušit, automatiku jde vypnout v Nastavení. Souhrn staršího zápasu pustíš v záložce **Turnaj**.

## Zvuk

Zvuk hraje do výchozího výstupu Windows. V záložce **Nastavení** jde pro hudbu, sirénu, reklamy a hlas z ElevenLabs / OpenAI vybrat jiný výstup, třeba televizi. Hlas prohlížeče se přesměrovat nedá, ten řídí nastavení Windows.

## Komentátor

- Základ jsou připravené české hlášky podle událostí a skóre.
- **AI texty** (Nastavení) píše Claude Code nainstalovaný a přihlášený na tomto počítači. Používá tvoje přihlášení a čerpá z jeho limitů, je to jen pro osobní použití. AI nevidí obraz, zná jen události, časy, skóre a jména. Když nejde, appka ji vypne a jede z připravených hlášek.
- Hlas zapneš v záložce **Nastavení**: hlas prohlížeče (zdarma), ElevenLabs nebo OpenAI (s vlastním API klíčem).
- API klíč se ukládá nešifrovaně v prohlížeči tohoto počítače a posílá se jen vybrané službě. Do repozitáře se nedostane.

## Co se ukládá

Všechno je ve složce `data` vedle appky: databáze SQLite `willowcup.db` a soubory s videem a hudbou. Po vypnutí se vrátíš do rozehraného zápasu, čas zůstane stát. Přijdeš nejvýš o poslední 3 sekundy času a o záběr, který se zrovna ukládal.

- Přenos na jiný počítač: ukonči appku a zkopíruj složku `data`.
- Jeden záběr má až 30 MB. Staré smažeš v Nastavení.
- Složka `data` se do repozitáře neposílá.

### Zálohy

Turnaj se sám zálohuje každých 5 minut, když se něco změnilo, po každém zápase a před smazáním dat. V záloze je všechno: zápasy, týmy, fotky, sázky, záběry, hudba i nastavení, jen API klíče ne. Zálohy jsou ve složce `ChristmasCup-zalohy` ve tvé uživatelské složce, tedy mimo appku.

- **Obnovení:** Nastavení, **Zálohy**, **Obnovit** a potvrdit. Současný stav se předtím sám zazálohuje, takže se jde vrátit i zpátky. Kódy týmů a ovládání z tabletu zůstanou, jak jsou teď. Obnova je nemění, aby nevrátila zrušený přístup.
- **Databáze nejde otevřít:** přejmenuj složku `data`, spusť appku znovu a obnov poslední zálohu.
- **Na flashku nebo jiný disk**, ať zálohy přežijí i poruchu počítače: v PowerShellu spusť `setx WILLOWCUP_BACKUP "E:\ChristmasCup-zalohy"` a pak znovu `start.bat`.
- Zůstává posledních 12 záloh, pak jedna za hodinu a jedna za den, nejvýš 14 dní zpátky, na které se hrálo. Fotky a jména hostů v nich proto zůstanou i po smazání turnaje. Úplně je smažeš smazáním složky se zálohami.
- Když by na disku zbylo méně než 1 GB, velké soubory se do zálohy nepřidají a u zálohy je vidět, kolik jich chybí.

## Pro vývoj

`npm test` spustí testy. Jiný port nastaví proměnná `PORT` (mobily pak mají port o 7 vyšší), do sítě se otevře jen s parametrem `--lan`, jinou složku s daty `WILLOWCUP_DATA`.

| Soubor | Co dělá |
|---|---|
| `server.mjs` | server na localhostu, otevře prohlížeč |
| `firewall.ps1` | dočasné povolení portu pro mobily |
| `guests.mjs` | server pro mobily hostů |
| `dalka.mjs`, `public/js/dalka.js` | předávání obrazovky a povelů mezi režií a tabletem |
| `public/administrace.html`, `public/js/administrace.js` | režie na tabletu |
| `bets.mjs` | kurzy, vyhodnocení sázek a zúčtování |
| `db.mjs` | databáze a soubory |
| `zaloha.mjs` | automatické zálohy a obnova |
| `ai.mjs` | texty přes Claude Code |
| `logo.mjs` | stažení loga z internetu |
| `youtube.mjs` | názvy videí z YouTube |
| `public/js/app.js` | stav a logika zápasu, vykresluje obě okna |
| `public/js/program.js` | co běží na TV: přechody, replay, souhrn, reklama |
| `public/js/music.js`, `spots.js` | vestavěná hudba a texty reklam |
| `public/js/reklamy/` | animované scény k reklamám, jeden soubor na reklamu |
| `public/js/teams.js` | katalog týmů |
| `public/js/summary.js` | výběr záběrů a texty souhrnu |
| `public/js/camera.js`, `sound.js` | kamera a záběry, zvuk a hlas |
| `public/js/stage.js` | obraz pro televizi |
| `public/js/scenes.js`, `qr.js` | sázky a vyhlášení na TV, QR kód |
| `public/sazky.html`, `public/js/sazky.js` | stránka pro mobil hosta |
| `public/js/turnaj.js` | průběh, tabulka a pavouk na mobilu |
| `public/js/fun.js`, `ikony.js` | perličky, společné ikony |
| `public/js/panel.js` | režie |
| `public/js/recorder.js` | průběžný záznam pro replaye a sestřih |
| `public/js/rules.js` | tabulka, pavouk, statistiky, nájezdy, ruční opravy |
| `public/js/upravy.js` | dialogy pro ruční opravy a pavouk v režii |

Písma Barlow a Barlow Condensed jsou pod licencí OFL (`public/fonts/OFL.txt`), React a htm jsou přiložené ve `public/vendor`.
