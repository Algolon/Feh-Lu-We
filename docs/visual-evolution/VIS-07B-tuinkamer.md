# VIS-07B: tuinkamer beneden, biljartkamer boven

Status: **studies, wacht op de gevelkeuze van de eigenaar.** Branch `claude/vis-07-biljartkamer`. Vervolg op [VIS-07A](VIS-07A-biljartkamer.md).

## Besluiten van de eigenaar
- Richting A, de tuinkamer. De kamer beneden heet voor de speler **Tuinkamer** (`roomdefs.ts`; het enige verschil in het gewone spel). Het id `billiard` blijft.
- De biljarttafel blijft boven. B en C blijven als referentie in de reviewbuild.

## Gevels (`src/studio/facade.ts`)
| | A (`S7A`) | A+ (`S7P`) | A++ (`S7Q`) |
|---|---|---|---|
| Glasopening | 4,7 m² | 9,7 m² | 15,1 m² |
| Deur | 1,20 m, 1,50 m naast de as | 1,70 m dubbel, op de as | 1,90 m dubbel, op de as |
| Ramen | 1,10 breed, bank 0,90 | 1,25 breed, bank 0,57 | 1,90 breed, bank 0,15 |
| Muur ertussen | 2,35 m | 1,03 m | pijlers 0,60 m |
| Plint | door | door | onderbroken |

Bovenramen, gevelband en contour ongewijzigd. De gevel ligt op het noorden: geen zon door dit glas.

## Budget, stand Laag (driehoeken / opdrachten, alle deuren open)
| | A | A+ | A++ |
|---|---|---|---|
| Hal | 619.008 / 139 | 627.984 / 143 | 629.035 / 143 |
| As | 650.430 / 147 | 650.464 / **150** | 649.818 / 148 |
| Bank | 429.608 / 96 | 430.626 / 102 | 454.216 / 109 |
| Tuin | **759.570** / 128 | 690.576 / 147 | 697.161 / 149 |

- **A zit zelf boven het budget** vanuit de tuin. Dat stond niet in VIS-07A, waar deze camera ontbrak.
- De tuincamera ligt op de grens waar klimop van detail wisselt (16 tot 17 m). Afhankelijk van waar men vandaan komt scheelt dat tot 15.000 driehoeken. A+ en A++ blijven ook dan onder 750.000.
- Zonder maatregel haalden A+ en A++ vanuit de tuin 813.000 tot 853.000. `src/studio/afar.ts` geeft de kamers achter het glas op afstand een lichte versie.
- **Verse start en wissel: gelijk**, 50 van 50 standen per variant. Oorzaak van de extra opdrachten uit VIS-07A: `F.GLAZE.mat` bleef na een wissel staan en telde bij een verse start nog niet mee.
- Geheugen voor vormen: 137,1 / 146,3 / 146,4 MB.

## Biljartkamer boven
- Fout bevestigd vanuit het beeld van de speler: `scripts/vis-07-raadsel.mjs` leest de balkleuren uit een opname, vertaalt ze naar vakken en vult die in. Oud `{0,3,8}`, afgekeurd. Nieuw `{0,5,8}`, opgelost.
- Hersteld door de ballen een halve slag te draaien. Oplossing, ids, teksten en opgeslagen spellen ongewijzigd. Paneel en schetsen hangen nu boven, naast de tafel.
- Tafel 3,14 × 1,72 m (tienvoets), rondom 1,53 tot 2,28 m vrij.
- **Het gewone spel heeft de fout nog.** Voorstel voor later: ballen draaien en paneel verplaatsen als eigen kleine wijziging.

## PERF-02: vierde geheugenwissel op de telefoon
- De oorzaak is **beredeneerd, niet bewezen**. Alles stond al in de cache en het wachten op het lichtveld stopt na 20 s. Over blijft een blokkerende grafische opdracht of een door Android bevroren pagina. De bewaking greep pas in na 135 s, dus 103 s bewijst geen blijvende vastloper. Voor een geheugenlek is geen bewijs.
- Hersteld: één onderbreking gooide de hele ronde weg; zonder paginaopslag ontbraken deelresultaten in het rapport; `gl.finish()` had geen grens; slaaptijd telde mee.
- De wisseltest is los te starten, met 60 s per wissel, en bewaart wat al gemeten is.
- De meting van `2f7c95cf` blijft de referentie, met de bekende beperking rond de Berkenstudie.

## Controle
700 tests; het hele spel uitgespeeld in A+ en A++ (62 stappen tot de eindbrief); looptest zonder vaste plekken. Alles in software, dus niets over snelheid op een echt toestel.

## Open
Gevelkeuze. Daarna pas: berekend dag- en avondlicht, en opdrachten vrijmaken op de as.
