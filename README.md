# ChristmasCup

Živý přenos rodinného stiga hokeje: GoPro nad hřištěm, čistý obraz na televizi, režie na notebooku. Všechno běží lokálně, bez instalace dalších balíčků.

## Zapojení

1. **GoPro → notebook přes USB-C.** Kamera se musí hlásit jako webkamera „GoPro Webcam“. Pokud se v seznamu kamer neobjeví, nainstaluj z webu GoPro program GoPro Webcam a zapni v něm kameru.
2. **Notebook → televize přes HDMI.** Ve Windows stiskni `Win + P` a zvol **Rozšířit**.
3. Na televizi zapni **herní režim**. Vypne dodatečné zpracování obrazu, které přidává zpoždění.

## Spuštění

Potřebuješ [Node.js](https://nodejs.org) 18 nebo novější a Chrome (případně Edge).

1. Dvojklik na `start.bat`. Černé okno nech otevřené.
2. Klikni na **Spustit kameru** a povol přístup. Příště se kamera spustí sama. GoPro má při prvním spuštění přednost před vestavěnou kamerou.
3. Klikni na **Otevřít TV okno** a povol správu oken. Okno se otevře na televizi. Když ne, přetáhni ho tam.
4. Klikni jednou do TV okna, přepne se na celou obrazovku.

Mezerník spouští a přerušuje čas v obou oknech.

## Zvuk

Zvuk hraje do výchozího výstupu Windows. V záložce **Další** jde pro hudbu, sirénu, reklamy a hlas z ElevenLabs / OpenAI vybrat jiný výstup, třeba televizi. Hlas prohlížeče se přesměrovat nedá, ten řídí nastavení Windows.

## Komentátor

- Texty jsou zatím připravené české hlášky. Místo pro napojení AI je v `public/js/ai.js`.
- Hlas zapneš v záložce **Další**: hlas prohlížeče (zdarma), ElevenLabs nebo OpenAI (s vlastním API klíčem).
- API klíč se ukládá nešifrovaně v prohlížeči tohoto počítače a posílá se jen vybrané službě. Do repozitáře se nedostane.

## Co se ukládá

Týmy, výsledky, nastavení i rozehraný zápas přežijí zavření. Hudbu, reklamy a záznam pro replaye a sestřih drží appka jen do obnovení stránky.

## Pro vývoj

`npm test` spustí testy pravidel a záznamu. Jiný port: `PORT=5000 node server.mjs`.

| Soubor | Co dělá |
|---|---|
| `server.mjs` | statický server na localhostu, otevře prohlížeč |
| `public/js/app.js` | stav a logika, vykresluje obě okna |
| `public/js/stage.js` | obraz pro televizi |
| `public/js/panel.js` | režie |
| `public/js/recorder.js` | průběžný záznam pro replaye a sestřih |
| `public/js/rules.js` | tabulka, statistiky, nájezdy |

Písma Barlow a Barlow Condensed jsou pod licencí OFL (`public/fonts/OFL.txt`), React a htm jsou přiložené ve `public/vendor`.
