# VIS-05B t/m E, de definitieve hal

**Status: gebouwd en getest op de experimentele branch `claude/vis-05-hall`, wacht op beoordeling door de eigenaar.** Het gewone spel is niet veranderd. De productiehal, alle woonkamervarianten en alle trapstudies blijven te kiezen in de testversie.
Zelf lopen: testversie, Meten, "Definitieve hal (VIS-05)". Bron: `src/world/hallPlan.ts` (maten), `src/studio/hall.ts` (bouw), `hallParts.ts` (onderdelen), `hallRoom.ts` (inrichting), `hallLight.ts` (licht).

![Productie, studie, definitief](img/51-hal-drie-versies.jpg)

## 1. Wat er staat

| Onderdeel | Uitkomst |
|---|---|
| Trap | Trap D: 3 treden natuursteen rond een laag bordes, dan 16 treden eik langs de oostmuur. 19 optreden van 16,8 cm, aantrede 29 cm |
| Zijkant | Uit B+: dichte trapwang, lambrisering eronder, één ingebouwde kast. **Geen zitnis:** die gaf de trap een tweede hoofdzaak |
| Doorgang | 3,40 m eiken, dubbele deur, vast glas opzij en een bovenlicht. Zelfde deurvoorwerp en dezelfde opslag als voorheen |
| Galerij | Balken, korbelen en stijlen die zichtbaar dragen; balusters en trappalen uit één familie |
| Vloer | C: grote platen met een smalle donkere band die de stenen treden volgt |
| Kleur | 2: eik, gedempt groene lambrisering, blauwgrijze wol met roestbruine rand |
| Blikvanger | De kaarsenkroon: twaalf kaarsen op één band van gebogen eik die klimt zoals de trap |
| Verhaal | Jassen, laarzen en wandelstokken in de vestibule; post, takken en een lantaarn op de wandtafel |

De oude trap, het oude wandtafelmeubel en het rode kleed worden in deze variant nooit gebouwd. Er staat niets verstopt.

## 2. De zes punten uit je feedback

| Punt | Wat er veranderde |
|---|---|
| Podiumeffect van de stenen treden | Vorm gelijk. Nu platen met voegen, een versleten ronde neus, contactschaduw, en een band in de vloer die de ronding overneemt. In steenkleur gelijk aan de vloer, dus geen los blok meer |
| Kleine vierkante tegels | Vervangen door grote platen in wild verband, met smalle band |
| Bruine strook om de hal | De balk halverwege de wand is weg. De lambrisering volgt de trap omhoog en is geschilderd, dus hij hoort bij de wand en niet bij het gebint |
| Licht te geel en egaal | Daglicht via de open deur, ramen en glas is vooraf berekend en stuitert van kalk en steen. Vier eigen dagfasen |
| Kroon | Nieuw ontwerp, zie hierboven. Hangt boven het midden en is vanaf de galerij op ooghoogte te zien |
| Assets uit VIS-04A | Planten, wollen stof, messing, keramiek en wandlampen komen uit die families |

## 3. Studies

![Vloer en kleur](img/52-hal-vloer-en-kleur.jpg)

- **Vloer A,** alleen platen: rustig, maar de trap staat er los op. **Vloer B,** achthoek met ruit: het meeste verhaal en de minste rust; hij wint het van de trap. **Vloer C** neemt de rust van A en geeft de trap een voet.
- **Kleur 1,** alles eik: warm en zwaar, en de bruine strook komt terug. **Kleur 3,** lichte lambrisering met diepblauw: fris, maar wordt een andere villa dan de woonkamer. **Kleur 2** verbindt met het groen in de woonkamer. Het groen is grijs genoeg om met het roestbruin geen kerst te worden.

## 4. Licht

![Vier dagfasen](img/53-hal-dagfasen.jpg)

Opnieuw berekend op de definitieve bouw (109 KB); niets van de oude trap zit er nog in. De open en de dichte voordeur hebben elk eigen licht. Overdag koel en helder, gouden uur warmer van opzij, schemering blauw met de eerste kaarsen, avond gedragen door de kroon.

**Bestaande beperking die nu opvalt:** het spel laat drie lampen tegelijk echt schijnen en onthoudt welke dat waren. Kom je uit de woonkamer, dan kan de wandlamp in de hal branden zonder gloed op de muur. Dat is niet nieuw en niet in dit pakket veranderd. Vaste wandlampen meenemen in het vooraf berekende licht lost het op zonder extra kosten tijdens het spelen.

## 5. Speltest

| Controle | Uitkomst |
|---|---|
| Lopen, rennen, schuin, stenen treden van drie kanten, langs leuningen | 76 van 76 |
| Routes door de deuren, hele traproute heen en terug | 54 van 54 |
| Vrije hoogte | Trap 2,85 m, onder de galerij 2,78 m, onder de lantaarn 2,27 m, galerij 2,58 m |
| Bruikbare voorwerpen en lampen | Zelfde 141 voorwerpen en 34 deuren; één deur, het dubbele glas, is 0,4 m verplaatst |
| Nergens nieuw door iets vasts lopen | Klopt, 5 cm raster |
| Zwevende of doorstekende delen | 765 voorwerpen, 0 vondsten |
| Minder beweging | Vuur blijft zichtbaar en staat stil |
| Kamers los laden | 8 van 8, ook bij trage lijn en mislukte verzoeken |
| Unittests | 661 van 661 |
| Familie-editie | Start en speelt, eigen opslag |
| Gewoon spel op deze branch, voor en na dit pakket | Tien plekken, elk beeldpunt gelijk |

### Opgeslagen spellen
Wie op de oude trap heeft opgeslagen, komt op dezelfde hoogte op de nieuwe trap uit, of op de vloer ervoor (`offOldStair`). Alle 366 geteste plekken op de oude trap zijn goed; 294 daarvan worden verplaatst. Van 3.168 andere plekken in huis blijft elke plek vrij of gaat de speler naar de dichtstbijzijnde vrije plek.

- De opslagvorm is niet veranderd.
- **Terug naar de oude hal:** een spel dat op de nieuwe trap is opgeslagen, begint dan bij het dichtstbijzijnde controlepunt. Dat is veilig maar niet dezelfde plek.
- Twee controlepunten buiten (`fork` en `forecourt`) staan ook in het gewone spel op een plek die niet vrij is. Bestaande bevinding, niet aangepast.

## 6. Prestaties

Stand Laag, budget 750.000 driehoeken en 150 tekenopdrachten. **Dit zijn tellingen in software, geen snelheid op een telefoon.**

| Plek, zwaarste beeld | A, nu in het spel | Woonkamer met oude hal | C, definitieve hal |
|---|---|---|---|
| Hal naar het zuiden, alle deuren open | 425k / 121 | 511k / 134 | **600k / 144** |
| Zelfde plek, deuren in beweging | 384k / 106 | 476k / 116 | 565k / 126 |
| Wandeling van buiten naar boven | 382k / 105 | 481k / 111 | 505k / 123 |
| Wandeling terug | 370k / 97 | 450k / 104 | 502k / 113 |
| Vaste lus door hal en woonkamer | niet opnieuw gemeten | 547k / 123 | 597k / 130 |
| Alle 252 plekken in huis | niet opnieuw gemeten | 582k / 123 | 651k / 129 |
| Lus door de tuin | niet opnieuw gemeten | 522k / 129 | 607k / 133 |
| Buiten, één oude overschrijding | – | 593k / 163 | 690k / **169** |

De studie uit A2 zat op 875k / 221 in huis, met de regel "achter muren weglaten" uit.

- **De 19 tot 20 extra tekenopdrachten uit A2 zijn weg.** De losse onderdelen van de hal gaan nu als één geheel per materiaal naar de kaart.
- Buiten blijft één oude overschrijding: vanuit het noordwesten met alle deuren open. Productievariant met woonkamer 163, met de nieuwe hal 169. De hal voegt er 6 toe; er komt geen nieuwe plek boven budget.
- Op stand Hoog blijft het zwaarste beeld in de hal 301 opdrachten (was 299). Voor Hoog bestaat geen vastgelegd budget.
- Extra: 0,4 MB download, 5,7 MB vormen, 7,7 MB texturen, 4 shaders.
- Haperingen in software: binnenkomst 3 (was 6), rennen 3 (was 4), heen en weer 2 (was 2). Geen verschil dat groter is dan de meetruis.

## 7. Je telefoonmeting

- **De afwijking bij E+ is verklaard:** in die ronde lag de telefoon op zijn kant. Met een liggend beeld van ongeveer 780 × 292 komen de aantallen hier binnen 2% op dezelfde waarden uit. De lage ronde was de normale.
- **D ontbrak** omdat het meetplan hem sinds VIS-03D niet meer bevatte. **Gordijn B zat er niet in;** gemeten is E+ Assets met de oude gordijnen. Beide zijn toegevoegd.
- **Rondes bewaken zichzelf.** Draaien, verkleinen of wegklikken maakt een ronde ongeldig: hij wordt genoemd, overgedaan en blijft buiten het gemiddelde. Nagespeeld met een gedraaid scherm in ronde 1 en een weggeklikte pagina in ronde 2: vier geldige rondes, beide verstoringen benoemd, deuren terug zoals ze stonden (`scripts/vis-05-watch.mjs`).
- Er is een meting "hal nu en definitief" bij gekomen.
- De cijfers rond 118 FPS liggen tegen de grens van het 120 Hz-scherm. Ze tonen dat Laag past, niet hoeveel ruimte er over is.

## 8. Afwijkingen en open punten

**Besluit 28 december 2026:** deze hal is goedgekeurd en blijft ongewijzigd staan als vergelijking (`HD`). De verfijning staat ernaast als `HV`, zie [VIS-05F](VIS-05F-verfijning-hal.md). De laatste kolom zegt wat er met elk punt gebeurde.

| Punt | Status |
|---|---|
| FLW-D2-038, Bos in vier seizoenen, hangt langs de trap | Goedgekeurd **onder voorbehoud van herkomst en gebruiksrechten**. Herkomst staat in het bestand zelf; een licentieverklaring ontbreekt nog |
| Hoofdtrap wijkt af van het levelplan (S01) | Goedgekeurd binnen dit experiment |
| Gang naar de bibliotheek en eetkamer | Buiten opdracht, houden het oude plafond en de oude wanden. De overgang is zichtbaar |
| Rode kratten bij het westraam, poster, geel briefje | Horen bij het spel en blijven staan. De kratten waren het felste ding in de hal; in `HV` rustiger rood |
| Dunne verticale naden in het pleisterwerk van de noordmuur | Ook in productie; niet aangepast |
| Koperen roeden op de loper zijn gestippeld op lage resolutie | Blijft op DPR 1 |
| Onderkant van de kroon is donker in de avond | Opgelost in `HV`: verlicht door zijn eigen kaarsen |
| Eikenblad | Niet gebruikt; blijft bij de woonkamer |

## 9. De werkwijze in de tweede kamer

| Vraag | Antwoord |
|---|---|
| Direct herbruikbaar | Profielen, balken, panelen, balusters, gedraaid werk, planten, stoffen, messing, steen, geloofwaardigheidscontrole, standaardbenchmark, kamers los laden |
| Nieuw nodig | Een haak om bouwdelen van het huis te vervangen, afgeronde stenen treden, een vloer die een vorm volgt, licht voor twee standen van de voordeur, verhuizen van opgeslagen posities, bundelen per kamer |
| Automatisch | Licht berekenen, botsingen uit de maten, looptest, budget, beelden en films |
| Individueel | Verhouding trap en vloerband, de kroon, kleur, wat er wegblijft |
| Schaalt niet | Eén lamp apart in het licht verwerken; per kamer een eigen lichtveld met eigen regels; vier varianten van materiaal uitwerken voor een keuze die op beeld in een halve minuut valt |
| Dubbel werk | Tekenopdrachten zijn pas achteraf teruggebracht; het licht is twee keer berekend omdat meubels daarna schoven; twee manieren van samenvoegen bleken slechter |

**Conclusie:** de families en controles schalen, het licht en de aansluiting op het spel nog niet. Volgende kamer: eerst bundelen per kamer en het verkeer vastleggen, dan pas detail; twee materiaalstudies in plaats van drie; vaste lampen in het berekende licht.

## 10. Eindoordeel

1. **Is de hal een overtuigend midden van het huis?** Ja. Trap, vloerband en kroon wijzen naar dezelfde plek, en je ziet dat al door het glas. De kroon is vanaf de galerij sterker dan vanaf de voordeur, waar hij deels achter het bovenlicht hangt.
2. **Wat is de grootste verbetering?** Licht en vloer samen. Daglicht op kalk en grote platen maakt de ruimte hoog en rustig; daarvoor was alles even geel.
3. **Wat is behouden?** De stapsgewijze onthulling van de trap, de zijkant uit B+, de plaats van elke deur, alle spelvoorwerpen en de voorgevel.
4. **Wat komt uit de concept art?** De natuurstenen aanzet, het zichtbare eiken gebint op consoles, kaarslicht als avondlicht en de botanische panelen langs de trap.
5. **Hoe goed sluit de woonkamer aan?** Goed: zelfde eik, kalk, groen en wandlampen. De hal is koeler en van steen, dus de woonkamer voelt als thuiskomen. De eetkamer en de gang naar de bibliotheek zijn nog de oude stijl, en die overgang zie je.
6. **Zijn de stenen treden nog een podium?** Nee, in de meeste beelden niet. Recht van voren blijft de aanzet breed; daar helpt de vloerband, maar het is het zwakste gezichtspunt.
7. **Welke tekortkomingen zijn nog zichtbaar?** De rode kratten zijn het felste ding in de ruimte. Verder: gestippelde roeden op lage resolutie, dunne naden in het oude pleisterwerk, en soms een brandende wandlamp zonder gloed.
8. **Welke technische compromissen zijn er?** Op stand Laag zijn er geen echte schaduwen: treden, stijlen en meubels hebben een vooraf berekende contactschaduw. De kaarsen verlichten de hal, niet de kamers ernaast. Oneffenheden in steen zijn schijn, geen vorm.
9. **Blijft het binnen budget?** In huis wel. Buiten blijft één bestaande overschrijding, die van 163 naar 169 tekenopdrachten gaat. Snelheid op een telefoon is niet bewezen.
10. **Zijn opgeslagen spellen veilig?** Ja, op alle geteste plekken. Terugzetten naar de oude hal is ook veilig, maar brengt je naar een controlepunt.
11. **Wat van de werkwijze schaalt?** Families van bouwdelen, stoffen, planten en alle controles. Het licht en de aansluiting op het spel vroegen nog maatwerk.
12. **Wat moet de volgende kamer anders?** Eerst bundelen en looproutes, dan detail. Vaste lampen in het berekende licht. Twee materiaalstudies in plaats van drie.

Beelden en films: vergelijkingspagina "Definitieve hal en trap". Opnieuw maken: `scripts/vis-05-hal.mjs` (beelden), `vis-05-hal-film.mjs` (wandeling), `vis-05-hal-loop.mjs` (lopen en opslag), `vis-05-hal-cost.mjs` (kosten).
