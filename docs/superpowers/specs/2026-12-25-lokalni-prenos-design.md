# Lokální přenos ChristmasCup

**Záměr:** hraje se vedle v místnosti. GoPro přes USB-C jako webkamera, čistý přenos na TV přes HDMI, ovládání na notebooku, co nejmenší zpoždění.

**Zvažované cesty**
- *Jedna appka, dvě okna (zvoleno):* režie otevře TV okno a kreslí do něj přes React portál. Obě okna sdílí stejný `MediaStream`, nic se nekóduje ani neposílá po síti.
- *Dvě samostatné stránky:* nutná synchronizace stavu a dvojí otevření kamery.
- *OBS:* další program na instalaci a ovládání.

**Rozhodnutí**
- Vzhled, název a pravidla zůstávají podle původního artefaktu.
- Bez sestavení a bez závislostí ke stažení, knihovny a písma jsou v repozitáři.
- Záznam po překrývajících se 40s úsecích, aby replay naskočil stejně rychle po celý zápas.
- Hlas ElevenLabs a OpenAI zůstává s vlastním klíčem.

**Mimo rozsah:** AI texty přes API, doplní se později v `public/js/ai.js`.
