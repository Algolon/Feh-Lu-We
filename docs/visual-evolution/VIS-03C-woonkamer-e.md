# VIS-03C: woonkamer E, "de heerd"

Status: demonstratie in de testversie. Niets hiervan staat in het gewone spel. Zie de [audit](VIS-03A-audit.md) en de [gids](VIS-03B-art-direction-guide.md).

![Voor en na](img/25-e-voor-na.jpg)

## 1. Het idee

> De weg van de voordeur naar het vuur.

*Heerd* is het oude woord voor haard en voor het vertrek eromheen. De kamer is 12,5 × 13,5 m. Dat is voor een woonkamer te groot,
en geen meubel lost dat op. D vulde de ruimte met plekken; E deelt hem eerst in met een constructie, en zet daar plekken in.

## 2. Ruimte

Drie ruwe indelingen, in grijs beoordeeld vanuit de hal, de haard en de vier hoeken:

| | Indeling | Oordeel |
|---|---|---|
| X5 | Eiken gebint in drie beuken, schuine zijbeuken, haard als eindpunt | **Gekozen.** Diepte vanuit de hal, natuurlijke hoeken, elke stijl draagt iets |
| X6 | Hetzelfde gebint, een kwartslag gedraaid | De balken lopen dwars op de weg naar het vuur. Vanuit de hal kijk je tegen de constructie aan in plaats van erdoor |
| X7 | Een tussenwand met een brede opening | Twee kamers van normale maat, maar de haard verdwijnt half uit het zicht en het wordt twee gewone kamers |

- Middenbeuk 5,85 m breed, plafond op volle hoogte; zijbeuken lopen af naar de muur. Dat maakt de kamer lager waar je zit en hoger waar je loopt.
- Vloer in twee materialen: gebakken tegels aan de tuinkant, waar men met laarzen loopt, planken in de rest.
- Alle vaste spelvoorwerpen, ramen en deuren staan op hun oude plaats.

## 3. Materialen

Eiken (vier tinten uit één generator), gebakken tegel, kalk, groen timmerwerk, tinglazuur, baksteen, leer, wol, linnen, stro, smeedijzer.
Planken van echte lengte, grijzer op de looproute. Naden zijn een zachte schaduw van 13 mm, omdat een open naad op telefoonscherpte kruipt.
Tegels, borden, prenten, kaart en kleden zijn eigen tekeningen uit code: **één extra plaatje, geen aangekochte of overgenomen bestanden.**

## 4. Modellen

Nieuw in `heerdParts.ts`: gebint met pen en wig, schouw met kap en val, bankkist, bedstede, bolpoottafel, biezen stoelen, losse lage kast, vondstentafel, lantaarn.
Hergebruikt uit D en B+: fauteuils, planten, lampen, aardewerk, boeken, laarzen.
De kamer zelf telt van dichtbij 110.000 driehoeken, tegen 154.000 in D en 118.000 in B+: **sterkere vormen, 28% minder geometrie dan D.**

## 5. Licht: wat elke techniek oplevert

| Techniek | Zichtbaar effect | Kosten tijdens het spelen | Oordeel |
|---|---|---|---|
| Daglicht vooraf berekend (zon op twee hoogten, hemellicht, vier kaatsingen) | **Zeer groot.** Zonnevlekken met roeden, donkere hoeken, licht dat van de vloer terugkomt | 1 tekenopdracht, 1 textuur (4 MB), samen met lampen en vuur | Houden, kern van E |
| Lichtkleur per dagfase, ook op meubels | **Groot.** Dag, gouden uur, blauwe schemering en avond verschillen echt | Enkele rekenstappen in bestaande shader | Houden |
| Reactie op vuur | Klein tot matig; vooral 's avonds | Een paar sinussen in dezelfde laag | Houden, onder "verminderde beweging" uit |
| Zonnestralen in de lucht | Matig, vooral het gouden uur | 1 tekenopdracht, 25 doorzichtige vlakken | Houden, subtiel |
| Bladschaduw in de zonnevlek | Klein | In dezelfde laag | Houden |
| Weerspiegeling op glazuur en metaal | Klein, wel levend | Vooraf gemaakt plaatje, 100 KB | Houden |
| Echte schaduwen (High) | In E bijna niets extra, want het zit al in de berekening | Hele kamer nogmaals tekenen | **Niet nodig in deze kamer** |
| Bloom, lensvlekken, scherptediepte, SSAO, kleurfilter | Zou het beeld modieuzer maken, niet beter | Extra beeldpassen, juist duur op telefoon | **Afgewezen** |

**Grens:** het berekende licht klopt voor de deur en meubels zoals ze staan. Meubels die later bewegen vragen een nieuwe berekening (ongeveer een minuut) of blijven buiten de laag.

## 6. Verhaal

Alleen sporen van gebruik, geen verzonnen feiten: laarzen bij de kist, hoed en sjaal aan de stijl, een open boek in de bedstede, een spel dat halverwege ligt,
verrekijker en veldgids bij het raam, een tak in een vaas, twee mokken bij het vuur. Kaart en prenten tonen alleen wat het spel zelf al laat zien.

## 7. Beweging

Vuur en vuurschijn, het stof van de val boven de haard, de sjaal aan de stijl, bladschaduw in de zon. Alles staat stil bij "verminderde beweging".

## 8. Wat ik onderweg heb teruggedraaid

- Eerste daglicht was vlekkerig, daarna te geel. Nu meer stralen en een koelere hemel.
- Eerste palet was te fel paars en blauw.
- Avond was eerst zo gelijkmatig verlicht dat hij zwakker was dan D.
- Gouden uur en schemering leken op dag en avond. Pas in de laatste ronde hebben ze hun eigen kleur; de eerste versie daarvan was te oranje.
- Naast D bleek de avond vanuit de hal te donker en de leeshoek te kaal. Beide aangepast: warmer lamplicht, en een kleed zoals D had.
- De speltest liep tegen de leren stoel aan: die stond op de weg naar de schouw. Hij staat nu in de hoek naast het vuur, en de kring is open naar de hal.
- Open plankennaden gaven kruipende stippellijnen.
- Kussens die zweefden, schoren die onder de balk uitstaken, as die eruitzag als een plas.

## 9. Eerlijke zwaktes

1. **Het gebint past alleen als het huis eromheen is gebouwd.** Een boerderijgebint in een deftig stenen landhuis is bouwkundig vreemd. Dat is een verhaalkeuze voor de eigenaar.
2. **De hal en de deuren zijn nog donkerrood mahonie.** Vanuit E lijkt de hal nu van een ander huis.
3. **De middenbeuk is leeg.** Bewust, als looproute, maar vanuit de noordoosthoek is het veel vloer.
4. **Hout is van heel dichtbij grof.** Binnen een halve meter zie je dat het getekend is.
5. **Minder loopruimte:** 131 m² in plaats van 157 m². Alle spelvoorwerpen blijven bereikbaar.
6. **De twee vaste schilderijen** passen in stijl niet bij de rest. Ze horen bij het spel en zijn niet aangeraakt.
