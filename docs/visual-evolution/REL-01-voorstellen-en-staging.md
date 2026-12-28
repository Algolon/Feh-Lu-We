# REL-01: openstaande voorstellen en een veilige testomgeving

**Stand 28 december 2026.** Niets samengevoegd, gesloten, uitgerold of ingesteld. Productie is `17eafb09` van 18 oktober.

## 1. Alle 23 voorstellen, op inhoud

**Hoe beoordeeld.** Per voorstel is elke toegevoegde coderegel gezocht in de huidige productie, is een proefsamenvoeging gedaan, en is gekeken of de fout of verbetering die het beschrijft nog bestaat. "Al live" is het deel van de toegevoegde regels in `src` en `tests` dat letterlijk in productie staat. Een laag getal zegt alleen dat de tekst anders is, niet dat de functie ontbreekt.

| PR | Inhoud | Al live | Past het nog? | Waarde nu | Oordeel |
|---|---|---|---|---|---|
| **#139** | Bouwen op Ubuntu 24.04 | – | Ja | Zonder deze faalt elke browsertest op GitHub | **Zelfstandig behouden** |
| **#138** | BOSLUST-kopwand en sauna verdwijnen achter een dichte deur | 6 van 47 | Ja | Zichtbare fout, staat nog live | **Zelfstandig behouden** |
| **#140** | Een derde minder shaders bij de start | 4 van 70 | Ja | 129 → 79 shaders, start ruim 1 s sneller in software | **Zelfstandig behouden** |
| **#137** | Minder driehoeken per kamer en deur | 98 van 835 | Ja | Deels ingehaald door het weglaten achter muren; die techniek bouwt op deze code | **Aanvullend onderzoek nodig** |
| **#124** | Zwevende lichtvlek bij de leeslamp, lichtvlek door het kleed | 6 van 97 | Nee, 3 botsingen | De oorzaak staat nog in productie: schijf van 0,8 m straal op een bureau van 1,3 m breed | **Opnieuw opbouwen** |
| **#118** | Vast lamplicht voor hal en bibliotheek | **421 van 433** | Nee | Via een andere weg uitgebracht | **Achterhaald** |
| **#115** | Zelfde, alleen woonkamer, met controles | **246 van 262** | Nee | Opgegaan in #118 | **Achterhaald** |
| **#114** | Eerdere versie van #115 | **243 van 259** | Nee | Idem | **Achterhaald** |
| **#110** | Eerdere versie van #114 | **243 van 259** | Nee | Idem | **Achterhaald** |
| **#107** | Eerste proef | 98 van 139 | Nee | Idem | **Achterhaald** |
| **#113** | Meting: het licht buiten verandert als de speler naar binnen gaat | Alleen meetscripts | Ja | De conclusie klopt nog en onderbouwt het lichtveld | **Opnemen in een andere wijziging** (het document, bij stap 10) |
| **#101** | Lampen alvast aanzetten in de looprichting | 9 van 144 | Ja | Raakt lampen die buiten het vaste licht vallen. Of dat nog hapert is niet gemeten | **Aanvullend onderzoek nodig** |
| **#78** | 44 doorzichtige ramen | **501 van 535** | Nee | Uitgebracht via #81 | **Achterhaald** |
| **#72** | Zelfde, op de proefbranch | **224 van 236** | Nee | Opgegaan in #78 | **Achterhaald** |
| **#70** | Proef met één raam | 276 van 343 | Nee | Opgegaan in #72 | **Achterhaald** |
| **#63** | Glazen biljartdeur naar de tuin en één raam | 262 van 303 | Nee | Opgegaan in #70 | **Achterhaald** |
| **#80** | Echt glas in het Portugese huisje en het zolderraam | 13 van 210 | Nee, 11 botsingen | **Niet live.** De ramen van het huisje en het zolderdakraam zijn in productie nog dicht | **Opnieuw opbouwen** |
| **#82** | Overzicht van afwijkende ramen (dakkapellen, oculus) | Alleen tekst | Ja | Nog steeds juist als werklijst | **Opnemen in een andere wijziging** (bij #80) |
| **#66** | Eén regelaar voor begroeiing op afstand | 15 van 265 | Ja | Achter een schakelaar, geen winst aangetoond | **Aanvullend onderzoek nodig** |
| **#65** | Ontwerpdocument bij #66 | Alleen tekst | Ja | Hoort bij #66 | **Opnemen in een andere wijziging** (bij #66) |
| **#31** | Andere vorm voor eiken, achter een schakelaar | 21 van 131 | Nee, 1 botsing | Artistieke proef uit oktober, nooit beoordeeld | **Aanvullend onderzoek nodig** (een ontwerpbesluit, geen techniek) |
| **#49** | Verslag van een uitrol op 15 oktober | Alleen tekst | Nee | Geschiedenis; de wachtende controle gaat over een versie die niet meer live is | **Achterhaald** |
| **#9** | Bibliotheekproef: globe, leestafel, stoel | 84 van 755 | Nee, 2 botsingen | De globe is door de eigenaar gekozen; de laatste versie is nooit in beeld gebracht | **Opnieuw opbouwen** bij de bibliotheek |

**Samengevat:** 3 kunnen zo mee, 10 zijn achterhaald, 3 moeten opnieuw worden opgebouwd, 3 horen bij een andere wijziging en 4 vragen onderzoek.

**Correctie op VIS-05G.** Daar stond dat de lichtvoorstellen "elkaar opvolgende proeven" waren en #78 de ramen samenvatte. Dat berustte op titels. Op inhoud blijkt: het meeste is allang live, en juist #80 en #124 bevatten verbeteringen die nergens anders staan. Wie de oude groep in één keer sluit, raakt die twee kwijt.

**Testresultaat van een voorstel telt alleen op zijn eigen basis.** De groene vinkjes uit oktober zijn 33 tot 632 wijzigingen oud. #137, #138 en #140 staan rood door #139, niet door hun inhoud.

**Niet gecontroleerd:** of de lichtvlek van #124 op een telefoon nog net zo opvalt. De code is er; het beeld is niet opnieuw beoordeeld.

## 2. De dertien stappen opnieuw bekeken

| Stap | Vorige keer | Nu |
|---|---|---|
| 1 #139, 2 #138, 3 #140, 4 geluid | Klaar | **Bevestigd.** Vandaag samen op productie gezet in een losse map: geen botsing, typecontrole schoon, 535 van 535 tests |
| 5 Compacte opslag | Klaar | **Bijgesteld.** Zit in dezelfde commit als stap 6. Moet eerst als losse wijziging worden uitgeknipt; dat is niet gedaan |
| 6 Weglaten achter muren | Wacht op telefoon | Blijft. De telefoon hoeft alleen snelheid te bevestigen, het beeld is bewezen |
| 6b Van dichtbij naar ver | Wacht op telefoon | Blijft |
| 7 #137 | Onbeslist | Blijft. Te beslissen met één proef: stap 6 zonder #137 |
| 8 en 9 Voorbereiden en kamerbestanden | Wacht op telefoon | Blijft |
| 10 Lichtveld en betimmering | Zichtbaar | Blijft een ontwerpbesluit. Maakt het lamplicht uit #118 in die kamers overbodig |
| 11 Woonkamer, 12 Hal | Zichtbaar | Blijft |
| **13 Achterhal en overloop** (nieuw) | – | Na 12, want ze delen vloer, plafond en lichtveld. Zichtbaar |
| **Los:** #80 en #124 opnieuw | – | Niet nodig voor de kamers. #124 vervalt als de bibliotheek een eigen ontwerp krijgt |

**Advies:** stap 1 tot en met 4 vormen één veilige eerste ronde.

## 3. Waar test je een versie voordat hij live gaat?

**Drie eigenschappen van dit project die elke keuze raken:**

1. **Elke push naar de standaardbranch gaat live.** Er is geen tussenstop.
2. **Alle GitHub Pages-sites van dezelfde eigenaar delen één opslag in de browser.** Een tweede repository of een submap van de site kan dus bij het echte opgeslagen spel, tenzij de proefversie een eigen naam gebruikt.
3. **Het vaste lamplicht staat alleen aan op het adres `/Feh-Lu-We/`.** Op elk ander adres zie je ongemerkt een donkerder spel dan de speler krijgt. Een kale kopie op een ander adres is dus geen geldige test.

| | Eigen branch met eigen adres (submap van de huidige site) | Afgeschermde voorvertoning (Cloudflare, Netlify) | Aparte statische site (tweede repository) | Lokale of besloten kopie (Claude-pagina, eigen computer) |
|---|---|---|---|---|
| Gemak op Android | Goed | Goed | Goed | Goed via Claude; via de computer alleen in hetzelfde netwerk |
| Echte Chrome | Ja | Ja | Ja | **Nee**, Claude draait in een ingebouwde browser |
| Prestaties vergelijkbaar | Ja | Ja | Ja | Grotendeels; het venster is anders |
| Privacy | Openbaar | Besloten mogelijk | Openbaar | **Alleen jij** |
| Kosten | Geen | Gratis binnen limieten, nieuw account | Geen | Geen |
| Onderhoud | **Hoog**: elke uitrol bouwt alle proeven opnieuw mee | Laag na inrichten | Laag | Laag |
| Los van productie | **Nee**: een kapotte proef houdt de uitrol van het spel tegen | Ja | Ja, mits eigen opslagnaam | Ja |
| Terugdraaien | Nieuwe uitrol nodig | Direct | Eén commit, daar | Vorige versie blijft staan |
| Beide edities | Ja | Ja | Ja | Ja, elk op een eigen pagina |
| Metingen bewaren | Alleen op het toestel | Alleen op het toestel | Alleen op het toestel | **Ja, op de pagina** |

De huidige uitrol bouwt nu al drie oude proefversies mee (`/light-r06d/`, `/light-r08/`, `/ent-r02/`). Dat is precies het nadeel uit de eerste kolom: meer bouwtijd en meer redenen om te mislukken, voor proeven die inmiddels live zijn.

### Voorkeur

**Nu: de besloten kopie.** Er is niets nieuws voor nodig, alleen jij ziet hem en metingen blijven bewaard. Dit dekt ontwerp, spelverloop en vergelijken.

**Voor de laatste controle vóór een uitrol: een tweede repository met Pages.** Alleen omdat de Claude-app geen Chrome is. De bron is al openbaar, dus openbare toegang voegt geen nieuw risico toe. Cloudflare of Netlify is pas beter als een proef écht geheim moet blijven.

**Afgeraden:** een proefmap in de huidige site.

### Wat klaarstaat

`node scripts/staging.mjs <commit> --check` maakt van elke commit een proefversie zoals die live zou gaan, met beide edities.

- Eigen opslagnamen (`fehluwe.proef`), een zichtbaar label met de commit, niet vindbaar voor zoekmachines, het lamplicht van productie op elk adres.
- De bouw stopt als een van die aanpassingen niet precies één keer past.
- `staging.json` legt commit en controlegetallen vast; terugdraaien is dezelfde opdracht met de vorige commit.
- `--serve` toont hem lokaal, `--base /ander-pad/` maakt hem klaar voor een andere site.
- **Vandaag gecontroleerd op productie `17eafb09`:** beide edities starten zonder fouten, bewaren apart, en het echte opgeslagen spel blijft onaangeraakt.

**Niet gedaan, want dat vraagt je akkoord:** een tweede repository, Pages daar aanzetten, of iets aan de huidige uitrol wijzigen.
