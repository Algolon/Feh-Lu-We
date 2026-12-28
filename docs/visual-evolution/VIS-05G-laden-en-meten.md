# VIS-05G: waarom de testversie bleef laden, en een meting die dat overleeft

**Stand 28 december 2026.** Technisch. Aan het beeld van het spel is niets veranderd. Consolidatie en pull requests staan in [een eigen document](VIS-05G-consolidatie.md).

## 1. De oorzaak

**Vastgesteld en nagebootst:** de meting laadde de pagina zelf opnieuw en ging daarna zonder tik verder. Het spel wachtte dan op toestemming voor geluid. Een browser geeft die alleen na een tik. In een ingesloten pagina, zoals in Claude, komt er helemaal geen antwoord: geen ja, geen nee, geen fout. Het scherm bleef op "Laden…" staan, voor altijd.

| Proef | Uitkomst |
|---|---|
| Testversie los in een browser, meting herlaadt | Werkt. Daarom zag ik het eerder niet |
| Dezelfde versie in een afgeschermd kader, zoals Claude dat doet | **Blijft op "Laden…" staan** |
| Hetzelfde, met geluid dat hoogstens 1,2 s mag ophouden | Werkt |

De fix zit in `src/core/game.ts`, twee regels. Hij staat in een eigen commit en past schoon op productie. Daar speelt de fout nu niet, omdat het spel altijd met een tik begint.

**Tweede vondst, bij het nabootsen van de Claude-omgeving:** een pagina mag daar bestanden die ze al in zich draagt niet via `fetch` lezen, en losse `.bin`-bestanden komen bij een bezoeker van buiten nooit aan. De nieuwe meetpagina heeft beide niet meer nodig.

**Niet vastgesteld op jouw toestel.** De bevinding past precies op wat je zag, maar ik heb alleen software hier. Als het toch opnieuw misgaat, zegt de pagina nu zelf waar.

## 2. De hele startketen

| Stap | Wat er mis kon gaan | Nu |
|---|---|---|
| Pagina en script | Bestand weg, half of traag: wit scherm | Melding na 40 s, stop na 120 s |
| Bestanden ophalen | Verzoek dat nooit antwoordt | Per bestand: stop als er te lang niets binnenkomt, daarna opnieuw |
| Tekenvlak maken | Geen WebGL 2 | Begrijpelijke melding |
| **Geluid** | **Antwoord komt nooit** | **Wacht nooit langer dan 1,2 s. In de meting helemaal geen geluid** |
| Wereld opbouwen | 10 tot 20 s zonder beeld | Stap benoemd, looptijd zichtbaar |
| Shaders, eerste gebruik | Lange stilte | Zelfde |
| Grafische verbinding weg (geheugen, app op de achtergrond) | Zwart beeld | Herkend, ronde opnieuw |
| Fout in een belofte die niemand opvangt | Onzichtbaar | Komt in de diagnose |
| Historische varianten | Werden niet samen geladen; dat was geen oorzaak | De lichte meting bevat ze niet eens |

**Restrisico's, niet bewezen:** een geheugenpiek bij het bouwen, en Android dat de app-pagina opruimt. Beide worden nu herkend en kosten één ronde, niet de meting.

**De hele snelle meting is doorlopen in een nabootsing van de Claude-omgeving**, inclusief de herlaadstap waar het eerder misging, tot en met "Snelle meting klaar".

## 3. Wat je ziet als er iets misgaat

Voortgang, de naam van de stap, verstreken tijd en, als het stokt, de reden in gewone taal. Daaronder "Opnieuw proberen", "Kopieer technische informatie" en "Bewaar voor Claude". De diagnose bevat versie, variant, instellingen, toestel, geslaagde stappen en fouten.

**Expres stukgemaakt**, op de lichte meting: geluid zonder antwoord, script weg, script dat blijft hangen, bestand weg, bestand zonder antwoord, half bestand, geen WebGL, grafische verbinding kwijt, onopgevangen fout, opslag die weigert. De eerste, de vijfde en de negende ook op de volledige testversie. Steeds een leesbare melding of een meting die doorloopt. Na te doen met `scripts/meting-check.mjs`.

## 4. De lichte telefoonmeting

> **Vervangen door één meting** met ingebouwde tegenproeven, zie [PERF-01](PERF-01-telefoonmeting.md), hoofdstuk 6. Snel en uitgebreid bestaan niet meer.

| | Snel | Uitgebreid |
|---|---|---|
| Duur | Ongeveer 3 minuten | Ongeveer 10 minuten |
| Rondes | Nu op scherpte 1; vernieuwd op 1; vernieuwd op 1,5 met zachte randen | Ook: zonder besparingen, met schaduwen, scherpte 2, en na 2 minuten doorlopen |
| Meet | Beelden per seconde, traagste 5% en 1%, haperingen, rekentijd op twee plekken, geheugen | Ook haperingen bij omdraaien en verloop in de tijd |

- Eén tik. Zelfde route in elke ronde: buiten, hal, trap op en af, woonkamer.
- Draait de telefoon of gaat de app weg, dan doet hij **alleen die ronde** over.
- Elke geldige ronde wordt meteen bewaard. Na een onderbreking biedt de pagina "Verder waar je was" aan.
- Alleen de twee versies die ertoe doen. Alles samen is 10,7 MB in twee vormen: een Claude-pagina en één los HTML-bestand dat zonder internet werkt.

**Welke is betrouwbaarder?** Het losse bestand hangt van het minst af, maar kan niet zelf voor mij bewaren: daar kopieer je de uitslag. De Claude-pagina bewaart wel zelf. Begin dus met de Claude-pagina.

## 5. Waarom ik je eerdere metingen niet terugvond

Er staat precies één meting in de opslag, van 26 december. Drie oorzaken:

1. Bewaren kon pas **na afloop en met een eigen knop**. Een meting die bleef hangen liet niets achter.
2. Elke meting met een andere scherpte moest herladen, en liep dus tegen de fout hierboven aan.
3. Uitslagen die je in de chat plakte, staan in het gesprek en niet in de opslag.

Nu bewaart elke ronde zichzelf, wordt het bewaarde meteen teruggelezen, en staat op de knop of het gelukt is. Lezen vanaf mijn kant is met een proefuitslag gecontroleerd.

**De definitieve versie van de meting is op 28 december nog twee keer doorlopen** in een afgeschermd kader: snel, met de pagina halverwege ronde 2 afgesloten en hervat (3 van 3 ronden, bewaard), en uitgebreid (7 van 7 ronden, bewaard).

## 6. Waarom de vernieuwde versie bijna twee keer zo lang rekende

**Kort:** niet door vormen of tekenopdrachten, maar door beeldpunten. Ze werden vaker doorgerekend, en elke keer was duurder. Het eerste is nu grotendeels opgelost, zonder zichtbaar verschil.

Milliseconden per beeld in software, 640 × 360, stand Laag, scherpte 1, vóór de verbetering.

| | Hal nu | Hal vernieuwd | Woonkamer nu | Woonkamer vernieuwd | Telt op een telefoon? |
|---|---|---|---|---|---|
| Processor: kiezen wat zichtbaar is, opdrachten klaarzetten | 2 | 2 | 2 | 2 | Ja, en daar zwaarder. Verschil verwaarloosbaar |
| Vormen: punten doorrekenen | 24 | 28 | 28 | 31 | Weinig. Een telefoon doet dit in eigen hardware |
| Vlakken invullen zonder materiaal | 7 | 8 | 7 | 16 | Deels |
| **Materiaal en licht per beeldpunt** | **57** | **124** | **70** | **143** | **Ja, het belangrijkste** |
| Hoe vaak elk beeldpunt wordt doorgerekend | 2,28 | 2,86 | 2,76 | 3,56 | Ja |

De materiaalrekening van de vernieuwde versie, onderdeel voor onderdeel weggelaten:

| Weggelaten | Hal | Woonkamer | Oordeel |
|---|---|---|---|
| Lichtveld met hallicht en daglichtkaart | −24% | −19% | De grootste post, en de reden dat het huis er zo uitziet. Houden |
| Alleen het hallicht | −7% | −7% | Kost ook in de woonkamer. Kandidaat, zie hieronder |
| Hout, stof, steen, metaal, glazuur | −7% | −14% | Houden |
| Eigen spiegeling | −5% | −5% | Houden |
| Reliëf en glans uit VIS-01 | 0% | 0% | Op deze plekken niet in beeld |
| Schaduwen | n.v.t. | n.v.t. | Staan uit op Laag; zit in de uitgebreide meting |

Lampen, plaatjes lezen en doorzichtige delen gaven elk een verschil dat te dicht bij de meetruis ligt om er iets op te bouwen.

### De verbetering: van dichtbij naar ver tekenen

De tekenbibliotheek zet onderdelen op volgorde van materiaal. Een muur achter een kast achter een bank werd zo drie keer uitgerekend, terwijl je alleen de bank ziet. Nu komt het dichtstbijzijnde eerst en de lucht als laatste.

| | Hal | Woonkamer |
|---|---|---|
| Doorgerekend per beeldpunt | 2,86 → **1,48** | 3,56 → **1,86** |
| Rekentijd | −28% | −28% |
| Tekenopdrachten, driehoeken | Gelijk | Gelijk |
| **Vernieuwd tegenover nu** | 1,76 → **1,24 keer** | 1,67 → **1,28 keer** |
| Hetzelfde toegepast op het huidige spel | **−16%**, beeld exact gelijk | **−25%** |

**Beeldcontrole:** 15 plekken, dag en avond. Meestal 0 tot 21 van 230.400 beeldpunten anders. Eén keer 125: een lijn van één beeldpunt hoog in de voorgevel, waar twee vlakken exact samenvallen.
**Wat er mis kan gaan:** zo'n lijn kan tijdens het lopen één keer omspringen. En een telefoonchip slaat verborgen delen soms zelf al over; dan is de winst daar kleiner. Dat beslist de telefoonmeting.
**Waar het staat:** `src/core/nearFirst.ts`, met schakelaar en vijf tests. Alleen aan in de testversie en in de vernieuwde helft van de telefoonmeting. Het gewone spel is niet veranderd.

**Tweede bewijs, een hele wandeling in software** (uitgebreide meting, scherpte 1): 9,8 beelden per seconde nu, 7,5 vernieuwd, en 4,8 vernieuwd zonder alle besparingen samen. De absolute snelheid zegt niets over een telefoon, de verhouding is een aanwijzing.

### Hoe zeker is dit

- De testmachine wisselt zelf van snelheid. Daarom staan de versies nu tegelijk klaar en meten ze om en om; alleen de verhouding telt. Spreiding ongeveer ±10%.
- Mijn eerste reeks gaf een verkeerd antwoord. De vernieuwde versie leek soms even snel als het huidige spel. Oorzaak: **een fout in de testversie.** Wie wisselde van een versie met lichtveld naar één zonder en terug, kreeg een kamer zonder houten en stoffen onderdelen. Hersteld, met een controle die het beeld exact vergelijkt. Het gewone spel wisselt nooit zo.
- Milliseconden in software zeggen niets over een telefoon. Het aantal keren dat een beeldpunt wordt doorgerekend wel.

### Nog mogelijk, niet gedaan

| Idee | Verwachte winst | Waarom nu niet |
|---|---|---|
| Hallicht alleen rekenen in materialen die in de hal zitten | Tot 7% buiten de hal | Gedeelde materialen moeten gesplitst: meer tekenopdrachten. Eerst de telefoon |
| Volgorde ook in het huidige spel | 16 tot 25% in software | Los naar productie te brengen, maar pas na de telefoonmeting |

## 7. Wat mag een volgende kamer kosten

**Rekentijd telt niet op per kamer, geheugen en opstarttijd wel.** Wat achter een muur staat wordt niet getekend. Het hele huis vernieuwen maakt één beeld dus niet zwaarder, zolang doorkijken beperkt blijven.

De krapste plek is nu de zichtlijn vanaf de voordeur met alle deuren open: 139 van 150 opdrachten, en 143 met de achterhal erbij. **Daar zijn er nog 7 over.** Elke deur aan die lijn eet uit dezelfde pot.

| Werkwaarde per kamer (voorstel, geen nieuw budget) | Waarde | Ter vergelijking |
|---|---|---|
| Zwaarste blik in de kamer, deuren dicht | 400.000 driehoeken, 75 opdrachten | Woonkamer 385.000 / 65 |
| Wat hij toevoegt aan een blik vanuit de hal | 40.000 driehoeken, **3 opdrachten** | Combinatie VIS-06: +26.000 / +4 |
| Doorgerekend per beeldpunt | Hoogstens 2,0 | Hal 1,48, woonkamer 1,86 |
| Bestand | 1,5 MB, bestaand budget | Woonkamer 1,48 MB |
| Vormen in geheugen | Hoogstens 5 MB erbij | Combinatie VIS-06: +2,3 MB |
| Nieuwe materiaalsoorten | Geen, tenzij gemeten | Bibliotheek uit VIS-04A |

**Volgorde voor de rest van het huis**
1. Kamers aan de as (achterhal, biljartkamer) eerst en zuinig: zij delen de krapste blik.
2. Kamers achter een gewone deur (slaapkamers, keuken, bibliotheek) kunnen rijker.
3. Laden per kamer wordt nodig voordat er een derde of vierde vernieuwde kamer bij komt. Die techniek is er, maar is nog nooit op een telefoon gemeten.

**Wat dit model kan omgooien:** als de telefoon bij scherpte 1,5 onder de 60 beelden per seconde zakt, bepaalt niet het aantal vormen maar de prijs per beeldpunt de grens. Dan gaat het hallicht als eerste op de schop.

