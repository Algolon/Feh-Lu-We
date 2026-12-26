# VIS-02I en VIS-02J: stabilisatie en een laadpilot voor kamers

Status: **klaar voor beoordeling.** Niets gemerged of uitgerold. Vervolg op [VIS-02C-R/F/G/H](VIS-02FGH.md).
Alle tijden komen van een renderer zonder grafische kaart: alleen verhoudingen tellen. Bytes, aantallen en driehoeken zijn exact. Er is nog geen telefoonmeting.

## 1. VIS-02I

| PR | Inhoud | Stand |
|---|---|---|
| [#139](https://github.com/Algolon/Feh-Lu-We/pull/139) | GitHub-controle op Ubuntu 24.04. Oorzaak uit de logboeken: de runner werd Ubuntu 26.04, waarvoor Playwright 1.56.1 geen browser heeft | volledige controle groen |
| [#138](https://github.com/Algolon/Feh-Lu-We/pull/138) | Twee fouten met kamers achter een dichte deur | wacht op #139 voor een groene controle |
| [#140](https://github.com/Algolon/Feh-Lu-We/pull/140) | 129 → 79 shaders bij de start (Low), pixelgelijk | wacht op #139 |
| [#137](https://github.com/Algolon/Feh-Lu-We/pull/137) | Minder driehoeken | wacht op #139 |

**Samen in één tijdelijke build.** Voegt zonder conflicten samen. Typecontrole goed, 575 van 575 unittests, walkthrough 2/2, botsingen en opslaan 21/21, regressies 12/12, touch 12/12.
Er falen zes bekende browsertests die op productie ook falen: L1, L4, L5, de haard gezien vanuit de hal en twee van BOSLUST.

**Wisselwerking.** #137 maakt de start iets langzamer, doordat het bij de start eenvoudiger vormen voor klimop, hagen en deuren bijmaakt. #140 haalt dat terug.

| Koude start tot het eerste beeld klaar is, Low, 3 rondes om en om | productie | #137 | #140 | alle vier |
|---|---|---|---|---|
| gemiddeld | 10,5 s | 10,8 s | 9,0 s | 10,0 s |

Een eerdere reeks gaf 9,5 / 10,5 / 8,7 / 9,6 s: zelfde volgorde, #137 kost dus 0,3 tot 1 s.

**Volgorde: #139, #138, #140, #137.** Dan zijn de controles meteen bruikbaar en wordt de start op geen enkel moment langzamer dan nu.
Een nieuwere Playwright (1.66.1) ondersteunt Ubuntu 26.04 en slaagt lokaal; dat is een latere, aparte wijziging omdat de testbrowser dan 20 versies opschuift.

## 2. Waar de kosten zitten

| Onderdeel | Ontstaat | Blijft in | Vrij te geven? |
|---|---|---|---|
| Vormen van huis, kamers, tuin | bij de start berekend, per gebied en materiaal samengevoegd | werkgeheugen **en** grafisch geheugen | kamers wel, huis en muren niet |
| Botsingen, puzzels, deuren, lampen, geluid | bij de start | werkgeheugen, klein | nee: het spel rekent erop |
| Materialen en shaders | gedeeld, bij de start | grafisch geheugen | nee: opnieuw maken hapert |
| Texturen | grotendeels getekend bij de start, gedeeld | beide | alleen plaatjes van één kamer |
| Lichtveld, atlassen, lamplicht | gedownload | grafisch geheugen | lamplicht per kamer |

**Geometrie nu: 250 MB in het werkgeheugen, en 147 MB nogmaals op de grafische kaart als je in huis staat.** (Eigen meting van het spel op deze branch.)

| Grootste posten | MB |
|---|---|
| Klimop op de gevel | 39,9 |
| Voorhagen, links en rechts | 27,4 |
| Alle 13 binnendelen samen | 71,1 |
| waarvan bibliotheek / studeerkamer en omgeving / woonkamer | 14,9 / 14,6 / 7,4 |

- Minder driehoeken tekenen maakt niets hiervan kleiner. Verborgen kamers staan gewoon in het geheugen.
- Vormen staan zonder gedeelde hoekpunten opgeslagen: 44 bytes per punt. Aaneengelast en compact is het interieur 3,4 keer kleiner (71,1 → 20,7 MB), en de tweede kopie in het werkgeheugen vervalt. Samen is dat 7 keer minder.
- Van de start (ongeveer 10,5 s) gaat 2,0 s naar het berekenen van het huis, 1,8 s naar samenvoegen, 0,6 s naar de tuin. De rest is vooral shaders en het eerste beeld.
- De eerdere schatting van 300 MB voor 20 kamers was een doortrekking en geen meting. Woonkamer D is 30 MB per kopie in de huidige opslag en 7,6 MB in de compacte.

## 3. Vier richtingen

| | A. Huidig, gericht verbeterd | B. Bestanden, alles bij de start | C. Per kamer laden, zelfde rekenwerk later | D. Huis vast, kamerdetail uit bestanden |
|---|---|---|---|---|
| Start | rekenwerk blijft | samenvoegen vervalt | samenvoegen verschuift | samenvoegen vervalt |
| Haperen onderweg | geen | geen | groot: een kamer berekenen blokkeert | één mesh per beeld |
| Geheugen bij meer kamers | groeit mee | groeit mee, 7 keer langzamer | begrensd | begrensd en compact |
| Download | geen | alles vooraf | geen | per kamer, 0,2 – 1,3 MB |
| Ontbreekt iets? | kan niet | start faalt | kan niet | blokken, spel gaat door |
| Ingewikkeldheid | klein | middel | groot: rekenwerk moet in stukjes | middel |
| Onderhoud | geen | bestanden opnieuw maken | geen | bestanden opnieuw maken, een test waarschuwt |

GitHub Pages kan alle vier aan: het zijn gewone bestanden. **Gekozen voor D**, de kleinste vorm ervan: geen nieuwe engine, geen wijziging aan kamerzicht, botsingen of opslag.
A blijft nodig voor de tuin en het klimop, want die zijn altijd in beeld.

## 4. De pilot

`src/world/roomFiles.ts`, uit tenzij gevraagd: `?rooms=later` in beide spelversies, of het vinkje "Kamers later laden" in de testversie (B, B+ en D).
Terugdraaien is de vlag weglaten: het gewone spel haalt niets hiervan op.

- **Wat wacht:** de samengevoegde vormen van woonkamer en bibliotheek. Lege meshes met hun eigen materiaal en afmetingen staan er vanaf de start, dus kamerzicht en licht weten van niets.
- **Voorspellen:** binnen 26 m van waar je over 1,2 seconde bent; een andere verdieping telt drie keer. Los van dichte deuren, dus een deur openen is nooit de aanleiding.
- **Klaarzetten:** één mesh per beeld uitpakken en één naar de grafische kaart, zonder hem te tekenen.
- **Vrijgeven:** verder dan 42 m en 20 seconden ongebruikt, of boven 96 MB de langst ongebruikte. Nooit iets dat zichtbaar is. Materialen en texturen blijven gedeeld.
- **Mislukt een verzoek:** opnieuw na 1, 2, 4 tot 30 seconden. Tijd waarin de pagina stilstaat telt niet als wachten. Intussen staan er blokken in de juiste kleur en maat.
- **Opgeslagen spel in zo'n kamer:** die kamer wordt achter het laadscherm gehaald, hooguit 6 seconden.
- **Bestanden:** `node scripts/assets/rooms.mjs` haalt ze uit het draaiende spel. Afwijking hooguit 0,1 mm. `tests/room-files.test.ts` faalt als ze verouderd zijn.

**Beeld.** Zes standpunten met B, B+ en D op Low: evenveel driehoeken, 0 tot 4 extra tekenopdrachten, hooguit 0,03% van de waarden wijkt zichtbaar af (losse pixels langs randen).
Eén standpunt met B zit op 0,5%: één lamp in de hal. Dat gebeurt ook als je het huis twee keer zónder laden opbouwt, het is dus de lampverdeling en niet de pilot.
Op High zit D op 0,26%, omdat de vooraf gemaakte spiegeling in Low gemaakt is.

**Volledige speltests met laden standaard aan:** walkthrough, botsingen, opslaan, touch en regressies slagen. Alleen de regel "geen netwerkfouten" bij botsingen en regressies faalt:
de test herlaadt de pagina terwijl een kamer onderweg is, en dan breekt de browser dat verzoek af. De tests zijn niet aangepast. Zonder de vlag slagen al deze tests. Unittests: 592 van 592.

**Situaties** (`scripts/rooms-check.mjs`)

| | Spel | `/game/` | Woonkamer D |
|---|---|---|---|
| Van ver aanlopen: niets geladen, dan beide kamers klaar vóór de voordeur | goed | goed | goed |
| Deuren, snel omkeren, heen en weer rennen: geen gat, 0 keer opnieuw laden | goed | – | goed |
| Langs de ramen | goed | – | goed |
| Opgeslagen spel in woonkamer en bibliotheek | goed | goed | goed |
| Zes keer weg en terug: zelfde aantallen, geheugen +1 en 0 MB | goed | – | goed |
| Vier mislukte verzoeken | goed | – | goed |
| Bestand komt nooit | goed | – | goed |
| Trage lijn, 1,6 Mbit/s, rennend naar binnen | geen gat | – | **46 tot 74 beelden met blokken** |

## 5. Voor en na

| Low | Spel nu | Pilot, 2 kamers | Alle 13 binnendelen |
|---|---|---|---|
| Koude start tot het eerste beeld klaar is, 3 rondes | 10,5 s | 10,1 s | 10,1 s |
| Geometrie in werkgeheugen, ver weg | 250 MB | 228 MB | 179 MB |
| Grafische buffers, na een ronde door huis | 147 MB | 132 MB | 105 MB |
| Download bij de start / na de ronde | 4,53 / 4,53 MB | 4,57 / 4,99 MB | 4,58 / 5,93 MB |
| Aanlopen, beeldtijd p50 / p95 / zwaarste | 120 / 192 / 663 ms | 115 / 150 / 722 ms | – |
| Woonkamer in | 96 / 115 / 336 ms | 94 / 109 / 245 ms | – |
| Bibliotheek in | 124 / 176 / 501 ms | 120 / 139 / 460 ms | – |
| Beelden zonder kamer | 0 | 0 | – |

| Woonkamer D, testversie | Alles bij de start | Pilot |
|---|---|---|
| Geometrie in werkgeheugen, ver weg | 289 MB | 243 MB |
| Grafische buffers, na een ronde door huis | 175 MB | 142 MB |
| Download bij de start | 4,29 MB | 3,69 MB, daarna 2,1 MB |
| Aanlopen, beeldtijd p50 / p95 / zwaarste | 124 / 232 / 669 ms | 123 / 207 / 715 ms |
| Woonkamer in | 122 / 176 / 231 ms | 113 / 135 / 151 ms |
| Opnieuw opbouwen, warm, 2 om 2 | 7,6 s (7,0 – 8,2) | 7,2 s (7,1 – 7,3), binnen de ruis |

- De kolom met 13 delen is echte inhoud van het huis: dezelfde techniek op alles wat er binnen staat (1,4 MB aan bestanden). Alleen start, geheugen en download zijn daarvan gemeten.
- Verschillen van enkele tientallen milliseconden in één zwaarste beeld zijn ruis.
- **Los van het laden, grootste winst voor D:** de spiegeling van de kamer werd bij de start live gemaakt. Dat kostte 4,7 van de 11,7 s opbouwtijd en 41 extra shaders.
  Op Low komt hij nu uit een bestand van 90 KB, met en zonder laden, met 0,00% zichtbaar verschil. Dit bestaat alleen in de testversie, niet in productie.

**Een nieuwe meting voor de telefoon:** in de testversie, Meten, "Meting: kamers later laden (D)". Vijf keer opbouwen en van de laan naar de bibliotheek lopen, daarna "Bewaar voor Claude".

## 6. Oordeel

1. **Het werkt, en het lost het geheugen op, niet de start.** Laden scheelt 0,4 s, met 2 kamers of met 13. De generatoren draaien nog om botsingen en lampen te maken, en de rest van de start is shaders.
2. **Een deel van de winst zit in de compacte opslag, niet in het laden zelf.** Het huis is klein: binnen 26 m ligt bijna alles, dus eenmaal binnen staan alle 13 delen er weer, en toch is het 42 MB minder.
   Met 20 rijke kamers is die 26 m te ruim. Dan moet het voorspellen langs de deuren gaan. Dat is nog niet gebouwd.
3. **De grootste post staat buiten.** Klimop en voorhagen zijn samen 67 MB, bijna evenveel als het hele interieur. Dezelfde compacte opslag helpt daar, laden per kamer niet.
4. **Trage lijn.** Woonkamer D is 1,3 MB plus plaatjes. Wie met 1,6 Mbit/s naar binnen rent, ziet eerst blokken.
5. **Onderhoud.** Elke wijziging aan meubels of generatoren vraagt opnieuw bakken, ongeveer een minuut. Een test waarschuwt.

**Advies:** nog niet breed uitrollen. Eerst een telefoonmeting van D met en zonder laden. Valt die goed uit, dan elke nieuwe rijke kamer als kamerbestand maken.
Daarna, als aparte stap, klimop en hagen compact opslaan. Het driehoekenbudget blijft zoals het is.
