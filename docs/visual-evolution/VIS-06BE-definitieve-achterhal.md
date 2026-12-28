# VIS-06B t/m VIS-06E: de definitieve achterhal en overloop

**Stand 28 december 2026.** Gebouwd in de testversie. Niets samengevoegd, niets in het gewone spel. Vergelijken: [Achterhal en overloop, definitief](https://claude.ai/artifact/5WstnAmWMcEMgovQ19r8JT). Rondlopen: [testversie](https://claude.ai/artifact/XMr7dPWSdKtPHV3h9yfsYK), die begint nu in deze versie.

## 1. Twee ideeën

| Ruimte | Idee | Gevolg |
|---|---|---|
| **Achterhal** | De weg van het huis naar de tuin | Gebakken plavuizen, balkjes in de looprichting, saliegroene panelen, wit houtwerk, een wand van glas |
| **Overloop** | Waar het klimmen ophoudt | Eén eiken balk, linnen panelen, een loper van de trap naar het raam, daar de enige stoel |

De hal blijft herkenbaar in de panelen, de lijsten en de lampen. Eik, dennengroen en hardsteen houden bij de doorgang op.

## 2. Waar ik van je keuze ben afgeweken

Je koos de balken en betimmering van A. Letterlijk doorgezet werd de achterhal een tweede hoofdhal, wat ingaat tegen "samenhang én eigen karakter". Daarom:

| | Studie | Definitief |
|---|---|---|
| Balken beneden | Zwaar eiken, twee richtingen | Dun en gekalkt, één richting |
| Kleur | Groen van de hal | Salie beneden, linnen boven |
| Vloer beneden | Hardsteen loopt door | Gebakken plavuizen |

Verder: glazen deur wit en slanker, stoel bij het raam, tuinspullen in plaats van laarzen en lantaarn. De voorkeursstudie en A, B en C zijn ongewijzigd bewaard en in de testversie te kiezen.

## 3. Licht en materiaal

- **Eigen lichtberekening** voor beide ruimtes, vier momenten van de dag. Het grootste gebrek van de studie, een bijna zwarte overloopvloer 's avonds, is weg.
- **Eerste versie was overdag te vlak.** Het licht kwam overal even hard. Nu komt het zichtbaar uit het glas, de nis en de brede doorgang; lampen doen overdag minder.
- **De nis had de oude gele muurkleur.** Iets getemperd in het licht; de verf zelf hoort bij het oude huis en is niet aangeraakt.
- Geen extra lampen in het rekenwerk van het spel: het licht zit in de shader.

## 4. Kunst

| Werk | Plek | Artistiek | Herkomst | Gebruiksrechten |
|---|---|---|---|---|
| Berkenstudie FLW-D2-021 | Naast de glazen deur | **Goedgekeurd door jou** | Kenmerk in het bestand noemt een beeldgenerator; handtekening niet gecontroleerd | **Open** |
| Vier seizoenen FLW-D2-038 | Langs de trap in de hal | **Goedgekeurd door jou** | Zie [register](../reference/flw/MANIFEST.md) | **Open** |

Goedgekeurd als beeld is niet hetzelfde als vrij voor publicatie. Dat laatste kan alleen jij verklaren.

## 5. Kritische beoordeling

**Sterk**
1. De zichtlijn vanaf de voordeur eindigt in gras. Dit verandert het huis, de rest is aankleding.
2. Drie ruimtes op rij hebben nu elk een eigen vloer, houtkleur en licht.
3. Boven is er een bestemming.

**Zwak**
| | Wat | Wat ik ermee doe |
|---|---|---|
| 1 | **Achter het glas staat een kale kamer** met gele muren en een bruine zoldering | Alleen op te lossen in die kamer zelf. Hoofdstuk 7 |
| 2 | **De overloop is erg groot:** tien bij zeven meter, veel lege vloer | Bewust. Meer meubels maken er een tweede woonkamer van. Loop erdoor en zeg of het te leeg voelt |
| 3 | Wand in de nis geler dan op de overloop | Hoort bij de verf van de aangrenzende kamer |
| 4 | Gele kastplaat naast de kelderdeur | Puzzelonderdeel, niet aangeraakt |
| 5 | Wandlamp bij de badkamer 's avonds fel | Klein; mee te nemen in een volgende lichtronde |

Per beeld is dit een duidelijke stap ten opzichte van het huidige spel. Ten opzichte van de voorkeursstudie is het een verfijning, geen sprong: de grote winst zat al in de twee openingen.

## 6. Gecontroleerd

| Wat | Uitkomst |
|---|---|
| Hele spel van slot tot eindbrief | 62 stappen, alle 31 aanwijzingen gezien |
| Looproutes | Hal 76/76, nieuwe ruimtes 216/216, en 517 plekken in 16 richtingen zonder vast te lopen |
| Bestaande opslag hervatten | 24/24 plekken |
| Glazen deur dicht | Houdt je tegen |
| Voorwerpen die zweven of in elkaar staan | 885 onderdelen bekeken, 0 fouten |
| Bestaande versies na de lichtwijziging | 60 beelden voor en na: 59 exact gelijk, één verschilt in 2 beeldpunten met de kleinst mogelijke stap |
| Familie-editie, stand Hoog | Start, bewaart apart, bevat geen bongs of bijbehorende geluiden |
| Kamers laden en vrijgeven onderweg | 9 van 9 situaties: traag net, mislukte en ontbrekende bestanden, acht keer weg en terug zonder groei |
| Alle unittests, typecontrole | 689 geslaagd, geen fouten |

**Fout gevonden en hersteld.** Op stand Hoog bleef het schilderij van het landhuis soms zwart als je van beneden naar de overloop liep. Twee besparingen zaten elkaar in de weg: weglaten wat achter een muur staat, en materialen vooraf klaarzetten. Beide zitten alleen in de testversies, niet in het gewone spel. Een nieuwe test faalt zonder de reparatie.

**Kosten, stand Laag** (budget 750.000 driehoeken, 150 tekenopdrachten)

| | Huidige hal, oude achterhal | Voorkeursstudie | Definitief |
|---|---|---|---|
| Zwaarste beeld, alle deuren open | 575k / 139 | 601k / 143 | **620k / 143** |
| Deuren dicht, zwaarste van de 16 plekken | 497k / 103 | 518k / 102 | 525k / 101 (elders tot 106) |
| Vormen in geheugen | 129,9 MB | 132,2 | **131,9** |
| Platen in geheugen | 105,1 MB | 107,9 | 107,9 |

Geteld in software. Over snelheid op een telefoon zegt dit niets; zie [PERF-01](PERF-01-telefoonmeting.md).

**Proef: de biljartkamer zo vol als de woonkamer.** 200.000 driehoeken extra, gemaakt van bestaande onderdelen; geen ontwerp.

| Beeld | Uitkomst |
|---|---|
| In de kamer, elke richting | Past: 662k / 111 |
| Vanaf de voordeur, alle deuren open | **741k / 165: vijftien opdrachten te veel** |
| Zelfde beeld, halve vulling | 681k / 157: nog steeds te veel |

Het tekort zit dus in tekenopdrachten, niet in driehoeken. **Werkgrens voor die kamer: 200.000 driehoeken, en zeven extra opdrachten op de as.** Haalbaar door materialen te hergebruiken die in de hal al getekend worden.

De werkwaarden uit VIS-05G voor een volgende kamer (400.000 driehoeken en 75 opdrachten in de kamer) blijven gelden. Voor kamers die je vanaf de hal ziet, is de grens op de as de strengste.

## 7. Volgende kamer: de biljartkamer

| | Biljartkamer | Eetkamer en keuken | Bibliotheek |
|---|---|---|---|
| Winst | Maakt je beste zichtlijn en de achterhal af | **Grootst:** open naar de hal, nu zwaar en vlak | Grootste blikvanger van het huis |
| Werk | **Klein:** bijna alles bestaat al | Groot: nieuwe familie van kasten, werkblad en tegel | Zeer groot: twee verdiepingen, boeken |
| Risico voor puzzels | Laag: één paneel, twee voorbeelden | Middel: serveerplan en doorgeefluik | Hoog |
| Nu storend | **Ja, door de nieuwe glazen deur** | Ja, al langer | Nee |

**Dit wijkt af van mijn eerdere volgorde**, waarin eetkamer en keuken als tweede stonden. De reden is nieuw: de glazen deur heeft de biljartkamer in beeld gebracht, en dat gat heb ik zelf gemaakt. Mijn voorstel is een kleine, begrensde ronde voor de biljartkamer, en **daarna meteen eetkamer en keuken**. Wil je maar één kamer doen, kies dan die laatste: daar zit meer.

**De verrassing:** de biljarttafel staat daar niet meer. Hij is in een eerdere ronde naar de voorgalerij boven verhuisd, met de ballen. Beneden bleven de keuen, het paneel met de voorbeelden, een stoel en een lamp.

| | Voor | Tegen |
|---|---|---|
| **Tafel blijft boven** (mijn voorkeur) | Zichtlijn en loop naar de tuin blijven vrij; geen verhuizing van een puzzelspoor | De kamer heeft een nieuw middelpunt nodig: tuin- en spelkamer |
| Tafel terug naar beneden | De naam klopt weer, meteen een blikvanger | 3,5 meter tafel in een kamer met een doorgaande looplijn; keuruimte wordt krap |

Dit is jouw keuze: ze bepaalt wat de kamer ís.

## 8. Naspelen

`scripts/vis-06-studie.mjs` (beelden) · `scripts/vis-06-loop.mjs` (lopen) · `scripts/vis-05-hal-doorloop.mjs V6D` (hele spel) · `V6=2 scripts/vis-05-hal-cost.mjs V6D` (kosten) · `scripts/vis-06-proefkamer.mjs` (belastingproef) · `scripts/believe.mjs V6D`. Ontwerp: `src/studio/backFinal.ts`; licht: `src/studio/hallLight.ts` en `src/world/lightField.ts`.
