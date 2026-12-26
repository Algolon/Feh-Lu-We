# VIS-03E: bewijs en oordeel

Alle beelden komen uit het draaiende spel: zelfde camera, zelfde scherpte (1440 × 810), zelfde stand, zelfde uur. Laag overal; Hoog op vier plekken.
Opnieuw maken: `scripts/vis-03-showcase.mjs`. Vergelijken: de pagina "Feh Lu We woonkamer E" en de speelbare testversie, beide privé bij de eigenaar.

## 1. Zelf nagekeken

Twintig plekken, vier lichtfasen, grijze klei en een wandeling op loopsnelheid.

| Controle | Uitkomst |
|---|---|
| Zwevend of ontbrekend | Kussens zweefden, schoren staken uit: hersteld |
| Schaduw en lichtlek | Geen gevonden na herstel; vuurgloed op de vloer was overdag te sterk: gehalveerd |
| Uitrekking, houtnerf, flikkeren in vlakken | Goed; hout is binnen een halve meter grof |
| Kruipende lijnen bij lopen | Open naden vervangen door zachte schaduw |
| Looproute | De leren stoel stond op de hoofdroute naar de schouw; nu in de hoek naast het vuur |
| Schaal | Meubels op ware maat; stijlen en tafelpoten bewust 10 tot 15% dikker |
| Deuren in beweging | Geen verdwijnende delen in de getelde beelden; aantallen na sluiten exact terug |
| Dag tegen avond | Vier fasen duidelijk verschillend |

## 2. Functionele controle

Zelfde tests, zelfde machine, op drie uitvoeringen: productie, deze branch zoals het spel nu is (E staat uit), en deze branch met E ingebouwd.
De tests zijn niet aangepast voor E.

| Controle | Productie | Branch, E uit | Branch met E |
|---|---|---|---|
| Speltest van begin tot finale | 2 van 2 | 2 van 2 | 2 van 2 |
| Botsingen en opslaan | 21 van 21 | 21 van 21 | 21 van 21 |
| Regressies, met verminderde beweging | 12 van 12 | 12 van 12 | 12 van 12 |
| Aanraken en WebGL-fout | 12 van 12 | 12 van 12 | 12 van 12 |
| Licht | 3 van 6 | 3 van 6 | 4 van 6; L1 slaagt met E wel |
| Proefkamer en BOSLUST | 18 van 21 | 18 van 21 | 15 van 21 |

- **Geen nieuwe fouten in het gewone spel.** De mislukte controles op licht (L1, L4, L5) en BOSLUST bestaan ook in productie.
- **De extra meldingen met E horen bij de andere indeling:** die controles vergelijken botsingen, lampen en plaats van de bank met de oude kamer, en tellen of het vuur uit drie losse delen bestaat.
- **Twee echte fouten in E kwamen hier aan het licht en zijn hersteld:** een stoel op de hoofdroute, en een vuur dat het spel niet als haardvuur herkende.
- Een eerste ronde gaf tijdslimieten doordat er te veel tegelijk liep. Die tests zijn apart herhaald; de tabel toont de herhaling.

Verder: typecontrole schoon, productiebouw geslaagd, 596 van 596 unittests, budgetcontrole 4 van 4. Kamers later laden: negen situaties, zie [VIS-03D](VIS-03D-productie.md).

## 3. Is E beter dan D en B+?

| | Sterkste | Waarom |
|---|---|---|
| Eigen gezicht | **E** | Gebint, tegels, bedstede en palet zijn te herkennen zonder titel |
| Ruimte | **E** | De kamer heeft plekken; bij D bleef het één grote zaal |
| Daglicht | **E** | Zon door de ramen; D en B+ zien er overdag uit als avond |
| Avondwarmte | **D, nipt** | Lamplicht op oranje hout is directer gezellig; E is rustiger |
| Zitplaatsen rond het vuur | **D** | Zes plaatsen in een kring; E heeft er vier en een kruk |
| Aansluiting op de rest van het huis | **B+ en D** | De hal is nog mahonie; E valt daar uit de toon |
| Aantal vormen | **E**, vlak voor B+ | 110.000 tegen 118.000; D 154.000 |
| Tijd per beeld | **B+** | E kost 6% meer dan D en 17% meer dan B+, door meer hout in beeld (zonder grafische kaart gemeten) |

## 4. De veertien vragen

1. **Meeste winst per kosten?** Palet en indeling: grootste zichtbare stap. Kleur kost niets; de extra houtconstructie kost hier wel rekentijd, samen 6% ten opzichte van D. Daarna berekend daglicht: twee tekenopdrachten en één textuur, 2 tot 3% van de tijd. Daarna scherpte 1,5 met zachte randen: groot, maar wél duur.
2. **Wat maakt het onderscheidend?** De combinatie van Nederlands boerengebint, eigen tegels met dieren van het terrein en het bos dat echt buiten staat. Elk los is bekend, samen niet.
3. **Behouden, verbeteren, vervangen?** Behouden: bos, haardlicht, kroonluchters, spelvoorwerpen. Verbeteren: houtkleur, stucwerk, boeken. Vervangen: plafonds, vloeren, grote onverdeelde kamers. Volledig in de [audit](VIS-03A-audit.md).
4. **Wat schaalt?** Berekend licht, kamerbestanden met schets, parametrische families, palet per kamer.
5. **Wat maakt het onnodig zwaar?** Echte schaduwen waar het licht al berekend is, beeldeffecten over het hele scherm, scherpte 2, en modeldetail dat op telefoonformaat niet te zien is.
6. **Hoogst haalbaar nu?** Ongeveer E op scherpte 1,5: een geloofwaardig, gestileerd interieur met kloppend licht. Niet haalbaar: bewegend licht met echte weerkaatsing, of materiaal dat van tien centimeter klopt.
7. **Tekorten van E?** Gebint in een stenen landhuis vraagt een verklaring. Lege middenbeuk. Grof hout van dichtbij. De twee vaste schilderijen passen niet. Hal en deuren zijn nog mahonie. Met de bibliotheekdeur open 3% boven budget.
8. **Tijdens gewoon spelen te zien?** Ja, vanaf de voordeur. De indeling en het daglicht vallen direct op; tegels, borden en boeken pas binnen drie meter.
9. **Wat draagt de sfeer?** Vuur aan het eind van de looplijn, zonnevlek bij de bedstede, spullen die net gebruikt zijn.
10. **Winst zonder rekentijd?** Zelfde palet in hal en bibliotheek, deuren in dennengroen of eiken, andere lijsten om de twee schilderijen, minder felle boeken.
11. **Wat vraagt een fundamentele verandering?** Laden langs deuren, automatische vereenvoudiging voor hele kamers, een kwaliteitsstand die zichzelf aanpast, compacte opslag van klimop en hagen.
12. **Kwaliteitsstandaard voor het hele spel?** De werkwijze, het licht, het palet en de afwerking: **ja**. Het gebint als stijl voor elke kamer: **nee**, dan wordt het een kunstje. Definitief ja pas na een telefoonmeting en jouw antwoord over het gebint.
13. **Wat zou ik anders doen?** Beginnen met licht en indeling in grijs. In VIS-01 en 02 ging veel werk naar stoelen, boogjes en houtnerf, terwijl vlak licht en één oranje vloer het beeld bepaalden. En eerder op de telefoon meten.
14. **Efficiëntste vervolg?** Eerst meten en jouw keuze over het gebint. Daarna de hal, want die zie je tussen alle kamers. Dan pas de volgende kamer, met de werkwijze uit [VIS-03D](VIS-03D-productie.md).

## 5. Open beslissingen

1. Is het huis ooit om een oudere boerderij heen gebouwd? Zo ja, dan klopt het gebint en is het een verhaalvondst. Zo nee, dan krijgt E een plafond dat bij een landhuis past; licht, palet en meubels blijven bruikbaar.
2. Mag de hal de volgende stap zijn?
3. Scherpte 1,5 bij 60 beelden per seconde of 120 bij de huidige scherpte: te beslissen na de meting op de telefoon.
