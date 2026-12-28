# PERF-01: wat je telefoonmeting bewijst, en één meting die de rest ophaalt

**Stand 28 december 2026.** Technisch. Er is niets veranderd aan productie en geen nieuwe kwaliteitsstand ingevoerd.

**Kort**
- De 119 was het aantal keren dat de browser om een beeld *vroeg*. Hoeveel beelden af kwamen, is toen niet geteld.
- De sprong van 68 naar 1.720 MB is geen gemeten lek. Beide getallen liggen exact op de vaste afrondingstrappen van Chromium.
- De nieuwe meting telt gevraagd, getekend en afgemaakt apart, en bewijst eerst op jouw telefoon dat ze te weinig en te zwaar kan zien.

## 1. Wat er is uitgevoerd

De bijlagen zijn niet bij mij aangekomen. Deze analyse gebruikt de cijfers uit je opdracht en de code van beide builds. Uitsluitsel per ronde kan ik daarom niet geven.

| Vraag | Antwoord | Zekerheid |
|---|---|---|
| Welke meting was dit? | De meting van 15 rondes in de **grote testversie** (`07428ede`), niet de lichte pagina in het HTML-bestand (`fea650d5`). Die laatste heeft er 3 of 7 | Bewezen uit de code |
| Verschilt de meetcode? | Nee: `phone.ts` is in beide builds gelijk, byte voor byte | Bewezen |
| Wat verschilt wel? | `fea650d5` tekent van dichtbij naar ver. Dat scheelt rekenwerk per beeldpunt | Bewezen |
| Gevolg | Jouw cijfers zijn van vóór die verbetering. De vernieuwde versie is nu lichter dan je mat; hoeveel op jouw telefoon is niet bekend | Richting bewezen in software, grootte onbekend |

## 2. Elke conclusie op waarde

| Uitspraak | Oordeel | Waarom |
|---|---|---|
| De browser vroeg 119 keer per seconde om een beeld | **Bewezen** | Dat is precies wat er gemeten werd |
| Het spel tekende bij elke vraag een beeld | **Zeer aannemelijk** | Zo is de lus gebouwd. In zes rondes met dezelfde lus: gevraagd en getekend gelijk. Toen niet geteld |
| Er kwamen 119 beelden per seconde áf | **Aanwijzing** | Chromium vraagt minder vaak als de videokaart achterloopt, maar dat is geen teller |
| Die 119 waren op het scherm te zien | **Onbekend** | Kan geen webpagina meten |
| Scherpte 2 kost in de woonkamer 23 ms per beeld | **Onjuist gelezen** | Zie hoofdstuk 3: het is een bovengrens, geen tijd van de videokaart |
| Scherpte 2 haalt dus geen 60 | **Niet te concluderen** | Idem. Het spreekt de 119 onderweg zelfs tegen |
| De camera liep de hele route | **Bewezen** uit de code | De ronde eindigt pas aan het eind van de route. Stilstand wordt nu ook geteld |
| Scherpte en zachte randen waren echt aan | **Deels** | De opgegeven beeldmaat klopte. Het werkelijke tekenvlak en het aantal randmonsters zijn toen niet uitgelezen |
| Vormen en platen: 184,4 → 235,3 MB | **Berekend**, niet gemeten | Volgt uit de maten van wat geladen is. De versies verschillen, dus dit is geen groei |
| JavaScript 68 → 1.720 MB is een lek | **Weerlegd als conclusie** | Hoofdstuk 4 |
| 22,8% verloop is warmte | **Onbekend** | Hoofdstuk 5 |

## 3. Was de 119 echt?

De oude wandeling klokte de tijd tussen twee eigen verzoeken aan de browser. Ze keek niet naar de tekenaar.

De 23 ms op een vaste plek komt uit een andere methode. Daar leest de pagina na elke paar beelden één beeldpunt terug. Processor en videokaart moeten dan op elkaar wachten, terwijl ze in het spel tegelijk werken. Een telefoon laat zijn klok bij korte klussen bovendien zakken. **8,4 ms onderweg en 23 ms op de plek kunnen dus allebei kloppen, en geen van beide is de rekentijd van de videokaart.**

### Wat de nieuwe meting onderscheidt

| | Hoe | Betrouwbaar? |
|---|---|---|
| Gevraagd | Verzoeken van de browser | Ja |
| Getekend | De eigen teller van three.js, niet de onze | Ja |
| Camera verplaatst | Stand per beeld | Ja |
| **Afgemaakt** | De videokaart meldt elk beeld klaar (*fence*) | Ja, hooguit één beurt te laat gezien |
| Tijd per beeld op een plek | Vrijlopend, twee beelden onderweg zoals in het spel, zonder teruglezen | Ja, als doorlooptijd |
| Tijd van het spel zelf | Klok rond één beurt | Ja |
| Klok van de videokaart | Alleen als de browser hem geeft en de waarden geldig zijn. Anders staat er waarom niet | Zie onder |
| Haperingen | Beelden boven 50 ms | Ja, wat je kunt merken |
| Getoond op het scherm | – | **Onbekend, blijft zo** |
| Stond het hele huis er? | Dezelfde 40 plekken achteraf rustig nagetekend, zelfde kijkrichting | Ja |
| Tekenvlak en randen | Uitgelezen bij de videokaart zelf | Ja |

**De klok van de videokaart krijg je op Android vrijwel zeker niet.** Chromium zet hem aan "on platforms with site isolation" en zondert Android uit ([bron, regel 256](https://github.com/chromium/chromium/blob/main/gpu/config/gpu_driver_bug_list.json)). De meting vraagt erom, maar rekent er niet op en noemt een benadering nooit rekentijd.

### Tegenproeven

Ze lopen mee op jouw telefoon, vóór de eerste ronde. Uitkomst hier, in software:

| Proef | Gevraagd | Getekend | Afgemaakt | Herkend? |
|---|---|---|---|---|
| Gewoon | 22,9 | 22,9 | 22,4 | Geen twijfel, terecht |
| Spel tekent expres één op de drie keer | **42,0** | **14,0** | 14,0 | **Ja.** De oude meting had 42 gemeld |
| Videokaart krijgt extra werk | – | 46 → 121 → 204 ms per beeld | – | **Ja**, en twee keer zoveel werk geeft twee keer zoveel extra tijd |
| Videokaart overbelast tijdens het lopen | 4,8 | 4,8 | 4,4 | **Ja** |

**Ook deze meting had een fout, en die is hersteld.** Op de uiteindelijke versie meldde ze dat onderweg een deel van het huis ontbrak. Dat was vals alarm, met twee oorzaken. Het natekenen zette de camera onder de overloop in plaats van erop. En met schaduwen tekent de zon binnen elk vierde beeld mee; dat beeld vergeleek ze met een beeld zonder zon. De drempel is niet versoepeld, en te weinig vergelijkbare plekken telt nu zelf als twijfel. Tegenproef: een kwart van de vaste vormen tijdens het lopen weggelaten gaf 15% en dus alarm; met alles erop 100%. Het zoeken leverde wel een echte fout op, zie [VIS-06, hoofdstuk 6](VIS-06BE-definitieve-achterhal.md).

**Verloor de videokaart haar tekenvlak tussen twee stappen, dan ging de meting stil door.** De foutmelding werd overschreven. Nu stopt ze altijd met de reden, en gaat ze na opnieuw openen verder waar ze was.

**De eerste proef ving meteen een echte fout.** Na heel kort pauzeren liepen er twee tekenlussen naast elkaar, zodat het spel dubbel tekende. Hersteld in `resume()`. In jouw meting zat er tussen pauzeren en hervatten steeds een heel huis bouwen; daar speelde dit vrijwel zeker niet.

## 4. Van 68 naar 1.720 MB

Dit getal komt uit `performance.memory`. In de [broncode van Chromium](https://github.com/chromium/chromium/blob/main/third_party/blink/renderer/core/timing/memory_info.cc) staat voor een browser die pagina's niet strikt scheidt:

1. **De waarde wordt hooguit eens per twintig minuten ververst.** Een meting van negen minuten kan dus niet laten zien of geheugen groeit of terugkomt. Dat verklaart "daarna exact gelijk".
2. **Hij wordt afgerond naar honderd vaste trappen.** Nagerekend: rond jouw getallen zijn dat … 64,0 · **68,0** · 72,2 … en … 1.620 · **1.720** · 1.830 … Beide waarden liggen er exact op.
3. **Hij telt ook losse databuffers mee:** alle vormen en platen die ooit zijn klaargezet en nog niet zijn opgeruimd.

Nagebootst (`scripts/perf-01-geheugen.mjs bevroren`): de pagina neemt 1.200 MB extra, het getal blijft op 10 staan.

**Is er wel een lek?** Elke versie herhaald gebouwd, met opruimen ertussen, in software:

| Vernieuwde versie | JavaScript | Databuffers | Vormen | Platen | Shaderprogramma's |
|---|---|---|---|---|---|
| Eerste keer | 45,5 MB | 223,2 MB | 152 | 75 | 152 |
| Na de volledige rij versies | 51,4 | 223,5 | 155 | 75 | 199 |
| Nog eens | 51,8 | 223,5 | 155 | 75 | 199 |
| Nog eens | 53,2 | 223,5 | 155 | 75 | 199 |

| Mogelijke oorzaak uit je lijst | Oordeel |
|---|---|
| Onnauwkeurige browser-API, WebView | **Bewezen** als verklaring van de vaste, ronde getallen |
| Tijdelijke buffers | **Zeer aannemelijk** als inhoud van de 1,7 GB: opgebouwde huizen die nog niet opgeruimd waren |
| Opgebouwde historische versies | Vormen en platen komen terug. Per keer blijft ongeveer 1 MB JavaScript over: klein, oorzaak niet gezocht |
| Shaderprogramma's | Groeien per *soort* versie en blijven dan gelijk. Speelt alleen in de testversie |
| Ingebedde bestanden | Nee, niet in deze build. In het losse HTML-bestand wel: 10,7 MB |
| Niet-opgeruimde vormen of platen, echt lek | **Niet gevonden** |

**Wat wél een risico is: de piek.** Zonder tussentijds opruimen liep het geheugen hier op tot 1.169 MB na één wissel. Een gewone speler wisselt nooit van versie, maar een telefoon met 4 GB kan bij het laden van het huis in de knel komen. Dat meet de nieuwe ronde: vier keer wisselen, alles per soort apart.

## 5. Het verloop van 22,8%

Dat vergelijkt de eerste en laatste ronde van dezelfde versie, op de **vaste plekken**. Onderweg zag je er niets van: P95 bleef 8,4 ms.

Drie verklaringen passen even goed: warmte, een klok die lager gaat staan omdat het werk toch op tijd af is, en een telefoon die na negen minuten energie spaart. **Niet te scheiden met deze gegevens.** De nieuwe meting doet na alles twee minuten door op één stand, telt daarbij de afgemaakte beelden, en noteert de batterij aan begin en eind.

## 6. De ene telefoonmeting

Eén knop, zes rondes, ongeveer tien minuten.

| Ronde | Haalt op |
|---|---|
| Huidig spel, scherpte 1 | De drie tegenproeven; nullijn |
| Vernieuwd, scherpte 1 | Prijs van de vernieuwing bij gelijke scherpte; vier keer wisselen voor het geheugen |
| Vernieuwd, 1,5 met zachte randen | Kandidaat Gebalanceerd |
| Vernieuwd, 2 met zachte randen | Kandidaat Kwaliteit; wat een andere scherpte kost op het moment zelf |
| Vernieuwd, 1,5 met schaduwen | Of schaduw erbij kan |
| Vernieuwd, 1,5 na alles, en twee minuten door | Verloop, warmte, batterij |

"Vernieuwd" is hal, woonkamer, achterhal en overloop samen. Staat er iets niet goed, dan zegt de uitslag het bij die ronde. Hij noemt een stand pas haalbaar bij 60 *afgemaakte* beelden per seconde met een vijfde over.

## 7. Drie kwaliteitsprofielen (voorstel, niets ingevoerd)

| | Prestaties | Gebalanceerd | Kwaliteit |
|---|---|---|---|
| Voor | Oudere en eenvoudige telefoons | Gewone en goede telefoons | Sterke telefoons |
| Scherpte | 1 | 1,5 | 2 |
| Zachte randen | Uit | Aan | Aan |
| Beeldpunten | 1× | 2,25× | 4× |
| Schaduw per beeld | Uit | Uit | Alleen buiten, en alleen als de meting ruimte laat |
| Berekend licht, meubels, materialen | Gelijk | Gelijk | Gelijk |
| Tempo | 30 of 60 vast | 60 vast | 60 vast |
| Rust op dit bewijs | Vorm; **snelheid op zo'n toestel is onbekend** | 1,5 maakt nerf en tegels leesbaar; tempo te bevestigen | Alleen aanwijzing uit jouw meting |

- **Vast op 60, ook op een scherm van 120.** Dit is een rustig verkenningsspel. Half zoveel beelden is grofweg half zoveel werk, dus koeler en zuiniger. Dat is een redenering, geen meting.
- **Kwaliteit krijgt geen extra meubels.** Dan ziet niet iedereen hetzelfde huis, en moet elke puzzelkamer twee keer worden gecontroleerd.
- **Hoog zoals het nu is, is geen telefoonstand:** die tekent tot 1,4 miljoen driehoeken.
- **Leesbaarheid is de ondergrens.** Wordt een puzzelteken op scherpte 1 onleesbaar, dan wint het teken en niet de snelheid.

### Meebewegende scherpte

**Zinvol als vangnet, niet als basis.** Een pagina kan niet zien hoeveel ruimte er over is zodra elk beeld op tijd komt. Scherper gaan is dus altijd een gok. Bij zachte randen moet het hele tekenvlak bovendien opnieuw worden gemaakt.

Uitgewerkt als los onderdeel (`src/review/dynres.ts`), **nergens in gebruik**: snel omlaag, zelden omhoog, en na een mislukte poging twee keer zo lang wachten. Getest op nagebootste telefoons: zakt binnen vijf seconden, pendelt niet, laat de scherpte met rust als de processor de rem is.
Mijn voorkeur: alleen in Gebalanceerd, tussen 1,25 en 1,5.

### Beslisregels zodra jouw uitslag er is

| Uitslag | Dan |
|---|---|
| 1,5 haalbaar en na twee minuten nog steeds | Gebalanceerd vaststellen |
| 1,5 wel, 2 niet | Kwaliteit wordt 1,75, of vervalt |
| 2 ook haalbaar | Kwaliteit vaststellen; schaduw buiten apart bekijken |
| 1,5 niet | Eerst het werk per beeldpunt omlaag, vóór een volgende kamer |
| Tegenproef mislukt | Geen besluit op deze cijfers |

**Wat ook dan onbekend blijft:** elk zwakker toestel. De Adreno 830 is een topmodel. Voor Prestaties is één meting nodig op een telefoon van drie tot vijf jaar oud; dezelfde knop volstaat.

## 8. Naspelen

`tests/perf-01.test.ts` (regels en nagebootste telefoons) · `scripts/meting-loop.mjs URL gewoon|draai|weg|opslag` (hele meting, met verstoringen) · `scripts/meting-check.mjs MAP` (twaalf expres veroorzaakte fouten) · `scripts/perf-01-geheugen.mjs precies|gewoon|bevroren`.
