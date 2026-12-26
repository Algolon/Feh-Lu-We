# VIS-03D: hoe je dit efficiënt maakt

Bouwt voort op de laadpilot uit [VIS-02J](VIS-02IJ.md). Alles staat uit in het gewone spel.
**Exact:** driehoeken, tekenopdrachten, bytes. **Vergelijkbaar, geen voorspelling:** tijden, want die komen van een renderer zonder grafische kaart.
**Echte telefoon:** één meting van A en B, op scherpte 1. Van D en E bestaat nog geen telefoonmeting.

## 1. Kosten van de kamer (Low)

Zwaarste van tien vaste standpunten in kamer, hal en bibliotheek (`scripts/vis-03-perf.mjs doors`). Budget voor Laag: 750.000 driehoeken en 150 tekenopdrachten.

| | A, nu | B+ | D | **E** |
|---|---|---|---|---|
| Kamer zelf, van dichtbij, duizend driehoeken | 56 | 118 | 154 | **110** |
| **Duizend driehoeken**, deuren dicht | 570 | 625 | 646 | **623** |
| bibliotheekdeur open | 701 | 775 | 796 | **772** |
| alle deuren van het huis open | 774 | 850 | 871 | **848** |
| **Tekenopdrachten**, deuren dicht | 131 | 136 | 135 | **138** |
| bibliotheekdeur open | 167 | 173 | 170 | **173** |
| alle deuren open | 186 | 194 | 188 | **191** |

- Tijdens het bewegen is elk beeld geteld: een draaiende deur kost nooit meer dan een open deur. Na het sluiten zijn de aantallen weer exact gelijk. Logische en zichtbare deurstand lopen dus gelijk op.
- **E heeft de minste driehoeken van de drie, maar haalt het budget niet met de bibliotheekdeur open:** 772.000 op één van de tien standpunten. Met alle deuren open zit ook het spel van nu erboven.
- **De tekenopdrachten zijn een bestaand probleem:** ook A gaat met de bibliotheekdeur open naar 167. E voegt er 5 tot 7 toe.
- Oplossing voor productie: een extra, eenvoudiger vorm van de kamer voor wie in een andere kamer staat. De schets uit paragraaf 4 bewijst dat dit automatisch kan. Ik heb het budget niet aangepast.

**Tijd per beeld tijdens dezelfde wandeling** (zonder grafische kaart, 622 × 360, vier rondes per versie in gespiegelde volgorde, `… walk low A,LP,LD,LE`):

| | A | B+ | D | **E** |
|---|---|---|---|---|
| Midden (P50) | 125 ms | 157 ms | 173 ms | **183 ms** |
| Spreiding van P50 tussen rondes | 121–128 | 153–166 | 170–176 | 180–185 |
| P95 | 145 | 193 | 198 | 211 |
| P99, dus de traagste 1% | 156 | 209 | 223 | 240 |
| Rekenwerk en aanleveren (CPU) | 4,3 | 4,8 | 4,5 | 4,5 |
| Driehoeken, midden / hoogst | 472k / 582k | 546k / 658k | 578k / 692k | 538k / 648k |

- **E is dus niet in alles lichter. Minder driehoeken, maar 6% meer tijd per beeld dan D en 46% meer dan A.** Dat verschil is groter dan de spreiding.
- Oorzaak, per materiaal gemeten: niet het berekende licht (lichtlaag en zonnestralen samen 2 tot 3%), maar hout. In de zithoek kost hout 36 van de 200 ms in E en 15 van de 186 ms in D: er is meer hout in beeld, en elk houten beeldpunt rekent glans en spiegeling mee.
- Op een grafische kaart weegt die spiegeling waarschijnlijk veel minder, want daar is het één textuur lezen. Dat is een verwachting. Valt de telefoonmeting tegen, dan is **spiegeling uit op mat hout** de eerste stap.
- Voor het processorwerk maakt de versie niets uit. De kosten van E zitten in beeldpunten, precies het deel dat met de scherpte meegroeit.

**Stand Hoog** (duizend driehoeken, zwaarste standpunt met alle deuren open): A 1.476, D 1.662, E 1.615. In Hoog wordt de schaduw elk vierde beeld ververst; die beelden tellen 60 tot 75% meer driehoeken. Na het sluiten van de deur gaan ook hier de aantallen exact terug.

## 2. Scherpte en kwaliteit

![Scherpte en randen](img/24-scherpte.jpg)

Beoordeeld in E, op het formaat van de gemeten telefoon (622 × 360 punten, schermscherpte 3).

| Instelling | Beeldpunten | Wat je ziet |
|---|---|---|
| 1, harde randen (Low nu) | 1× | Trapjes langs balken, roeden en stoelen; fijne lijnen kruipen bij lopen |
| 1, zachte randen | 1× | Rustig, maar wazig |
| 1,25, zacht | 1,56× | Duidelijk beter |
| **1,5, zacht** | 2,25× | **Grootste stap; tegels, borden en houtnerf worden leesbaar** |
| 1,5, hard | 2,25× | Scherper, nog steeds trapjes |
| 2, zacht | 4× | Iets scherper dan 1,5; alleen naast elkaar te zien |
| Echte schaduwen erbij | extra | In E vrijwel geen verschil: het licht is al berekend |
| Meer textuurdetail | extra geheugen | Geen winst onder scherpte 2: het scherm toont het niet |
| Rijker materiaal (reliëf, glans) op alles | per beeldpunt | Alleen zichtbaar op glazuur en metaal; daar is het al |

**60 of 120 beelden per seconde.** De gemeten telefoon haalt 119 in A en B op scherpte 1. Dat is de grens van het scherm, dus we weten niet hoeveel ruimte er over is.
Per beeld is er bij 120 beelden 8,3 ms en bij 60 beelden 16,7 ms. Scherpte 1,5 vraagt 2,25 keer zoveel beeldpunten.

**Voorstel: een stand "Midden":** scherpte 1,5, zachte randen, geen echte schaduwen, 60 beelden per seconde. Dit is een rustig verkenningsspel; een scherp en stil beeld is hier meer waard dan 120 beelden.
Dit blijft een voorstel tot de meting er is. De testversie heeft daarvoor **"Meting: beeldkwaliteit (E)"**: scherpte 1 tot 2, met en zonder zachte randen en schaduwen, met een controle op warmlopen.
Eén telefoon zegt niets over andere: het spel moet zelf terugschakelen als beelden te lang duren.

## 3. Wat je vooraf kunt berekenen

| Onderdeel | Nu | Vooraf kan | Download | Geheugen | Veranderend licht | Bewegende delen | Oordeel |
|---|---|---|---|---|---|---|---|
| Lamplicht, vuur, zon, kaatsing | **gebouwd in E** | ja | 35 KB per kamer | 4 MB | ja: lampen, vuur en zon zijn aparte kanalen die het spel mengt | nee, blijven erbuiten | **Doen** |
| Schaduw in hoeken en onder meubels | **gebouwd** | ja | zit in bovenstaande | 0 | ja | losse schaduwvlek | **Doen** |
| Weerspiegeling | **gebouwd** | ja, per kamer | 90 tot 100 KB | 0,3 MB | nee: gemaakt bij één lichtstand | nee | Doen; op glans klein genoeg dat het niet opvalt |
| Vormen | **gebouwd** | ja | 150 tot 1.270 KB per kamer | 3,4× minder | n.v.t. | deuren en laden blijven los | **Doen** |
| Vereenvoudigde vormen | deels | ja, automatisch | 10 tot 40% erbij | idem | n.v.t. | n.v.t. | **Doen**, lost ook het budgetpunt op |
| Materiaalvariatie | in hoekpunten | ja | 0 | 0 | ja | ja | **Doen**: kleur per plank en meubel is gratis |
| Texturen | bij de start getekend | ja | ongeveer 1 MB gedeeld | gelijk | ja | ja | Later: scheelt starttijd, kost download |
| Zichtbaarheid tussen kamers | bij de start | ja | klein | klein | n.v.t. | deurstand blijft invoer | Nog niet: huidige methode werkt |
| Shaders | bij de start | **nee**, een browser staat dat niet toe | – | – | – | – | Minder soorten maken (PR #140) |

## 4. Kamers later laden

De pilot kent nu ook E. Twee verbeteringen:

**Schets in plaats van blokken.** `src/studio/roomBake.ts` maakt automatisch van iedere kamer een versie van hooguit 9.000 driehoeken in één tekenopdracht, met de echte vormen en kleuren.

![Blokken, schets, kamer](img/26-laden.jpg)

| | Blokken | Schets | Kamer E |
|---|---|---|---|
| Bestand | zit in de index | **38 KB** | 888 KB |
| Op 1,6 Mbit/s | direct | 0,2 s | 4,5 s |
| Herkenbaar | nee | ja | – |

Alle schetsen komen direct na de start, de dichtstbijzijnde eerst, en blijven staan (0,2 MB per kamer). Voor twintig kamers is dat ongeveer 0,7 MB (doorgerekend). Blokken blijven alleen over als zelfs de schets er niet is.

**Vooruit laden.** De pilot kijkt waar je over 1,2 seconde bent, binnen 26 m. Voor twintig rijke kamers is dat te ruim: dan staat alles alsnog in het geheugen.
Voorstel: volgorde langs de deuren. Eerst de kamer waar je bent, dan haar buren, dan de buren daarvan zolang het geheugen het toelaat (96 MB). Geschat, niet gebouwd: **2 tot 3 dagen werk.**

**Beproefd met E** (`scripts/rooms-check.mjs`):

| Situatie | Uitkomst |
|---|---|
| Aanlopen vanaf de laan | Kamer en bibliotheek klaar vóór de deur; nul beelden met een ontbrekende kamer |
| Deuren onverwacht open, heen en weer rennen | Nul gaten, nul keer opnieuw geladen |
| Van buiten door de ramen kijken | Kamers staan er |
| Spel openen in de kamer of de bibliotheek | Staat er bij het eerste beeld |
| Zes keer weg en terug | Geheugen exact gelijk na de eerste en de zesde keer (0 en 11,7 MB) |
| Trage lijn, 1,6 Mbit/s | Eerst de schets, dan de kamer; het spel loopt door |
| Mislukt verzoek | Nieuwe poging, kamer compleet |
| Bestand ontbreekt helemaal | Spel start en speelt door met de schets |

**Zwak punt:** op het moment dat een kamer binnenkomt, duurt één beeld 0,4 tot 1,1 seconde op deze renderer. Dat is de grootste hapering tijdens het lopen. Op een telefoon is dat nog niet gemeten; de testversie heeft er een meting voor.
**Wat altijd geladen blijft:** muren, vloer, deuren, botsingen, spelvoorwerpen, materialen en schetsen. **Wat weg mag:** alleen de aankleding van de kamer.

## 5. Technieken tegen elkaar

| Techniek | Oordeel | Reden |
|---|---|---|
| Parametrische families (gebint, stoel, kast, paneel) | **Kern** | Eén generator, elke kamer andere maten; geen handwerk in Blender |
| Vooraf samengevoegd per kamer en materiaal | **Kern** | Weinig tekenopdrachten; E blijft binnen 3 van D |
| Berekend licht per kamer | **Kern** | Meeste beeld per milliseconde |
| Kamerbestanden met schets | **Kern** | Geheugen begrensd, start korter |
| Automatische vereenvoudiging | **Uitbreiden** | Nu alleen bij losse meubels |
| Gedeelde materialen en atlassen | Houden | Nieuwe kamer kost geen nieuwe shader |
| Herhaling van één vorm (instancing) | Alleen buiten | In kamers is samenvoegen goedkoper |
| Frustum, deuren, ramen | Houden | Werkt, ook met bewegende deuren |
| Occlusie via de grafische kaart | **Niet** | Loopt een beeld achter en hapert op telefoons |
| Vereenvoudiging op fout in beeldpunten | Later, voor buiten | Binnen zijn afstanden te klein |
| Realtime globale belichting, SSAO, bloom | **Niet** | Kosten per beeldpunt, juist wat scherpte 1,5 nodig heeft |

**Opnieuw geopend:** daglicht vooraf berekenen. Eerder afgewezen, omdat het licht verandert. De zon draait in dit spel niet, hij zakt alleen. Twee standen zijn dus genoeg.

## 6. Klimop en voorhagen: 67 MB

De grootste post staat buiten: klimop 39,9 MB en voorhagen 27,4 MB. Dat is bijna evenveel als het hele interieur (71,1 MB).

1. Dezelfde compacte opslag als de kamers: 67 → ongeveer 20 MB (doorgerekend met de gemeten factor 3,4). **Eerste stap, 1 à 2 dagen, geen zichtbaar verschil.**
2. Daarna herhaling van bladgroepen in plaats van losse bladeren.
3. Ontwerp van de natuur blijft zoals het is.

## 7. Kosten, uit elkaar gehouden

| | Eénmalig | Per extra kamer | Basis |
|---|---|---|---|
| **Ontwikkeling** | Laden langs deuren, automatische vereenvoudiging, stand Midden: 1 tot 2 weken | 2 tot 4 dagen, waarvan de helft kijken en bijstellen | geschat |
| **Bouwtijd** | – | 1 tot 2 minuten rekenen: vormen, licht, schets | gemeten bij E |
| **Download** | 1,1 MB gedeeld | 0,3 tot 1,3 MB, waarvan 38 KB meteen | gemeten bij 4 versies |
| **Geheugen** | 90 MB texturen, gedeeld | 8 MB als hij geladen is, 0,2 MB als hij weg is | gemeten; meer kamers doorgerekend |
| **Tijdens het spelen** | – | alleen wat je ziet; vloer en muren tellen altijd mee | gemeten |
| **Starttijd** | – | vooraf: +1,5 s hier; later laden: ongeveer +0,1 s | eerste gemeten bij B+, tweede doorgerekend |

**Risico's:** licht en vormen moeten samen opnieuw gemaakt worden (een test waarschuwt). Een andere indeling vraagt nieuwe bereikbaarheidscontrole.
Twintig kamers met dezelfde onderdelen worden inwisselbaar, dus elke kamer heeft een eigen idee nodig. Telefoonprestaties van E zijn onbekend.

## 8. Voorgestelde werkwijze per kamer

1. **Idee in één zin** en drie indelingen in grijs, op echte schaal. Jij kiest.
2. Constructie en families met de maten van de kamer. Controle van bereikbaarheid.
3. Palet uit de [gids](VIS-03B-art-direction-guide.md): één hoofdkleur.
4. Voorwerpen, met hooguit drie nieuwe modellen per kamer.
5. Licht, vormen en schets berekenen met één opdracht.
6. Beelden op vaste plekken, vier lichtfasen, deurtelling, speltests.
7. Jij beoordeelt in de testversie. Pas dan naar productie, als eigen PR.
