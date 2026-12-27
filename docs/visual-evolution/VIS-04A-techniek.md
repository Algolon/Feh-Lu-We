# VIS-04A: techniek en voorstellen voor productie

Hoort bij [VIS-04A-assets](VIS-04A-assets.md). Alles hier staat in de testversie. In het spel zelf is niets aangezet: de hoofdcode van de productiebuild groeit met 45 bytes.

## Zo werkt het

| Stap | Bestand | Wanneer |
|---|---|---|
| Simuleren, naden, schaduw, vereenvoudigen | `scripts/assets/soft.mjs`, `soft/` | Op de computer van de maker; alles opnieuw duurt ongeveer een minuut |
| Alleen opnieuw vereenvoudigen | `soft.mjs light MAP` | 20 seconden, zonder browser |
| Vormen lezen | `src/studio/soft.ts` | Bij het openen van de kamer |
| Stoffenplaat | `src/studio/fabric.ts`, `response.ts` | Eén textuur met acht lagen, 256 (Laag) of 512 (Hoog) |
| Planten | `src/studio/botany.ts` | Berekend uit groeiregels, elke keer gelijk |
| Controle op doorsteken en zweven | `scripts/believe.mjs`, `tests/believe.test.ts` | Bij elke wijziging |

Er is geen programma of pakket bijgekomen.

## Kosten, stand Laag

| Familie | Driehoeken dichtbij | Erbij | Geheugen vormen | Shadervarianten | Zwaarste vaste standpunt |
|---|---|---|---|---|---|
| E+ | 158.500 | – | 7,5 MB | 140 | 465.000 / 149 |
| Kussens, deken, zittingen | 163.400 | +4.900 | 8,0 MB | 140 | 470.000 / 149 |
| Stoffen | 158.500 | 0 | 8,1 MB | 142 | 465.000 / 149 |
| Planten | 178.500 | +20.000 | 8,2 MB | 143 | 481.000 / 150 |
| Kleine details | 167.100 | +8.600 | 9,0 MB | 141 | 474.000 / 149 |
| **Alles** | **192.000** | **+33.500** | **10,2 MB** | **145** | **495.000 / 150** |

> **Rechtgezet in VIS-04B.** De tekenopdrachten in de laatste kolom zijn van het eerste beeld na een sprong. Daarin bereidt het spel materialen voor; dat telt één keer mee. Het volgende beeld op dezelfde plek heeft er **71** (E+) en **69** (E+ Assets), niet 149 en 150. De driehoeken kloppen. Zie de [benchmark](VIS-04B-benchmark.md).

Elders, zoals toen gemeten:

| E+ Assets, stand Laag | Hoogste | Boven budget (750.000 / 150) |
|---|---|---|
| 252 plekken in 19 kamers, drie deurstanden | 579.000 / 126 | 0 |
| Wandeling met draaiende deuren (187 beelden) | 591.000 / 137 | 0 |
| Buiten rond het huis (312 beelden) | 606.000 / 159 | 1, hetzelfde beeld als bij E+ |

**Hoog** heeft geen vastgesteld budget. Daar gaat het zwaarste vaste standpunt van 1.107.000 naar 1.153.000 driehoeken; het aantal tekenopdrachten blijft gelijk of daalt licht.


- **Eenmalig, voor alle kamers samen:** stoffenplaat 0,26 MB download en 2,7 MB geheugen (Hoog: 0,64 MB en 10,7 MB), en vijf shadervarianten.
- **Per kamer:** het kamerbestand. Voor deze kamer 1,44 MB tegen 1,32 MB in E+, dus 9% groter.
- **Per stuk:** kussen 400 tot 900 driehoeken, deken 4.100, kamerlinde 4.900 zonder pot, varen 4.800, aspidistra 1.600.
- **Mijn schatting was te laag.** In VIS-03G rekende ik op 15.000 tot 20.000 driehoeken; het werden er 33.500. Planten kosten het meest, 20.000.

## Controles

| Controle | Uitkomst |
|---|---|
| Typecontrole en 618 tests | Goed |
| E en E+ ongewijzigd | Elke vorm en elk kamerbestand gelijk |
| 14 objecten, 5 lampen, minder beweging, geen nieuwe doorgang door meubels | 16 van 16 |
| Weglaten achter muren, 751 beelden vergeleken | Geen verschil |
| Laden, snel draaien, opslaan, traag net, mislukt bestand | 9 van 9 |
| Spel doorlopen, botsing en opslaan, terugval, aanraken | 2/2, 21/21, 12/12, 12/12 |
| Kunstproef en licht | 15/21 en 4/6: precies dezelfde acht punten als bij E+, verklaard in VIS-03G |
| Loopruimte | 126,7 m² tegen 127,0 in E+ |

De speltests draaiden vlak voor de laatste verschuiving van het tafeltje bij het raam (5 cm). De botsings- en objectcontrole is daarna opnieuw gedaan.


## Wat ik onderzocht en niet gebruik

| Techniek | Waarom niet |
|---|---|
| Doorzichtige bladkaarten | Extra materiaal en dus een extra tekenopdracht; ongeveer 30% van de kaart is leeg |
| Eén model meermaals tekenen (instancing) | Elk kussen heeft een eigen vorm; samenvoegen per materiaal is hier zuiniger in tekenopdrachten |
| Normal maps | Hoogte in de stoffenplaat geeft hetzelfde reliëf zonder tweede textuur |
| Detailtextuur bovenop een grove | Extra leesactie per beeldpunt; 256 volstaat vanaf 1 meter |
| Simulatie in het spel | Kost rekentijd op de telefoon, en het verschil is niet te zien als niemand gaat zitten |

## Voorstellen voor productie, elk los te beoordelen

1. **Kleiner kamerbestand.** Het vereenvoudigde niveau leent punten van het fijne, en kleuren krijgen een nummer. Zonder dit was het bestand 2,0 MB en boven de grens van 1,5 MB in de test. Die grens heb ik niet verhoogd. Er is nog 4% over: een volgende uitbreiding past er niet meer bij.
2. **De controle op doorsteken als vaste test** voor elke nieuwe kamer.
3. **Vereenvoudigen met schaduw als zwaarder gewicht**, ook voor E+-meubels. Dat haalt daar dezelfde donkere scherven weg, zonder extra driehoeken. E+ zelf heb ik niet aangepast.
4. **Stoffenplaat op 128 voor telefoons met weinig geheugen.** Scheelt 2 MB en is alleen binnen een meter te zien.

## Grenzen

- Alles is berekend zonder videokaart. Over beeldsnelheid op een telefoon zegt dit niets; de meetknop in de testversie wel. E+ Assets staat in die meting.
- Het aantal beeldpunten dat dubbel wordt getekend door bladeren is niet gemeten op een videokaart.
- Opslag van de simulatie is alleen op deze machine getest. Een andere processor kan minieme verschillen geven; de bestanden in de repository zijn daarom de bron.
