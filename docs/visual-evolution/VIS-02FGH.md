# VIS-02C-R, VIS-02F, VIS-02G en VIS-02H: herstel, budget, laadtijd en woonkamer D

Status: **klaar voor beoordeling door de eigenaar.** Niets gemerged of uitgerold. Vervolg op [VIS-02C/D/E](VIS-02CDE.md).
Alle tijden komen van een renderer zonder grafische kaart: alleen verhoudingen tellen. Driehoeken, tekenopdrachten en bytes zijn exact. Er is nog geen telefoonmeting.

## 1. VIS-02C-R: losse wijzigingen voor productie

| Wijziging | Inhoud | Stand |
|---|---|---|
| [#137](https://github.com/Algolon/Feh-Lu-We/pull/137) | Alleen de prestatiewinst: zicht per raam, klimop, hagen, deurklopper, bomen, draaiende deuren | open, niet gemerged |
| [#138](https://github.com/Algolon/Feh-Lu-We/pull/138) | Twee oude fouten: kopwand van BOSLUST en inhoud van de sauna verdwenen achter een dichte deur | open, niet gemerged |

Low, zwaarste beeld binnen met dichte deuren: 944k → 678k driehoeken, beelden boven 750k: 33 → 0 van 272. Met alle deuren open 110 → 23 van 220.
De tests die op #137 en #138 nog falen, falen op productie ook.

## 2. VIS-02F: wat de woonkamer kost

**Waar de driehoeken zitten** (B, Low, blik naar de ramen, ongeveer 800k): bomen buiten 325k, voorhaag 59k, de woonkamer zelf 110k, terrein en huis 66k,
vleugel, hal en kamers achter de muren 80–90k. Een open bibliotheekdeur voegt 105k toe. De meubels zijn dus niet de oorzaak.

**Wat er veranderde**
- `World.closedRoom`: in een kamer met dichte muren wordt de rest van het huis alleen getekend door de eigen openingen. De bibliotheek is in stroken verdeeld.
- `World.glassSimple`: alleen vanuit de woonkamer door glas gezien krijgt de voorhaag de eenvoudigste vorm en schakelen bomen eerder terug. Hooguit 0,09% van het beeld verandert.
- Alle vooraf gemaakte vormen zijn offline vereenvoudigd met hooguit 0,8 mm afwijking: 108k → 88k driehoeken.

| Low, 72 beelden in de woonkamer | Dicht: zwaarste, boven 750k | Bibliotheekdeur open |
|---|---|---|
| A (nu, met de besparingen) | 675k, 0 | 695k, 0 |
| B, voor → na | 801k, 2 → 755k, 1 | 856k, 30 → 801k, 4 |
| D, voor → na | 852k, 16 → 789k, 3 | 900k, 47 → 839k, 16 |
| C (oude meting) | 1.495k, 72 | 2.032k, 72 |

**Wat overblijft.** Alleen in de deuropening van de bibliotheek, waar de hele bibliotheek in beeld is, gaat B er nog overheen. Met alle 34 deuren open loopt het in enkele beelden op tot 957k.
Er is geen meubel weggehaald om een getal te halen. Bewijs met en zonder de regel: Low 3–5 van circa 262 beelden met 15–20 afwijkende pixels (haarscheuren in de muren die er al waren), High 0.

**B+** (`LP`, `src/studio/lampmap.ts`). Het licht van lampen en haard op vloer, plafond en muren, met de zachte schaduw van de meubels, is vooraf berekend. In het spel is dat
één doorzichtig vlak: 12 driehoeken, 1 tekenopdracht, twee plaatjes van 5–7 KB. Lamp uit is lichtkegel weg, haard uit is haardgloed weg.

*Oordeel: houden.* Bij het buffet, onder tafels en op het plafond zie je het duidelijk; vanaf de overkant van de kamer nauwelijks. Het is een kleine verbetering voor bijna niets, geen sprong.
Niet nagemaakt van C: scherpe schaduwen van kleine spullen, en schaduwen op de meubels zelf. Spiegeling zat al in B.

**Rekentijd per beeld** (meting uit de testversie, zonder grafische kaart): in de woonkamer A 164, B+ 193, D 234 ms. Dat is 18% en 42% meer dan A, en zegt nog niets over een telefoon.

## 3. VIS-02G: laadtijd

**Van klik tot spelen, Low, gemiddelde van twee metingen**

| | A | B | B+ | D |
|---|---|---|---|---|
| Begin van deze ronde, vormen niet vooraf gemaakt | 12,6 s | 18,5 s | | |
| Vormen vooraf gemaakt | 12,6 s | 15,9 s | 15,9 s | 17,1 s |
| Lampen van het paddenstoelenbos niet in het eerste beeld | 10,6 s | 12,1 s | 12,9 s | 13,2 s |

De onderste rij is het gemiddelde van drie metingen op een verder stille machine (A: twee). De 0,8 s tussen B en B+ zit gelijkmatig verspreid over code die in beide gelijk is; ik lees dat als
meetruis, niet als prijs van het lamplicht. Op High, één meting: A 11,6 s, B+ 15,4 s, D 15,6 s; het verschil zit vooral in shaders en grafische opdrachten. De eerdere 13 tegen 6 seconden kwam uit een andere opstelling en is hier niet mee te vergelijken.

**De grootste vondst zit in productie.** De twee lampen van het paddenstoelenbos stonden alleen in het allereerste beeld aan. Daardoor maakte het spel bijna elke shader twee keer:
116 stuks, nu 79 (B: 148 → 101). De shaders die het bos nodig heeft worden nu één per beeld gemaakt terwijl de speler ernaartoe loopt. Anders zou de winst terugkomen als hapering:
0,4 s bij de rand van het bos, nu 0,14 s. Een oudere hapering van ongeveer 0,5 s in het bos zelf bestaat ook in productie en is niet opgelost.

**Waar de tijd zit, B op Low (12,1 s)**

| Onderdeel | Tijd | Groeit mee per kamer? |
|---|---|---|
| Netwerk (lokaal; zie download hieronder) | < 0,1 s | ja |
| Uitpakken van vormen en licht | 0,1 s | ja, klein |
| Vormen van huis, tuin en bos maken | 6,0 s (A: 6,0) | deels |
| Hout op planken passen | 0,14 s | ja |
| Steenpatroon maken | 0,12 s | nee, eenmalig |
| Overige plaatjes | 0,25 s | nee |
| Shaders maken | 1,1 s (A: 0,7) | bijna niet, kamers delen materialen |
| Vormen naar de grafische kaart | 0,6 s (A: 0,35) | ja |
| Plaatjes naar de grafische kaart | 0,15 s | nee |
| Grafische opdrachten en rest van de browser | 4,4 s (A: 3,85) | deels |
| Opruimen van geheugen | 0,4 s | deels |

Eerste bruikbare beeld en controle voor de speler vallen samen: het spel bouwt alles in één keer op achter het laadscherm. B kost 1,5 s extra; daarvan is naar schatting 0,9 s eenmalig en 0,6 s per kamer.

**Hele landhuis met de aanpak van B.** *Gemeten* is één kamer; de rest is *doorgerekend* voor 20 kamers van gemiddeld dezelfde rijkdom, en dus onzeker (reken op een factor 1,5).

| | Nu (gemeten) | Eén kamer erbij (gemeten) | 20 kamers, alles vooraf laden | 20 kamers, laden per kamer |
|---|---|---|---|---|
| Extra download | 0 | 1,9 MB, waarvan 1,1 MB gedeeld | 9–17 MB | zelfde totaal, eerst 2 MB |
| Starttijd hier | 10,6 s | +1,5 s | circa 24 s | 12–13 s |
| Vormen in geheugen | 184 MB | +9 MB (kamer zelf +6) | circa 300 MB | circa 200 MB |
| Plaatjes in geheugen | 76 MB | +7 MB, bijna alles gedeeld | circa 90 MB | circa 90 MB |
| Driehoeken per beeld | 675k | +80k | gelijk per kamer, meer met open deuren | idem |

**Aanbeveling voor er een tweede kamer komt**
1. Kamers los laden: de kamer waar je staat en haar buren bij de start, de rest in rustige momenten in kleine stappen. Nu zit alles in één opbouwfunctie; dit is het grootste stuk werk.
2. Zuiniger opslag: elke hoek kost nu 44 bytes op volle precisie. Met 16-bits kleur en richting wordt dat 32 bytes, ongeveer 50 MB minder. Doorgerekend, niet gebouwd.
3. Ook vaste vormen van tuin en bos vooraf maken: 6 s van de opbouw zit ook in A en heeft bijna niets met de woonkamer te maken.

Onderhoud: `node scripts/assets/pack.mjs LB,LD rooms` maakt alle vormen opnieuw, `… LP,LD lamps` het lamplicht (ongeveer een minuut elk). Een test bewaakt dat het pakket bij de broncode past.

## 4. VIS-02H: woonkamer D

Van links naar rechts B, B+ en D; onderste twee rijen in de avond.

![Woonkamer B, B+ en D](img/woonkamer-b-bplus-d.webp)

**Analyse van de oude kamer.** Vanuit de hal is ruim de helft van het beeld vloer. Het spel kijkt met 111° breed; meubels van normale maat lijken daardoor klein en ver. Meer meubels helpt dan minder
dan zitplekken dichter bij de looplijn. Vier opstellingen in blokken (`src/studio/blockout.ts`), gekozen: kring om het vuur plus lange tafel.

**Ontwerp.** Haard van veldkeien met bakstenen boog, twee hoofdbalken op stenen consoles aan weerszijden, kinderbalken dwars; loper van hal naar vuur; zes zitplaatsen in een kring; eiken tafel met een
ganzenbordspel; leeshoek, vensterzitje, wandelstok en schoenen. Kleuren: bosgroen, verweerd salie, gebroken wit, eiken, ossenbloed, oker, diepblauw. Er staan geen namen, data of bedachte herinneringen in, en niets lijkt op een aanwijzing.
's Avonds klopt het daglicht buiten de ramen nu met binnen; dat geldt alleen in D.

**Spel.** Alle voorwerpen zijn bereikbaar, 141 interacties gelijk aan productie. Met D ingebouwd slaagt de hele speltest van begin tot finale. Vier losse controles falen door de proefopstelling, zie paragraaf 5.

**Oordeel.** D is het sterkste ontwerp en het enige met een eigen gezicht, maar niet af.
- *Goed:* het vuur trekt vanuit de hal, balken geven maat, de kring nodigt uit, avondbeeld.
- *Zwak:* lege vloer tussen haard, buffet en bibliotheekdeur; hoofdbalken van 12,5 m zonder kolom; oranje vloer; overdag al avondlicht; vlak pleisterwerk; lange bank oogt uitgerekt; rafels op Low.
- *Veluws* is het op de tweede blik (heide, eikenblad, herten, keien), niet op de eerste.
- *Herbruikbaar:* balken met consoles, lambrisering, keien en baksteen, kleden, gordijnen, stoel en tafel, lamplicht.

## 5. Controle

| Controle | Uitkomst |
|---|---|
| Unittests en typecontrole | 585 van 585, schoon |
| Speltest van begin tot finale, botsingen, opslag, regressies, aanraken, WebGL-fout | alle geslaagd op deze branch |
| Zelfde tests met D in het spel gebouwd | speltest 2 van 2; botsingen en opslag 19 van 22; aanraken 10 van 11 |
| De vier fouten met D | De proefopstelling laadt eerst de bestanden van D en toont daarna pas het startscherm. Twee opslagtests kijken te vroeg (met wachten staan de juiste knoppen er), twee andere melden bestanden die door het herladen van de pagina zijn afgebroken. Bij echte invoering moet het laden dus achter het startscherm |
| Losse PR's | #137: 570 tests, #138: 533 tests; browsertests die falen, falen op productie ook |
| Controle op GitHub | rood voor elke wijziging: `ubuntu-latest` heeft nog geen Playwright-browser. Ook de volgende uitrol zou daarop stuklopen |

Niet gecontroleerd: een echte telefoon, een echte grafische kaart.


## 6. Voorstel

1. Productiekandidaat: **#137 en #138**, na meting op een telefoon. Daarna de shaderwijziging als losse, kleine wijziging.
2. **B+ als technische basis, D als richting voor het ontwerp.** Eerst D afmaken (vloerkleur, daglicht, noordwesthoek, kolommen), dan pas kiezen.
3. Geen tweede kamer voordat kamers los laden.
