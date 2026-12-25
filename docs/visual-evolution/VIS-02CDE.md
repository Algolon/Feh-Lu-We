# VIS-02C, VIS-02D en VIS-02E: ruimte, vormen en de woonkamer

Status: **klaar voor beoordeling door de eigenaar.** Niet gemerged, niet uitgerold. Vervolg op [VIS-01B en VIS-02A/B](VIS-01B-02.md).
Alle tijden komen van een renderer zonder grafische kaart; er is nog geen telefoonmeting. Driehoeken en tekenopdrachten zijn exact.

## 1. VIS-02C: prestatieruimte

**Bevinding.** Van alle ingediende driehoeken is 1–2% zichtbaar. In de hal van de productieversie valt 44% buiten beeld, is 27% kleiner dan een
pixel, wijst 21% van je af en gaat 7% schuil achter iets anders (`scripts/perf/anatomy.mjs`). Grootste posten: muurklimop 236k, twee hagen 118k,
boomstronken 49k die altijd meegingen, één deurklopper 41k, en van buitenaf 107k aan bovenkamers zonder één zichtbare pixel.

**Low, duizend driehoeken per beeld, zelfde standpunten**

| Standpunt | Productie | Nu |
|---|---|---|
| Voorplein | 1.082 | 632 |
| Hal | 853 | 534 |
| Woonkamer | 865 | 474 |
| Bibliotheek | 874 | 656 |
| Eetkamer | 912 | 592 |
| Keuken | 802 | 566 |
| Galerij | 1.007 | 575 |
| Tuin | 776 | 520 |

**Wat er veranderde.** Zicht per kamer en per raam (overgenomen uit `perf-r03-b-window-outdoor-visibility`), klimop per plant met drie
afstandsversies, hagen en deurklopper met afstandsversies in dezelfde tekenopdracht, stronken per stuk, bomen achter het huis en meubels onder de
vensterbank overgeslagen. Op High wordt de zonneschaduw binnen elk vierde beeld getekend in plaats van elk beeld: die kostte daar ongeveer
500k driehoeken en 150 opdrachten.

**perf-r03-b.** De branch bepaalt per raam wat buiten zichtbaar is. Dat klopt nog steeds voor het huidige huis. Hij is niet gemerged: alleen de
code en tests die hierover gaan zijn overgenomen en op de huidige indeling getest.

**Bewijs.** `scripts/perf/pixel-proof.mjs` tekent hetzelfde beeld met en zonder de besparing (`World.recover`). Binnen verschillen hooguit 3 pixels;
buiten alleen ruis kleiner dan een pixel in klimop en haag.

**Andere kostenposten, woonkamer op Low (productie)**

| Post | Gemeten | Oordeel |
|---|---|---|
| Geometrie in geheugen | 250 MB | Grootste geheugenpost: alles staat uitgepakt klaar, ook wat je niet ziet. Beste volgende stap: hergebruik per soort plant en raam |
| Texturen | 76 MB, 89 stuks | Geen knelpunt |
| Materialen en shaders | 186 materialen, 129 programma's | Kost vooral laadtijd; samenvoegen is een apart project met risico |
| Doorzichtige vlakken | 28 materialen | Vrijwel alleen glas; niet aangeraakt |
| Zonneschaduw, High | ongeveer de helft van alle driehoeken, ook binnen | Aangepakt, zie boven |

**Wat overblijft.** De bibliotheek wordt van buiten nog heel getekend (107k). Buiten met uitzicht op het bos komen sommige beelden nog boven
750k; zie de controles onderaan.

## 2. VIS-02D: hoe maken we mooie vormen

| Methode | Uitkomst |
|---|---|
| 1 Bestaande generatoren verbeteren | Genoeg voor kleine en rechte dingen |
| 2 Parametrisch met een foutgrens | **Kern.** Eén getal in millimeters bepaalt alle dichtheid (`src/studio/families.ts`) |
| 3 Automatisch smeden | **Voor zachte en gesneden vormen.** `scripts/assets/forge-room.mjs`: 26 s voor zes bronnen, geen handwerk |
| 4 Gebakken normal-maps | **Afgevallen.** Hooguit 3 punten winst op de trappaal, verlies op de stoel, 245–280 KB per stuk |
| 5 GLB | **Afgevallen.** Zelfde vorm, plus een loader; ons eigen bestand is 259 KB voor zes stukken in twee afstandsversies |
| 6 Combinatie | **Keuze: 2 + 3** |

**Hoeveel driehoeken zijn genoeg?** Percentage van het verschil tussen productie en de volle C dat overblijft, op 1,1 / 3 / 5 m:

| Fauteuil | 1,1 m | 3 m | 5 m | | Trappaal | 1,1 m | 3 m | 5 m |
|---|---|---|---|---|---|---|---|---|
| 54.192 (C) | 100 | 100 | 100 | | 71.712 (C) | 100 | 100 | 100 |
| 11.275 (vorige) | 86 | 88 | 87 | | 7.680 (vorige) | 87 | 88 | 85 |
| 6.981 (−38%) | 84 | 82 | 83 | | 4.597 (−40%) | 89 | 90 | 87 |
| **4.736 (−58%)** | 81 | 79 | 80 | | **3.066 (−60%)** | 87 | 88 | 85 |
| 2.994 | 77 | 74 | 75 | | 2.000 (−74%) | 85 | 86 | 84 |
| 1.799 | 70 | 66 | 65 | | 1.000 | 71 | 77 | 76 |

De 60% is dus haalbaar. Bij de trappaal zonder verlies, bij de fauteuil met een klein verlies dat je in het spel niet ziet. Onder ongeveer 2.000
(paal) en 3.000 (stoel) daalt de kwaliteit snel. Boven ongeveer 5.000 levert een stoel vrijwel niets meer op.

**Families en hergebruik**

| Familie | Gebruikt in |
|---|---|
| Bekleding | fauteuil, driezitsbank |
| Kussen | zitkussens, sierkussens, voetenbank, eetstoelzitting |
| Gedraaid | tafelpoten, stoelpoten, theetafel, buffetpoten, knoppen, vazen, borden, lampvoeten, kappen |
| Profiel | plint, lambriseringskap, kroonlijst, tafelrand, schilderijlijst |
| Paneel | lambrisering, kastdeuren, laden |
| Textiel | gordijnen, plaid |

De generieke tafelfunctie maakt drie verschillende tafels: salontafel, sofatafel en bijzettafel.

## 3. VIS-02E: de woonkamer

Alleen in de testversie, via één lege haak in `src/core/study.ts`. Code: `src/studio/living.ts`, `ambitious.ts`.

- **A** productie. **B** zuinig: gesmede meubels, bestaande lampen, één spiegelbeeld van de kamer voor hout, messing en glazuur.
- **C** kwaliteitsgrens: volle dichtheid en vier tafellampen met echte schaduw.

Vier plekken met een reden: zitten bij het vuur, lezen naast de boekenkast, thee bij het raam, een buffet bij de deur. De lampen volgen de schakelaar van de
bestaande staande lamp. Raadsels, voorwerpen, schilderij, klikgebieden en licht van het spel zijn ongewijzigd; nieuwe meubels hebben een eigen botsvlak.

**Low, tien standpunten**

| | A | Voorstel vorige ronde | B | C |
|---|---|---|---|---|
| Driehoeken (duizend) | 458–651 | 480–690 | COSTB | 572–1.420 |
| Tekenopdrachten | 91–147 | 89–149 | COSTC | 91–152 |
| Geometrie in geheugen | 250 MB | 268 MB | 284 MB | 468 MB |

De tafellampen horen bij de bestaande schakelaar en delen de bestaande drie (Low) of vier (High) lichtplekken: de dichtstbijzijnde brandt echt, van de andere
gloeit alleen de kap. Dat houdt B goedkoop, maar het licht verschuift dus zachtjes als je door de kamer loopt.

Beweging: vlam, gloed en vuurlicht bewogen al en volgen de instelling voor minder beweging. Gordijnen voor dichte ramen horen stil te hangen, dus daar is niets toegevoegd.

## 4. Controles

CHECKS
