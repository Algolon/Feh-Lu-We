# VIS-03G: technische consolidatie

Variant E+ zelf is niet veranderd, D en E ook niet: hun kamerbestanden zijn byte voor byte gelijk. Alles hieronder staat aan in de testversie en **uit in het spel**. Niets is samengevoegd of uitgerold.

**Kort:** E+ past nu in het budget van stand Laag, zonder zichtbaar verschil. De vaste vormen gebruiken 72% minder geheugen. Haperingen bij het starten zijn grotendeels weg.
Wat ontbreekt is een meting van E+ op een telefoon. Tot die er is, is E+ technisch klaar om getest te worden, niet om uit te rollen.

## 1. Renderbudget

Budget in Laag: 750.000 driehoeken en 150 tekenopdrachten. Het budget is niet aangepast.

| E+, stand Laag | Eerst | Nu | Beelden boven budget |
|---|---|---|---|
| 24 vaste standpunten, drie deurstanden | 882.000 / 209 | **548.000 / 116** | 0 |
| 252 willekeurige plekken in 19 kamers, drie deurstanden | 882.000 / 209 | **548.000 / 124** | 0 |
| Wandeling met draaiende deuren en kamers uit een bestand (187 beelden) | 965.000 / 229 | **594.000 / 145** | 0 |
| Buiten en serre: 104 blikken rond het huis, drie deurstanden (312 beelden) | 908.000 / 248 | **606.000 / 159** | **1** |
| Wandeling van het voorplein door de voordeur en om het huis (91 beelden) | 925.000 / 218 | **561.000 / 136** | 0 |

Het ene beeld boven budget: vanuit de noordwesthoek van de tuin met **elke** binnen- en buitendeur tegelijk open. In een gewoon spel kom je daar niet snel; ik heb het niet weggepoetst.

Elk beeld is met en zonder de ingreep getekend en punt voor punt vergeleken: **geen verschil**, op haarscheurtjes na. Dat zijn losse punten waar eerder iets door een kier in een muur scheen; per punt nagerekend dat daar een muur hoort.

**Let op de marge.** Aan driehoeken is er 144.000 over, aan tekenopdrachten binnen 5 en buiten geen.

**Twee vondsten bij de laatste controle:**
- Ik had alleen binnen gemeten. Ook buiten ging E+ over het budget, en **het huidige spel doet dat ook**: in 31 van 176 blikken rond het huis meer dan 150 opdrachten (hoogste 824.000 / 178 en 677.000 / 214). Dezelfde techniek lost het op.
- Een kamer die net in beeld kwam, werd nog hooguit zeven beelden volledig getekend (677.000 / 186 in de voordeur). Nu meteen goed: 420.000 / 129.

**Stand Hoog** heeft geen vastgesteld budget. Daar daalt het zwaarste beeld van 882.000 / 377 naar 750.000 / 208, ook zonder verschil.

### Waar het zat

35 tot 55% van de driehoeken en ruim de helft van de tekenopdrachten leverde geen enkel beeldpunt op. Het stond achter muren: bomen, klimop en hagen, en kamers achter een open deur.

| | Wat het doet | Winst | Prijs |
|---|---|---|---|
| **Minder tekenen** (`occlusion.ts`) | Per beeld een klein dieptebeeld van muren, vloeren en dichte deuren. Wat er helemaal achter ligt, gaat niet naar de kaart: per object, per boom, en per deel van een grote vorm | Tabel hierboven | 0,8 tot 1,2 ms rekenen per beeld, bij vier keer vertraagde processor 4 tot 6 ms; eenmalig circa 0,4 s bij het starten; 10,8 MB extra |
| **Minder geheugen** (`compact.ts`) | Dubbele hoekpunten samen, kleinere getallen | Klimop en voorhagen 67,3 → **23,1 MB**; hele huis 237 → **67 MB** | Eenmalig 0,2 tot 0,5 s |
| **Minder opslaan** (download) | – | **Geen.** Deze vormen worden op het toestel gemaakt en zitten niet in de download | – |

**Bewust niet gedaan:** bladeren weghalen, grovere vormen op afstand of objecten samenvoegen. Dat kost beeldkwaliteit of nieuwe kunst, en het was niet nodig.

**Twijfelpunt.** Het rekenwerk verschuift van de grafische kaart naar de processor. Hier werd een beeld per saldo niet trager. Een telefoon met trage processor en snelle kaart kan er nadeel van hebben. De knop "achter muren weglaten" meet precies dat; hier in software: 11 tot 20% sneller met weglaten.

## 2. Haperingen en laden

Software-rendering, dus vergelijk de kolommen en niet met een telefoon. Een gewoon beeld duurt hier 160 tot 230 ms. Elke versie twee keer gemeten; bij de laatste vier regels hebben de eerste twee kolommen soms één meting.

| Zwaarste beeld (ms) | Zonder voorbereiding | VIS-03F | Nu |
|---|---|---|---|
| Koude start, stilstaan | 386 – 401 | 300 – 325 | 384 – 391 |
| Eerste binnenkomst | 811 – 965 | 409 – 457 | 362 – 451 |
| Direct omdraaien na het starten | 440 – 526 | 616 – 655 | **339 – 371** |
| Snel door meerdere kamers | 1.387 – 1.494 | 976 – 1.026 | **609 – 702** |
| Heen en weer (vier keer) | 1.246 | 1.291 | **367 – 512** |
| Starten uit opgeslagen spel | 339 – 654 | 338 – 371 | 313 – 425 |
| Trage verbinding (1,6 Mbit/s) | 512 | 427 | 408 – 414 |

**Gevonden en opgelost.** Mijn oplossing uit VIS-03F bereidt één materiaal per beeld voor. Wie meteen omdraaide was sneller dan de voorbereiding: samen 1,0 tot 1,4 s hapering, tegen 1,6 s zonder.
Nu gebeurt alles rond de startplek in het allereerste beeld, terwijl het laadscherm nog staat. Direct omdraaien: **van 1,6 s naar 0 tot 0,2 s**. Dat eerste beeld is op drie plekken punt voor punt vergeleken: gelijk.

**Nieuwe haperingen door de voorbereiding?** Ja, kleine: wie van ver komt aanlopen krijgt losse beelden tot circa 450 ms, ongeveer twee keer een gewoon beeld, in plaats van één van 800 tot 965. Binnen blijft er vrijwel niets over om voor te bereiden.
**Wat blijft:** de bibliotheekdeur openen terwijl je rent (600 tot 700 ms hier). Daar komen veel vormen tegelijk voor het eerst op de kaart.

| Laadscenario | Uitkomst |
|---|---|
| Binnenkomst, deuren, ramen, opgeslagen spel | Geen gat, niets dubbel geladen |
| Trage lijn | 7 van 119 beelden met een vervanger (eerdere rondes 13 en 21), 0 zonder iets |
| Vier verzoeken mislukt | Vanzelf opnieuw, kamer compleet |
| Verbinding valt drie keer weg halverwege het bestand | Vanzelf opnieuw, kamer compleet |
| Bestand komt nooit | Speelbaar met de schets |
| Zes keer weg en terug, en 24 keer | 1 MB verschil in beide reeksen; vormen, texturen, programma's en geheugenblokken exact gelijk |

## 3. De twee laadcontroles

Beide zijn strenger en nauwkeuriger geworden, in een eigen commit (`35c2e784`). De grens van 8 MB is niet veranderd.

| | Was | Nu |
|---|---|---|
| **Geheugen** | Ronde 2 tegen ronde 6; vaste zaken die later voor het eerst in beeld komen telden als groei | Eerst alles één keer gebruiken, 2 rondes bezinken, dan 6 rondes waarin vormen, texturen, programma's, geheugenblokken en megabytes **exact gelijk** moeten blijven |
| **Trage lijn** | Alleen aan het eind gekeken | **Elk beeld** gekeken: staat er een kamer of een vervanger, met alle driehoeken? |

**Bewijs met nagebootste fouten** (`PROVE=1`), alle vijf gevonden:

| Fout | Melding |
|---|---|
| Vormen niet vrijgegeven | 5 blokken groei per ronde, gezien vanaf de eerste vergelijking |
| Texturen niet vrijgegeven | 1 textuur per ronde |
| Geheugen van het spel loopt op (2 MB per ronde) | 11 MB, boven de grens van 8 |
| Vervanger ontbreekt | 3 beelden, met naam van de kamer |
| Lege vorm | 2 beelden, met naam van de vorm |

De controle vond ook iets over zichzelf: een lekkende vorm telt voor three.js als vrijgegeven. Daarom telt hij nu de blokken op de kaart zelf. **Grens:** een lek kleiner dan 8 MB in het geheugen van het spel blijft in zes rondes onzichtbaar.

## 4. Telefoonmetingen

Er staat nog steeds alleen de snelle meting van A en B van 26 december (Adreno 830, 360 × 622, scherpte 1, Laag, 119 beelden per seconde). **Over E+ op een telefoon kan ik niets zeggen.**
De metingen in de testversie noteren nu versie, build, resolutie, scherpte en kwaliteit. Twee zijn nieuw.

| Volgorde | Knop | Duur | Wat het beslist |
|---|---|---|---|
| 1 | Meting: woonkamer A, D, E en E+ | 4 tot 5 min | Kost E+ te veel? |
| 2 | Meting: beeldkwaliteit (E+) | 5 tot 6 min | Beste scherpte, randen en schaduw |
| 3 | Meting: achter muren weglaten (E+) *(nieuw)* | 2 tot 3 min | Is het rekenwerk het waard op een telefoon? |
| 4 | Meting: hapering bij binnenkomst (E+) | 1 min | Bestaat de hapering daar ook? |
| 5 | Duurtest: 10 minuten (E+) *(nieuw)* | 10 min | Wordt hij warm en trager? |

Leg de telefoon niet aan de lader, laat hem tussendoor afkoelen en druk aan het eind op "Bewaar voor Claude".

## 5. Kwaliteit van de onderdelen

Apart document: **[inventaris van E+](VIS-03G-assets.md)**. Kern: de vormen zijn goed genoeg, de stoffen en planten niet, en er zitten twee plaatsingsfouten in (kussens en deken).
Het **eikenbladmotief** staat geregistreerd in de [gids, hoofdstuk 12](VIS-03B-art-direction-guide.md): tien consoles, alleen in E+. Een waarschuwing daarbij: een aanwijzing in het spel gebruikt een eikenblad om naar de nestkast te wijzen, dus het motief blijft uit de buurt van het herbarium.

## 6. Tests

| Controle | Uitkomst |
|---|---|
| Typecontrole, productiebuild, testbuild | Schoon |
| Unit-tests | 608 van 608 |
| Budgettest | 4 van 4 |
| Beeldvergelijking met en zonder | 0 afwijkingen in alle 866 beelden Laag met E+, in 108 beelden met A, D en E, en in de steekproef Hoog |
| Laadcontroles met E+, laatste code | 9 van 9 (acht scenario's) |
| Speltest: het echte spel met E+ en beide technieken aan | Van begin tot eind 2/2, aanraken 12/12, regressie 12/12, botsing 11/11, opslaan **8/9** |
| Speltests die de oude inrichting en het oude licht verwachten | 15/21 en 4/6, dezelfde missers als in VIS-03F; gedraaid vóór de laatste twee aanpassingen |

**De ene misser bij opslaan** is een time-out: de klik op "Pauze" kost hier ongeveer tien beelden, en die duren in stand Hoog 2,5 tot 3 seconden. De limiet is 30 seconden. De ongewijzigde productiebasis loopt op dezelfde klik vast en tekent daar even traag. De twee stappen erachter (opnieuw beginnen en terugzetten) zijn los gedraaid met ruimere tijd: 2 van 2. De test zelf is niet aangepast.

## 7. Risico's

| Risico | Kans | Wat ertegen helpt |
|---|---|---|
| E+ is te zwaar op een gewone telefoon | Onbekend | Metingen 1 en 2; daarna pas een norm |
| Rekenwerk van het weglaten valt tegen op een trage processor | Middel | Meting 3; staat met één schakelaar uit |
| Iets wordt ten onrechte weggelaten na een verbouwing | Klein | `occlusion-check.mjs` draaien bij elke wijziging aan muren of deuren |
| Vrijwel geen tekenopdrachten over (binnen 5, buiten 0) | Zeker | Nieuwe onderdelen alleen in bestaande materialen |
| Openen van een deur tijdens rennen hapert | Middel | Vormen van de volgende kamer verdeeld naar de kaart brengen, als meting 4 dat vraagt |

## 8. Oordeel

| | |
|---|---|
| Vormen, licht en budget | **Klaar** |
| Laden en geheugen | **Klaar voor een proef**, met rooms-check als poort |
| Telefoon | **Niet aangetoond** |
| Onderdelen van dichtbij | **Nog niet op niveau** (zie inventaris) |

**Advies: nog niet uitrollen, wel vastleggen.** E+ als voorlopige norm houdt stand. Definitief wordt hij na jouw beoordeling en de metingen 1 en 2.

## 9. Voorstel volgende fase

1. **Jij:** E+ bekijken en meten (samen ongeveer een half uur).
2. **VIS-04A, onderdelen:** de vier punten met prioriteit 1 uit de inventaris, als aparte variant naast E+. Eerst de twee plaatsingsfouten, dan stoffen, dan planten. Alles in bestaande materialen.
3. **VIS-04B, naar het spel:** weglaten en compact opslaan als twee losse voorstellen. Ze helpen ook het huidige spel en hoeven niet op E+ te wachten.
4. **Daarna pas de hal,** als studie.

Ik zou 3 niet laten wachten op 2: het is onzichtbaar, getest en los terug te draaien.
