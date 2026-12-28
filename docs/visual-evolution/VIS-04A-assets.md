# VIS-04A: E+ Assets, materiaal en geloofwaardige spullen

Nieuwe variant **E+ Assets** (`LEA`): dezelfde kamer als E+, met andere kussens, deken, bekleding, stoffen, planten en kleine details.
D, E en E+ zijn niet gewijzigd: alle 1.089 (E+) en 1.090 (E) vormen zijn gelijk gebleven, net als hun kamerbestanden. Niets is samengevoegd of uitgerold.

Techniek en voorstellen voor productie staan apart in [VIS-04A-techniek](VIS-04A-techniek.md).

![E+ en E+ Assets](img/30-assets-kamer.jpg)

## 1. Wat een meting vond die het oog miste

`scripts/believe.mjs` zoekt in de hele kamer naar dingen die in elkaar staan, zweven, door een muur steken of zouden omvallen.
Het kent toegestane verbindingen, zoals een tak in een vaas of een stoelpoot in een kleed.

| | E+ | E+ Assets |
|---|---|---|
| Bevindingen | **29** | **0** |
| Grootste | Kussens 106 mm in elkaar, kussen 69 mm in de stoel, deken 58 mm door de rugleuning | |
| Niet eerder gezien | Gordijn 21 mm door een tafel, boek 12 mm boven een ander, kussens die nergens op steunen | |

De controle vond ook fouten in mijn eigen eerste versie: kussens in de leesnis met 9 tot 12 mm lucht achter zich, en een gordijn in een tafelblad. Daarna bemonstert hij twaalf keer zo dicht.

Grens: de controle ziet vormen en geen smaak. Een kussen dat netjes maar lelijk ligt, keurt hij goed. De oude planten van E+ vallen buiten de telling, omdat die via een ander deel van het spel komen.

## 2. Keuze per familie

| Familie | Oordeel over E+ op spelafstand | Besluit | Winst |
|---|---|---|---|
| Kussens | Vier kopieën van één blok, door elkaar | Opnieuw, gesimuleerd | **Groot** |
| Deken | Plank over de leuning, steekt erdoor | Opnieuw, gesimuleerd | **Groot** |
| Planten | Vlak plastic blad, zwakste onderdeel | Opnieuw, vijf soorten | **Groot** |
| Stoffen | Eén weefsel van 64 punten voor wol, leer en fluweel | Plaat met zeven materialen | **Groot tot 1 m**, daarna middel |
| Zittingen | Kloppende bouw, te gaaf | Zitkuil, plooien bij de naad, verschil per stoel | Middel |
| Lampenkap | Hoekig, overal even licht | Rond, met band en lichtverloop | Middel, ook vanaf 4 m |
| Franje, plaatsing | Witte driehoekjes, kleine zweeffouten | Draden met knoop; objecten rusten | Klein |
| Gordijnen | Vorm en ophanging kloppen | Alleen de stof gewisseld | **Nauwelijks** |
| Kleed, keramiek, messing, tafels, hout | Goed genoeg | **Niet aangeraakt** | – |

## 3. Drie niveaus: A, B en C

A is E+. B staat in E+ Assets. C is hetzelfde ontwerp zonder budget: 449.001 driehoeken voor de gestoffeerde stukken, stoffen van 1.024 punten, bladeren met zes keer zoveel vlakken.

![A, B en C](img/31-abc.jpg)

| Onderdeel | Driehoeken A | B | C | Verschil B en C |
|---|---|---|---|---|
| Bank met kussens en deken | 13.400 | 13.800 | 165.000 | Op 1 m zie ik het niet. Op 0,5 m: fijnere plooi in de deken |
| Leren stoel | 4.700 | 6.700 | 63.500 | **Zichtbaar tot 1 m**: fijne plooien in de zitting |
| Kamerlinde | 1.300 | 9.700 met pot en aarde | ca. 30.000 | Alleen de bladrand op 0,5 m |

**Wat van C naar B ging:** twee dingen.
- De leren en de fluwelen stoel kregen 45% meer driehoeken, omdat daar de plooien wegvielen.
- In grijze klei had B donkere scherven op de zitvlakken. C had ze niet, dus lagen ze aan het vereenvoudigen. Schaduw telt daar nu zwaarder en punten mogen verschuiven. Het afwijkende oppervlak halveert, bij hetzelfde aantal driehoeken, en de waaierplooien op de armleuning zijn terug.
**Beperking:** C is de grens van *dit ontwerp*, niet van wat kunst kan zijn. Een meubelmaker of illustrator kan een beter ontwerp maken dan C.

## 4. Hoe de zachte dingen ontstaan

| Methode | Uitkomst | Besluit |
|---|---|---|
| Formules, zoals in E+ | Snel, maar niets reageert op elkaar | Alleen nog voor rond en hard |
| Parametrische vervorming | Overtuigt voor een zitting waarop gezeten is | **Gebruikt voor zittingen** |
| Doeksimulatie in Blender via Python | Goed, 28 s per kussen, vraagt een extra programma | Afgevallen |
| Eigen simulatie in Node | Goed, 4 tot 5 s voor twee kussens, deken en kussens in één keer, elke keer hetzelfde resultaat | **Gebruikt voor kussens en deken** |
| Schuimblok als doek simuleren | Instabiel | Afgewezen |

Kussens vallen echt op de bank, met eigen vulling, gewicht en rand (bies, zoom of flens). Pas daarna wordt het model vereenvoudigd.
In het spel draait geen simulatie: het resultaat is een bestand van 0,6 MB. `node scripts/assets/soft.mjs` maakt het opnieuw.

## 5. De materiaalbibliotheek

Eén plaat met wol, leer, fluweel, linnen, deken, gordijnstof en blad, plus het oude weefsel. Per punt: toon, kleurzweem, hoogte en glans.
Eén shader leest de laag uit de textuurcoördinaat. Een leren stoel, een wollen bank en een linnen kussen vormen zo samen **één tekenopdracht**.

| Materiaal | Wat het herkenbaar maakt |
|---|---|
| Wol | Grove draad met afwijkende garens; dof |
| Fluweel | Licht aan de rand, donker als je er recht op kijkt |
| Leer | Nerf, wasachtige glans, plooien; het best bij avondlicht |
| Linnen | Ongelijke draad, stug |
| Deken | Zichtbare keper, geweven banden |
| Blad | Nerven, lichtere onderkant, licht dat erdoorheen komt |

Hout, messing, glas en keramiek houden hun bestaande materiaal.

**Welke scherpte?** Vijf maten naast elkaar:

![Scherpte van de stoffen](img/32-scherpte.jpg)

Afwijking van 1.024 punten, gemiddeld per beeldpunt (0 tot 255). Vuur en stof bewegen tussen twee opnamen, dat geeft op zichzelf al ongeveer 0,7.

| Punten | Geheugen | Wol 0,5 m | Wol 1 m | Wol 2 m | Leer 0,5 m | Leer 1 m | Wat ik zie |
|---|---|---|---|---|---|---|---|
| 64 | 0,2 MB | 4,4 | 1,7 | 0,8 | 2,8 | 0,9 | Vage vlekken van dichtbij |
| 128 | 0,7 MB | 2,9 | 1,1 | 0,8 | 2,5 | 0,8 | Draad half leesbaar, leernerf weg |
| **256 (Laag)** | 2,7 MB | 1,8 | 1,0 | 0,8 | 1,8 | 0,6 | Draad en nerf leesbaar |
| **512 (Hoog)** | 10,7 MB | 1,2 | 0,8 | 0,7 | 0,9 | 0,6 | Scherp op 0,5 m |
| 1.024 | 43 MB | – | – | – | – | – | Geen zichtbare winst op 512 |

**Dit relativeert mijn eigen ontwerp:** de maat doet er alleen toe binnen één meter. Op loopafstand komt het verschil tussen leer, wol en fluweel van kleurverloop, glans en vorm.
Op een telefoon met weinig geheugen kan de plaat dus naar 128, en dat kost dan bijna niets aan beeld. Op 512 fonkelt het leer iets in de glans.

## 6. Planten

![Planten](img/33-planten.jpg)

Kamerlinde, aspidistra, krulvaren, gedroogde heide en gedroogd pijpenstrootje. De eerste drie zijn klassieke planten voor een buitenhuis, de laatste twee groeien op de Veluwe.
Elke soort heeft een eigen groeiregel voor bladstand, leeftijd en kromming. Een plant wijkt bij een muur of looppad.

**Bladeren zijn uitgesneden vormen, geen plaatjes met doorzichtige rand.** Een kaart zou bij linde en aspidistra ongeveer 30% van zijn oppervlak leeg tekenen (berekend uit de bladvorm, niet op een videokaart gemeten).
Belangrijker: een doorzichtige rand vraagt een eigen materiaal, dus een extra tekenopdracht, en juist die zijn op.

## 7. Antwoorden op de twaalf vragen

1. **Grootste winst:** kussens en deken samen, dan de planten.
2. **Zichtbaar in gewoon spel:** kussens, deken, planten, lampenkap en, binnen 2 meter, leer en fluweel.
3. **Alleen van dichtbij:** bies, zoom, leernerf, franje, bladnerven, zitkuil.
4. **B en C:** vrijwel gelijk vanaf 1 meter. Leer blijft op een halve meter iets achter.
5. **Automatisch toepasbaar:** stoffenplaat, planten, lampenkap, de controle op zweven en doorsteken.
6. **Eigen ontwerp nodig:** elke zitgroep. De simulatie is herbruikbaar, maar hoe een deken ligt is een keuze.
7. **Al goed genoeg:** bouw van bank, stoelen en tafels, messing, keramiek, kleed, vorm van de gordijnen.
8. **Beste verhouding kwaliteit en kosten:** vooraf simuleren, dan vereenvoudigen, met één gedeelde stoffenplaat.
9. **Standen:** Laag past, met een krappe marge bij de tekenopdrachten. Hoog is de beste keuze voor de stoffen. Midden bestaat niet als aparte stand in het spel.
10. **Grenzen:** in de schaduw vallen stoffen nog plat. Op afstand heeft de bank minder kleur, omdat de oude, te grote kussens sterke vlakken gaven. Planten bewegen niet. Alle berekeningen draaiden zonder videokaart, dus over een telefoon zeg ik niets.
11. **Voor de hal eerst:** zie hieronder.
12. **Als speler:** in de zithoek is het een duidelijke stap. **Vanuit de hal en de doorgang zie je bijna geen verschil.** De kamer wordt niet mooier van opzet, wel geloofwaardiger zodra je er bent.

## 8. Wat eerst, voordat de hal begint

1. **Gordijnen opnieuw ontwerpen.** Ze zijn groot, staan in bijna elk beeld en kregen nu alleen een andere stof.
2. **Ruimte bij de tekenopdrachten.** Tijdens een wandeling is 137 het hoogst. *(Rechtgezet in VIS-04B: hier stond dat een vast standpunt precies op de grens van 150 zit. Dat was een meetfout; het zijn er 69. Zie de [benchmark](VIS-04B-benchmark.md).)*
3. **Schaduw onder en tussen zachte vormen** in de avond.
4. Eigen textiel van jouw hand: een goed bronbeeld maakt kussens en gordijnen echt van dit huis.

## 9. Inventaris na de hal (VIS-05 en VIS-05F)

| Onderdeel | Gemaakt met | Staat in | Status |
|---|---|---|---|
| Trap D met wangen, balusters, trappaal | `src/studio/hall.ts` | HD, HV | Goedgekeurd |
| Stenen treden als losse blokken | idem, `fine('steen')` | HV | Wacht op akkoord |
| Stenen treden met strakke hoeken | idem, `fine('vorm')` | HS2 | Studie, afgeraden |
| Loper tot op het steen, koperen roeden | idem, `fine('loper')` | HV | Wacht op akkoord |
| Eiken doorgang 3,40 m met bovenlicht | `src/studio/hall.ts` | HD, HV | Goedgekeurd |
| Natuurstenen vloer met band | idem | HD, HV | Goedgekeurd |
| Kroon van klimmend eik, twaalf kaarsen | `src/studio/hallRoom.ts` | HD; lager en zelf verlicht in HV | Goedgekeurd; verfijning wacht |
| Inbouwkast onder de trap | idem | HD, HV | Goedgekeurd |
| Bank, kapstok, jassen, laarzen, kruik met stokken | idem | HD, HV | Goedgekeurd |
| Plaid, omgevallen laars, paraplu | idem, `fine('gebruik')` | HV | Wacht op akkoord |
| Vier seizoenen, FLW-D2-038 | origineel bestand, ongewijzigd | HD, HV | **Onder voorbehoud** van herkomst en rechten, zie [register](../reference/flw/MANIFEST.md) |
