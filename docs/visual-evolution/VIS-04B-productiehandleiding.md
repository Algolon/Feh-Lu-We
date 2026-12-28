# Productiehandleiding: hoe we een kamer maken

Alles wat VIS-01 tot en met VIS-04B heeft opgeleverd, zodat een volgende sessie niets opnieuw hoeft uit te zoeken. **Lees eerst dit, dan de [Art Direction Guide](VIS-03B-art-direction-guide.md), dan pas de losse verslagen.**

- **Statussen gelden voor de techniek, niet voor uitrol.** Niets hiervan staat aan in het gewone spel. Uitrol is altijd een besluit van de eigenaar.
- Cijfers zijn van stand Laag, zonder videokaart. Aantallen en bytes zijn exact; van geen enkele techniek is de snelheid op een telefoon bewezen.
- "Automatisch" betekent: één opdracht, geen handwerk in een 3D-programma.

## 1. Overzicht

| Status | Technieken |
|---|---|
| **1. Bewezen, direct herbruikbaar** | Parametrische families · smederij · vereenvoudigen vooraf · stofsimulatie vooraf · materiaalbibliotheek · gedeelde texturen · procedurele planten · vooraf berekend licht · weerspiegeling · geloofwaardigheidscontrole · beeldcontrole · standaardbenchmark |
| **2. Geschikt voor een proef in productie** | Achter muren weglaten · compacte opslag · shadervoorbereiding · kamers los laden · strengere laadcontroles |
| **3. Experimenteel** | Vooruit laden langs deuren · eenvoudige vorm "gezien vanuit de buurkamer" · stand Midden · aanpassende kwaliteit · kleinere stoffenplaat voor zwakke telefoons |
| **4. Afgewezen of verouderd** | Zie hoofdstuk 5 |

**Status 1 betekent:** in twee of meer varianten gebruikt, automatisch te maken, met een controle die fouten vindt, en binnen budget. **Status 2:** werkt en is getest, maar grijpt in op het hele spel of wacht op een telefoonmeting.

## 2. Bewezen en direct herbruikbaar

### 2.1 Parametrische families
| | |
|---|---|
| Doet | Maakt meubels en bouwdelen uit maten: gebint, stoel, bank, kast, paneel, profiel, gedraaid werk, kussen. Eén getal in millimeters bepaalt de dichtheid |
| Voor | Alles met een herhaalbare vorm. Niet voor beeldhouwwerk |
| Zo | `src/studio/families.ts`, `heerdParts.ts`, `heerdPlusParts.ts`, `sculpt.ts`. Nieuwe kamer = andere maten |
| Automatisch | Naden, normalen, afrondingen, afstandsversies |
| Ontwerpkeuze | Verhouding, profiel, houtsoort, slijtage, plaats. **Hooguit drie nieuwe modellen per kamer** |
| Kosten | Stoel 3.000 tot 5.000 driehoeken, trappaal 2.000 tot 3.000. Boven 5.000 wordt een stoel niet beter |
| Grens | Kamers gaan op elkaar lijken als alleen de maten veranderen. Elke kamer heeft een eigen idee nodig |
| Controle | `vis-02f-room.test.ts`, `believe` |
| Hangt af van | Niets |

### 2.2 De smederij
| | |
|---|---|
| Doet | Neemt een parametrische bron op volle dichtheid en maakt er een licht model van |
| Voor | Zachte en gesneden vormen: leunstoel, bank, trappaal |
| Zo | `node scripts/assets/forge-room.mjs`, ongeveer een halve minuut, naar `forged.bin` |
| Automatisch | Alles na de bron |
| Ontwerpkeuze | De bronvorm |
| Kosten | 60% minder driehoeken bij 1 tot 6 punten verlies; ongeveer 40 KB per stuk in twee afstandsversies |
| Grens | Onder 2.000 (paal) of 3.000 (stoel) driehoeken zakt de kwaliteit snel |
| Controle | `scripts/assets/compare.mjs` |
| Hangt af van | 2.1, 2.3 |

### 2.3 Vereenvoudigen vooraf
| | |
|---|---|
| Doet | Haalt driehoeken weg met een foutgrens in millimeters (meshoptimizer, zat al in het project) |
| Voor | Elk vooraf gemaakt model, en het verre niveau van een kamer |
| Zo | Onderdeel van 2.2, 2.4 en de kamerbestanden. Grens 0,8 mm dichtbij |
| Ontwerpkeuze | Geen, behalve kijken. **Geef schaduw in de hoekpunten een zwaar gewicht**, anders ontstaan donkere scherven |
| Kosten | Alleen bouwtijd |
| Grens | Dunne en gekruiste vormen (franje, blad) gaan eerder stuk |
| Controle | Beeldcontrole op 1, 3 en 5 meter |
| Hangt af van | Niets |

### 2.4 Stofsimulatie vooraf
| | |
|---|---|
| Doet | Laat doek echt vallen: kussens met een indruk, een deken over een leuning, gordijnen aan ringen. Het resultaat is een gewone vorm |
| Voor | Alles wat hangt, ligt of is ingezeten |
| Zo | `soft.mjs` en `curtains.mjs`. Ongeveer tien seconden per stuk |
| Automatisch | Plooien, gewicht, contact met vloer en meubel, twee versies |
| Ontwerpkeuze | Breedte en stugheid van de stof, hoogte van de rail, hoeveel hij op de vloer rust, open of half dicht. **Hang vier verschillende panelen, geen kopieën** |
| Kosten | Kussen 400 tot 900 driehoeken, deken 4.100, gordijnpaneel 1.250 (ver: 300). Tijdens het spelen niets |
| Grens | Stil beeld. Een andere processor kan minieme verschillen geven, dus de bestanden in de repository zijn de bron |
| Controle | `vis-04b-curtains.test.ts`, `believe` |
| Hangt af van | 2.3, 2.5 |

### 2.5 Materiaalbibliotheek en gedeelde texturen
| | |
|---|---|
| Doet | Eén plaat met acht lagen voor alles wat zacht is (linnen, wol, leer, fluweel, blad), plus één laag voor een geweven motief, hout als gezaagd hout, natuursteen, en één plaat met de geschilderde en gedrukte dingen |
| Voor | Elke kamer. **Eerste vraag bij iets nieuws: welke bestaande laag?** |
| Zo | `fabric.ts` + `fabricGen.ts`, `wood.ts`, `stone.ts`, `response.ts`, `heerdArt.ts`. Bouwen met `scripts/assets/fabric.mjs` |
| Automatisch | De platen worden gerekend, niet gefotografeerd. Geen externe bronnen |
| Ontwerpkeuze | Kleur per onderdeel (gratis, zit in het hoekpunt), motief van een geweven laag |
| Kosten | Eenmalig 0,26 MB download en 2,7 MB geheugen. Extra laag 0,3 MB. Nieuwe kleur 0 |
| Grens | Reliëf komt uit hoogte, geen aparte reliëftextuur. Op 256 punten zie je binnen een halve meter de korrel |
| Controle | `vis-04-assets.mjs` op 0,5 tot 2 m, `vis-04-cost.mjs` |
| Hangt af van | Niets |

### 2.6 Procedurele planten
| | |
|---|---|
| Doet | Laat elke soort groeien volgens een eigen regel: kamerlinde, varen, aspidistra, droogbloemen |
| Zo | `src/studio/botany.ts` |
| Ontwerpkeuze | Soort, pot, plek. Past de soort bij het licht op die plek? |
| Kosten | 1.600 (aspidistra) tot 4.900 (kamerlinde). **Duurste onderdeel per stuk:** hooguit drie grote planten per kamer |
| Grens | Blad is echte vorm, geen doorzichtige kaart. Dubbel getekende beeldpunten zijn niet gemeten op een videokaart |
| Controle | `believe` (blad door meubel), loopruimte |
| Hangt af van | 2.5 |

### 2.7 Vooraf berekend licht
| | |
|---|---|
| Doet | Berekent lamplicht, vuur, zon, daglicht en zachte schaduw vooraf, in losse kanalen die het spel mengt |
| Voor | **Elke kamer. Dit is de grootste winst per milliseconde** |
| Zo | `lampmap.ts`, `daymap.ts`, `node scripts/assets/pack.mjs … lamps`, ongeveer een minuut |
| Automatisch | Schaduw onder meubels, kaatsing, lichtkegels |
| Ontwerpkeuze | Waar de lampen staan, wat donker blijft |
| Kosten | 35 KB download, 4 MB geheugen en 1 tekenopdracht per kamer |
| Grens | **Verplaats je een meubel, dan moet het licht opnieuw.** Een test waarschuwt. Bewegende delen zitten er niet in |
| Controle | `room-files.test.ts`, vier lichtfasen bekijken |
| Hangt af van | Definitieve indeling |

### 2.8 Weerspiegeling
| | |
|---|---|
| Doet | Eén panorama per kamer, vooraf gemaakt, voor glazuur, metaal en gelakt hout |
| Zo | `ambitious.ts`; op Laag uit een bestand van ongeveer 90 KB |
| Kosten | 0,3 MB geheugen. Scheelt 4,7 s start tegenover zelf maken |
| Grens | Gemaakt bij één lichtstand. **Niet op grote vlakke vloeren** en bij voorkeur niet op mat hout: dat was de duurste post in de rekentijd |
| Hangt af van | 2.7 |

### 2.9 Geloofwaardigheidscontrole
| | |
|---|---|
| Doet | Zoekt voorwerpen die in elkaar steken, zweven of zouden omvallen |
| Zo | `node scripts/believe.mjs LGB`, stopt met een foutcode |
| Automatisch | Alles. Echte verbindingen staan op een lijst met reden |
| Kosten | Alleen bouwtijd |
| Grens | Kent alleen de woonkamer. Voor een andere kamer moeten ruimte en constructiedelen worden aangewezen; een halve dag. Hij ziet geen lelijk, wel onmogelijk |
| Controle | `tests/believe.test.ts` met expres foute opstellingen |

### 2.10 Beeldcontrole en benchmark
| | |
|---|---|
| Doet | `occlusion-check.mjs` vergelijkt beelden punt voor punt; `vis-04-assets.mjs` maakt vaste standpunten; [`bench.mjs`](VIS-04B-benchmark.md) telt |
| Automatisch | Vergelijken en tellen. **Of het mooier is, beoordeelt een mens** |
| Grens | Alleen vergelijken binnen dezelfde renderer |

## 3. Geschikt voor een proef in productie

| | Achter muren weglaten | Compacte opslag | Shadervoorbereiding | Kamers los laden |
|---|---|---|---|---|
| Doet | Tekent niet wat geheel achter een muur, vloer of dichte deur ligt | Zelfde vormen in een derde van het geheugen | Bereidt materialen voor voordat je ze ziet | Kamer komt uit een bestand als je in de buurt komt |
| Bestand | `occlusion.ts` | `compact.ts` | `firstDraws.ts` | `roomFiles.ts`, `scripts/assets/rooms.mjs` |
| Winst | 882k / 209 → 548k / 124 | 237 → 67 MB vormen | Omdraaien na start: 1,6 → 0 tot 0,2 s hapering | Ongeveer 16 MB minder ver weg |
| Prijs | 0,8 tot 1,2 ms rekenwerk per beeld, 10,8 MB, 0,4 s start | 0,2 tot 0,5 s start | Losse beelden tot tweemaal zo lang als je van ver komt aanlopen | Opnieuw bakken na elke wijziging, ongeveer een minuut |
| Ontwerpkeuze | Geen | Geen | Geen | Wat in de kamer hoort en wat altijd geladen blijft |
| Grens | Kan nadeel geven bij trage processor en snelle videokaart | Alleen vaste vormen | Eerste deur tijdens rennen hapert nog | 1,5 MB per bestand; woonkamer is vol |
| Controle | `occlusion-check.mjs`, 0 verschil, ook met `OUTSIDE=1` en `WALK=1` | Beeldcontrole | `hitch-scenarios.mjs` | `rooms-check.mjs`, negen situaties |
| Hangt af van | Niets | Niets | Niets; werkt beter met PR #140 | 2 en 3 zijn handig, niet nodig |
| Telefoon nodig? | **Ja** | Nee | **Ja** | **Ja** (hapering) |

Strengere laadcontroles (`rooms-check.mjs` met `PROVE=1`) horen bij kamers los laden. Ze bewijzen met vijf nagebootste fouten dat ze echt iets vinden.

## 4. Experimenteel

| | Idee | Eerst nodig |
|---|---|---|
| Vooruit laden langs deuren | Buurkamers eerst, in plaats van alles binnen 26 meter. Pas zinvol vanaf een kamer of vijf | Drie kamers als bestand |
| Vorm vanuit de buurkamer | Eenvoudiger versie zolang je niet in de kamer bent. Grootste reserve in driehoeken | Hal af, dan meten |
| Stand Midden, aanpassende kwaliteit | Zie [mobiel advies](VIS-04B-mobiel-advies.md) | Telefoonmeting en akkoord |
| Kleinere stoffenplaat | 128 punten voor zwakke telefoons, scheelt 2 MB | Een telefoon die het nodig heeft |

## 5. Afgewezen of verouderd

| Techniek | Waarom |
|---|---|
| Reliëftexturen uit een zwaar model (normal maps) | Hooguit 3 punten winst, 245 tot 280 KB per stuk |
| Modellen als GLB met een loader | Zelfde vorm, extra code. Eigen bestand is kleiner |
| Handwerk in Blender | Niet herhaalbaar; afgesproken om niet te doen |
| Doorzichtige bladkaarten | Extra tekenopdracht, 30% leeg vlak |
| Eén model herhaald tekenen, binnen | Samenvoegen per materiaal is zuiniger. Buiten blijft het wel |
| Detailtextuur over een grove | Extra leesactie, geen zichtbare winst vanaf een meter |
| Stofsimulatie tijdens het spelen | Rekentijd voor iets wat stil hangt |
| Weglaten via de videokaart | Loopt een beeld achter en hapert op telefoons |
| Omgevingsschaduw, gloed en globale belichting per beeld | Duur per beeldpunt; dat hebben we nodig voor scherpte |
| Generatoren stukje bij beetje tijdens het spelen | Groot en breekbaar rekenwerk; bestanden zijn beter |
| Eén textuur per voorwerp | Kost tekenopdracht en geheugen; gebruik een plaat |
| BOSLUST in de nieuwe stijl | Afgewezen door de eigenaar |
| Tellingen uit VIS-03D, 03G en 04A | Verouderd; gebruik de [benchmark](VIS-04B-benchmark.md) |

## 6. Voorgestelde vaste werkwijze

| Stap | Wat | Poort |
|---|---|---|
| 1 | Audit van de kamer: eerste indruk, bouw, licht, spelfuncties, zichtlijnen | – |
| 2 | Drie richtingen, elk één zin, als schets in de echte ruimte | **Eigenaar kiest** |
| 3 | Ruimte en constructie uit families, botsingen en routes kloppen | Loopruimte, opslag, speltest |
| 4 | Materialen uit de bibliotheek, hooguit drie nieuwe modellen | Geen nieuw programma zonder reden |
| 5 | Stoffering laten vallen, planten laten groeien | `believe` zonder vondsten |
| 6 | **Indeling vast**, dan licht en weerspiegeling | Vier lichtfasen |
| 7 | Kamerbestand maken | Onder 1,2 MB, met test |
| 8 | Benchmark, beeldcontrole, speltests | Binnen 750k / 150 |
| 9 | Eigenaar loopt erdoor en meet op de telefoon | **Eigenaar akkoord** |
| 10 | Eén PR per kamer, uit achter een vlag | Aparte toestemming voor uitrol |

**Geschat werk (menselijke planning uit VIS-04B, niet nagemeten):** 2 tot 4 dagen per kamer als de families bestaan; de hal eerder 5 tot 8, omdat de trap het spel raakt.

**Bijgesteld na de hal (VIS-05B t/m E), de tweede kamer**
- **Stap 3 hoort ook: één verzameling per materiaal voor de hele kamer.** Dat scheelde in de hal 6 tekenopdrachten in het zwaarste beeld zonder dat er iets uit beeld ging. Achteraf doen kost een extra ronde controles.
- **Stap 4: twee materiaalstudies, niet drie.** Op beeld valt de keuze snel.
- **Stap 6: bereken het licht pas als de meubels vaststaan,** en neem vaste lampen mee. Het spel laat maar drie lampen tegelijk echt schijnen.
- **Raakt de kamer een looproute of trap, plan dan eerst het verhuizen van opgeslagen posities.** Voorbeeld: `src/world/hallPlan.ts`, met de looptest in `scripts/vis-05-hal-loop.mjs`.
- Eerlijke beelden: laat de camera eerst binnenkomen en ga dan pas naar de plek. Anders branden per versie andere lampen.

**Bijgesteld na de verfijning van de hal (VIS-05F)**
- **Bundelen in één keer goed:** `src/world/tight.ts` voegt samen wat hetzelfde materiaal heeft, laat lege verzamelingen weg en tekent wat achter muren ligt niet. Winst in de hal 7 tot 14 tekenopdrachten per beeld, zonder zichtbaar verschil. Zet het aan zodra de kamer staat.
- **Een vaste lamp krijgt berekend licht dat aan zijn schakelaar hangt.** De drie bewegende lampen blijven voor wat je draagt of aansteekt. Zo brandt er nooit een lamp die niets verlicht.
- **Klopt een vorm niet, probeer dan eerst voeg, tint en schaduw.** Bij de stenen treden maakte een andere vorm het juist slechter. Eén doorlopend element, de loper, deed het meeste.
- **Kijk ook door de deur naar de kamer ernaast.** De witte vlekken in de woonkamer waren alleen vanuit de hal te zien en zijn in VIS-05 gemist.
- **Vergelijk punt voor punt** met `scripts/vis-05f-same.mjs` als een wijziging het beeld niet mag veranderen.

**Valkuilen die al een keer tijd kostten**
- Een vlak dat precies van opzij wordt gezien, kan een ongeldige kleur geven. Eén zo'n punt verspreidt zich via een spiegelbeeld over een hele vloer. In het lichtveld is dat nu afgevangen; een nieuwe shader moet het ook doen.
- Kamerbestanden en pakketten horen bij de broncode. Wijzig je iets in `src/world` of `src/studio`, maak ze dan opnieuw, met de volledige lijst varianten.
- Het eerste beeld na een sprong telt voorbereiding mee. Neem het tweede.
- Laat een meting vastleggen wat er echt stond. Een knop die altijd E+ mat, viel pas in deze ronde op.
- Een gordijn dat klopt, kan door de kist ernaast steken. Draai `believe` na elke verschuiving.

## 7. Voorstel: volgorde van de overige kamers

> **Bijgewerkt op 28 december.** Rij 1 is gebouwd in de testversie. Voorstel nu: eerst een kleine ronde voor de biljartkamer, die door de nieuwe glazen deur in beeld staat, daarna eetkamer en keuken. Zie [VIS-06](VIS-06BE-definitieve-achterhal.md), hoofdstuk 7.

Nog niet begonnen; dit is een voorstel. Woonkamer, eetkamer, keuken en achterhal staan via een open doorgang met de hal in verbinding, dus zonder deur ertussen. Daar valt het verschil met de nieuwe stijl het eerst op.

| # | Kamer | Zichtlijn | Deelt | Hangt af van | Verhaal en spel | Beeldwinst |
|---|---|---|---|---|---|---|
| 1 | **Achterhal en overloop** | Eindpunt van de as uit de voordeur; oud plafond grenst aan de hal | Alles uit de hal | Niets nieuws | Kelderdeur moet verzegeld en leesbaar blijven | Middel, voor weinig werk |
| 2 | **Eetkamer en keuken**, één ontwerp, twee opleveringen | Beide open naar de hal en naar elkaar | Tafel, stoelen, gordijn, vloer, balken | Nieuwe familie: kasten, werkblad, tegel | Serveerplan en doorgeefluik in de keuken horen bij puzzel A | **Groot**: nu het zwaarst en vlakst |
| 3 | **Bibliotheek** | Via deuren van woonkamer en achterhal | Eik, kunst, leren stoel, lampen | Eenvoudige vorm voor "gezien vanuit de buurkamer"; twee verdiepingen; veel boeken | Sterkste kamer van het huis | **Groot**, hoogste risico |
| 4 | **Studeerkamer** | Alleen boven | Bibliotheek op kleine schaal | Bibliotheek | Hoort bij de eerste puzzelstappen | Middel |
| 5 | **Slaapkamers en badkamer** | Achter deuren | Gordijn, kast, stof | Nieuwe familie: bed en linnengoed | Weinig | Middel, goed in serie te maken |
| 6 | **Serre en biljart** | Van buiten zichtbaar | Planten | Glas en water | Serre is puzzelplek | Middel tot groot |
| 7 | **Kelder en dienstvertrekken** | Geen | Steen | Eigen lichtplan | Hier horen de oude sporen | Klein, sfeer groot |

**Waarom niet eerst de bibliotheek, de mooiste kamer?** Omdat hij twee dingen nodig heeft die nog nooit zijn gemaakt. Achter een open deur kost hij nu al 114k driehoeken. De achterhal test eerst of de werkwijze ook snel is als er niets nieuws nodig is. Kost die kamer meer dan de helft van de hal, dan klopt deze volgorde niet en moet de werkwijze eerst beter.

**Buiten deze lijst:** het voorplein. Dat is de eerste indruk en blijft een grote lege vlakte.
