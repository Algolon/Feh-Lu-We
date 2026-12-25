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

**Fout gevonden en hersteld.** De eerste versie sloeg elke boom achter het huis over, maar door twee ramen of open deuren in één lijn zie je die bomen
soms toch. Nu controleert het spel per paar openingen of er langs de binnenmuren vrij zicht is; zolang dat onbekend is, wordt de boom getekend.

**Bewijs.** `scripts/perf/pixel-proof.mjs` tekent hetzelfde beeld met en zonder de besparing (`World.recover`), op zelfgekozen loopbare plekken in huis en tuin.

| Low, 824 beelden | Zonder | Met |
|---|---|---|
| Beelden boven 750k driehoeken | 162 | 16, alle buiten |
| Mediaan | 573k | 460k |
| Hoogste | 1.128k | 877k |

- **Binnen** (548 beelden Low, 384 High): geen zichtbaar verschil. Twee keer wijkt een kier van een pixel breed naast een dichte keukendeur af.
- **Buiten** (276 Low, 96 High): alleen bladkorrel in klimop en hagen op afstand, met dezelfde omtrek; hooguit 0,4% van het beeld. Met de afstandsversies uit blijven
  er in de 117 afwijkende beelden hooguit 8 pixels verschil over: er ontbreekt dus niets.
- Een meting met één getal per beeld is hier niet genoeg: de fout met de bomen was maar enkele tientallen pixels groot en kwam pas aan het licht door de beelden te bekijken.

**Andere kostenposten, woonkamer op Low (productie)**

| Post | Gemeten | Oordeel |
|---|---|---|
| Geometrie in geheugen | 250 MB | Grootste geheugenpost: alles staat uitgepakt klaar, ook wat je niet ziet. Beste volgende stap: hergebruik per soort plant en raam |
| Texturen | 76 MB, 89 stuks | Geen knelpunt |
| Materialen en shaders | 186 materialen, 129 programma's | Kost vooral laadtijd; samenvoegen is een apart project met risico |
| Doorzichtige vlakken | 28 materialen | Vrijwel alleen glas; niet aangeraakt |
| Zonneschaduw, High | ongeveer de helft van alle driehoeken, ook binnen | Aangepakt, zie boven |

**Wat overblijft.** Achter het huis, met het gebouw en het bos in één blik, komen enkele standpunten nog boven 750k. De bibliotheek wordt van buiten nog
heel getekend (107k).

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

![Driehoeken en vorm](img/20-driehoeken.jpg)

## 3. VIS-02E: de woonkamer

Alleen in de testversie, via één lege haak in `src/core/study.ts`. Code: `src/studio/living.ts`, `ambitious.ts`.

- **A** productie. **B** zuinig: gesmede meubels, bestaande lampen, één spiegelbeeld van de kamer voor hout, messing en glazuur.
- **C** kwaliteitsgrens: volle dichtheid en vier tafellampen met echte schaduw.

Vier plekken met een reden: zitten bij het vuur, lezen naast de boekenkast, thee bij het raam, een buffet bij de deur. De lampen volgen de schakelaar van de
bestaande staande lamp. Raadsels, voorwerpen, schilderij, klikgebieden en licht van het spel zijn ongewijzigd; nieuwe meubels hebben een eigen botsvlak.

**Low, tien standpunten**

| | A | Voorstel vorige ronde | B | C |
|---|---|---|---|---|
| Driehoeken (duizend) | 458–651 | 480–690 | 473–740 | 572–1.434 |
| Tekenopdrachten | 91–147 | 89–149 | 92–148 | 91–152 |
| Geometrie in geheugen | 250 MB | 268 MB | 284 MB | 468 MB |
| Driehoeken op High, zonder / met zonneschaduw | 475–651 / 851–1.151 | 532–690 / 947–1.231 | 576–740 / 1.039–1.322 | 1.317–1.434 / 2.507–2.702 |

De tafellampen horen bij de bestaande schakelaar en delen de bestaande drie (Low) of vier (High) lichtplekken: de dichtstbijzijnde brandt echt, van de andere
gloeit alleen de kap. Dat houdt B goedkoop, maar het licht verschuift dus zachtjes als je door de kamer loopt.

Beweging: vlam, gloed en vuurlicht bewogen al en volgen de instelling voor minder beweging. Gordijnen voor dichte ramen horen stil te hangen, dus daar is niets toegevoegd.

![Dag](img/16-woonkamer-dag.jpg)
![Avond](img/17-woonkamer-avond.jpg)
![Dichtbij](img/18-woonkamer-dichtbij.jpg)

**Wat levert het meeste op?** Zelfde standpunt, telkens één stap erbij: het lichtveld alleen is bescheiden, hout en reliëf duidelijk, inrichting met lampen veruit het meest.

![Stap voor stap](img/19-stap-voor-stap.jpg)

**Zichtbaar tijdens het spelen:** lamplicht, lambrisering, gordijnen, indeling, hout. **Alleen van dichtbij:** knopen en naden, deurprofielen, glans op glazuur, en bijna alle
extra vorm van C. Het enige duidelijke verschil tussen C en B is de schaduw van de lampen bij het buffet.

## 4. Controles

| Controle | Uitkomst |
|---|---|
| Typecontrole en builds | Schoon |
| Unittests | 579 van 579, waarvan 41 nieuw. In één bestaande test (`dev04d-d3b2`) is de eis "precies drie deurgebieden" vervallen, omdat er nu meer zijn; `perf-r02` controleert de volledige lijst |
| Volledige speelronde (`walkthrough`) | Geslaagd: 72 stappen, 31 aanwijzingen. Alleen de looproute bij de verplaatste ingang is bijgewerkt, geen enkele spelcontrole |
| Spelcontract (objecten, botsing, klikgebieden) | Gelijk aan productie, volledige editie en familie-editie |
| Renderbudgetten in de browsertest | 21 van 30, productie 18 van 30. Low: voorplein faalt nog op 162 tekenopdrachten (grens 150) |
| Overige browsertests | 6 fouten, dezelfde 6 als in productie: L1, L4, L5, twee BOSLUST-controles, een kunstkamercontrole |
| Productiebundel | Geen studiecode en geen gesmeed bestand |
| Lopen en bedienen in woonkamer B en C (`scripts/living-reach.mjs`) | Alles bereikbaar; vrij vloeroppervlak 157 → 149 m² |

## 5. Besluiten die ik voorleg

1. **VIS-02C als eerste overnemen.** Staat los van het uiterlijk en maakt ruimte. Terugdraaien kan per onderdeel.
2. **Meten op een echte telefoon** met de knop "Meting: woonkamer A, B en C" in de testversie.
3. **Woonkamer B verder brengen**, niet C. Daarna dezelfde aanpak voor hal en bibliotheek.

## 6. Tekortkomingen

- Er is niet op een telefoon gemeten.
- B zit op zijn duurste plek op 740k van 750k. Meer in deze kamer kan pas als er elders iets af gaat.
- Drie (Low) of vier (High) lampen schijnen tegelijk. In de leeshoek dooft daardoor een wandlamp in de hal.
- Laden duurt langer: 13 tegen 6 seconden in de testomgeving. Een deel is hout berekenen en kan vooraf.
- Op High ververst de zonneschaduw binnen vier keer zo zelden. Een deur die opengaat, kan zijn schaduw tot drie beelden later laten volgen.
- De avond buiten de ramen oogt in alle versies te licht.
