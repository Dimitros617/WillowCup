# Přechody, souhrny, databáze a dotyková režie

**Záměr:** domácí přenos, který vypadá profesionálně a obsluhuje ho jeden člověk na Surface Pro 9 nebo na notebooku s klávesnicí. Celá appka běží na zařízení, ke kterému je připojená kamera i televize.

**Zvažované cesty**
- *Databáze:* vestavěné `node:sqlite` a videa jako soubory (zvoleno). IndexedDB v prohlížeči nejde snadno zálohovat ani přenést, samostatný databázový server je zbytečná instalace.
- *Záběry:* uložit hned po události (zvoleno), aby souhrn fungoval i po pádu a u starších zápasů. Celý záznam zápasu by zabral mnohem víc místa a pomalu by se v něm hledalo.
- *AI texty:* Claude Code na počítači uživatele jako volitelný přepínač, vždy s náhradou v připravených hláškách.

**Rozhodnutí**
- Přechod má dvě fáze. Pás drží, dokud není nový obraz připravený.
- Jedno hlavní tlačítko nabízí další krok, nevratné akce potvrzuje druhý stisk.
- Spuštění času vždy vrátí na TV živou kameru.
- API klíče zůstávají v prohlížeči, ne v databázi.

**Mimo rozsah:** bezdrátové ovládání z druhého zařízení, rozpoznávání dění z obrazu.
