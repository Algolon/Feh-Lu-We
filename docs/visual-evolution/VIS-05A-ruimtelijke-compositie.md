# VIS-05A, ruimtelijke compositie: de hoofdtrap

**Status: wacht op de keuze van de eigenaar (review 1).** Experimentele branch `claude/vis-05-hall`, begonnen op `a7cc974a`. Het gewone spel is niet veranderd: de trappen bestaan alleen in de testversie.
Zelf lopen: testversie, Meten, "Drie trappen". Maten: `src/review/stairPlans.ts`, één bron voor beeld, botsing, tests en tekeningen.

**Advies: B, de rechte trap.** Hij komt je vanuit het vestibule als enige met alle treden tegemoet, is het eenvoudigst te bouwen en maakt 4,1 meter wand vrij.

![Drie trappen en een variant](img/40-trappen.jpg)

## 1. Besluiten van de eigenaar (27 december 2026)

- Gordijn B (Veluws) is voorlopig de standaard van E+ Assets (`LGB`). De andere gordijnen blijven als vergelijking.
- Geen nieuwe ontwerpstudies voor de woonkamer.
- De hoofdtrap mag architectonisch en geometrisch veranderen, binnen het VIS-05-experiment.
- PR 139, 138 en 140 mogen in die volgorde worden samengevoegd, **tenzij dat automatisch een uitrol geeft**. PR 137 blijft open.
- Twee creatieve reviews. Na deze eerste stopt het werk tot de keuze is gemaakt.

## 2. De maten

| | Nu | **A** Behoudend | **B** Representatief | **C** Landhuis | **C2** Kwart onderaan |
|---|---|---|---|---|---|
| Vorm | Eén lange helling | Rechtuit, bordes halverwege | Rechte steek, twee brede begintreden | Langs de muur, bordes, kwartslag links | Zes treden, bordes, kwartslag, dan langs de muur |
| Optreden | 18 × 17,8 cm | 20 × 16,0 | 19 × 16,8 | 19 × 16,8 | 19 × 16,8 |
| Aantrede | 50 cm | 30 | 29 | 29 | 29 |
| 2 × optrede + aantrede | 86 | 62 | 63 | 63 | 63 |
| Helling | 20° | 28° | 30° | 30° | 30° |
| Breedte | 1,87 m | 1,87 | 2,20 | 1,50 | 1,50 |
| Vrije oostwand | 0,3 m | 2,5 | 4,1 | 5,0 | 4,3 |
| Looptijd hal naar galerij | | 3,9 s | 3,3 s | 4,3 s | 3,4 s |

Maatstaf: optrede hoogstens 18,8 cm, aantrede minstens 22 cm, vrije hoogte minstens 2,3 m (nieuwbouweisen, [Besluit bouwwerken leefomgeving](https://wetten.overheid.nl/BWBR0041297/2026-09-24)) en 2 × optrede + aantrede tussen 57 en 63 cm ([Joost de Vree](https://www.joostdevree.nl/t/trap)). Een landhuistrap hoort daar ruim binnen te blijven. Voor de hoogte van de leuning vond ik geen eis in deze bronnen; die is gelijk aan nu.

Plattegronden en doorsneden: [A](img/41-plan-A.jpg) · [B](img/42-plan-B.jpg) · [C](img/43-plan-C.jpg) · [C2](img/44-plan-C2.jpg). De trap van nu: [plan](img/45-plan-nu.jpg).

## 3. Oordeel per trap

**A. Behoudend.** Loopt goed en verandert het minst. Vult nog bijna de hele wand en staat vanuit het vestibule schuin achter de deurpost. Een betere versie van hetzelfde probleem.

**B. Representatief.** Vanuit het vestibule zie je alle treden van voren: de trap nodigt uit. Eén steek langs een muur is ook constructief het eenvoudigst. Zwak punt: de zijkant is een kaal vlak van vijf meter. Zonder panelen, kast of nis wordt dat de nieuwe lelijkste muur.

**C. Landhuis.** Het dichtst bij de concept-art, en de enige die vanaf de voordeur echt in beeld is. Maar wat je ziet is vooral de dichte wand onder het tweede deel. Er is een nieuw stuk galerij nodig, de aansluiting boven heeft vier palen op korte afstand en de doorgang naar de keuken verdwijnt half achter de trap. Meer trap dan deze hal nodig heeft.

**C2. Kwart onderaan.** Het bordes laag bij de grond is huiselijk en de eerste treden wijzen naar de woonkamer. De bovenkant blijft zoals hij is. Hij steekt het verst de hal in: de voet staat 17 cm van de loper, die dan moet opschuiven. **Tweede keus, en de beste als een bordes gewenst is.**

Afgewezen vóór het bouwen: een trap in het midden van de hal. Die blokkeert de as naar de lobby en wordt een paleis of hotel.

## 4. Wat geen van de trappen oplost

- **Het eerste beeld vanaf de voordeur.** De glazen deuren zijn 2,4 m breed. Daardoor zie je ter hoogte van de voet van B alleen tot x 92,3; de trap begint op 92,7. **Correctie op het vooronderzoek,** waarin stond dat de voet vanaf de voordeur in beeld zou komen: dat geldt alleen voor de brede begintreden. Een opening van ongeveer 3,4 m zou de voet wel tonen (tot x 93,3). Dat is berekend en niet gebouwd; ENT-GLASS-R01 is goedgekeurd, dus dit vraagt een eigen besluit.
- **Vanuit de bibliotheek** zie je de hal pas als je de deur uit bent: het open deurblad staat ervoor. Camera "bibliotheek" staat daarom net buiten de deur.
- **De galerij zweefde.** In alle studies draagt nu een ligger met schoren vanaf de westmuur, met één paal bij de trap en geen paal in de zichtlijn. De ligger overspant 7,6 m en is een schets, geen berekening.

## 5. Afwijkingen van het levelplan

| Levelplan | Afwijking | Geldt voor |
|---|---|---|
| S01 op x 93,05–94,92, z 86,5–95,5 | Voet naar z 88,7 / 90,3 / 91,2 / 90,5. Breedte zie boven | A / B / C / C2 |
| Aankomst boven op x 93,05–94,92 | Zelfde plek, 0,33 m breder / 0,3 m smaller | B / C2 |
| Idem | Aankomst op x 90,0–91,4, met een nieuw stuk vloer van 1,4 × 1,4 m voor de galerij | C |
| Geen draagconstructie onder de galerij | Ligger, schoren en één paal | Alle |

Kamers, deuren, verdiepingshoogten, bediening en spelplekken zijn niet veranderd.

## 6. Getest

`node scripts/vis-05-stairs.mjs loop uitvoer A|B|C|C2` laat de echte speler lopen, met de botsingen van de studie.

| | Uitkomst, alle vier |
|---|---|
| Op en af: lopen, rennen, slingeren langs de leuning, bij 60, 30 en 15 beelden per seconde | 18 van 18 |
| Vanaf elke 30 cm van de trap in 24 richtingen rennen | Nergens door een leuning, in een muur of van een rand |
| Vrije hoogte boven de looplijn | Minstens 2,85 m |
| Keuken, eetkamer, lobby, galerij oost en biljart bereikbaar | 5 van 5 |
| Bewaard op de oude trap (108 plekken) | Met overzetten staat iedereen goed. **Zonder overzetten zitten 57 tot 93 van de 108 vast of vallen** |

Bij de definitieve trap hoort dus een kleine omzetting bij het laden: `moved()` zet een speler op dezelfde hoogte op de nieuwe trap. Een eenheidstest vond daarin een fout, die is hersteld: wie op de bovenste vijf centimeter had bewaard, viel bij C ruim een meter. De opslag zelf verandert niet.

Met de duimknop op een nagebootst telefoonscherm komt de speler op alle vier boven. Niet getest: echte telefoons.

## 7. Kosten

Vaste benchmark van VIS-04B (`STAIR=B node scripts/bench.mjs LGB low binnen,loop,huis`), 439 beelden. Een studie kan niet samen met "achter muren weglaten", omdat zij de oude trap uit bestaande vormen snijdt. Daarom staat hier het verschil met de hal van nu **onder dezelfde omstandigheden**. De absolute getallen liggen daardoor boven het budget, ook zonder nieuwe trap.

| Zwaarste beeld | Driehoeken binnen | Tekenopdrachten binnen | Vormen op de kaart |
|---|---|---|---|
| Nu, zonder weglaten | 872k | 201 | 131,2 MB |
| A | +2k | +7 | +2,7 MB |
| B | −4k | +8 | +2,0 MB |
| C | +7k | +8 | +3,4 MB |
| C2 | +5k | +7 | +3,0 MB |

Ter vergelijking: met weglaten is `LGB` 582k en 123 binnen. De trap zelf telt nauwelijks. De extra tekenopdrachten komen doordat een studie als los voorwerp boven op de hal ligt; gebouwd in de hal gebruikt de trap de materialen die er al zijn. **Dat laatste is een verwachting en wordt in VIS-05B gemeten.** De budgetten zijn niet veranderd. Eerste beeld, laadtijd, shadervoorbereiding en haperingen zijn voor een schets niet gemeten; dat hoort bij de uitgewerkte trap.

## 8. Wat een keuze raakt

`src/world/manor.ts` (trap, leuningen, botsing), `src/world/hallJoinery.ts` (trapwand, lambrisering), `src/slice/placement.ts` (vrije ruimte en routes), `scripts/e2e.mjs` (looproutes), `src/core/relocate.ts` (bewaarde plekken), licht- en kamerbestanden (opnieuw berekenen). Bij C ook de galerijrand en vloer. Bestaande asset-ID's blijven.

De donkere vegen op muur en vloer in de beelden zijn het oude berekende licht, waarin de oude trap nog staat. Ze verdwijnen bij het opnieuw berekenen. De wandlamp bij de oude trap mist in de studies zijn kapje; ook dat is een gevolg van het uitsnijden en geen ontwerp.

## 9. Samenvoegen van PR 139, 138 en 140: gepauzeerd

**Elke merge zet het spel automatisch online.** Alle drie de PR's gaan naar de standaardbranch `ccr-75ef4113-kfkimm`, en `.github/workflows/deploy-pages.yml` rolt elke push daarop uit naar GitHub Pages. De uitrolgeschiedenis bevestigt dat. Volgens de afspraak is er daarom niets samengevoegd.

| | Stand | Inhoud | Controle |
|---|---|---|---|
| 139 | `a0567c79` | Alleen de GitHub-controle | Groen |
| 138 | `c06fea06` | Twee fouten met zichtbaarheid | Rood, alleen door het probleem dat 139 oplost |
| 140 | `58356004` | Snellere start | Rood, zelfde oorzaak |

Geen onverwachte wijzigingen. **Lokaal samengevoegd:** geen conflicten, typecontrole goed, 535 van 535 tests, budgettest 4 van 4, productiebuild goed. De browserspeltest is op deze combinatie niet gedraaid.

Mogelijkheden:
1. **Aanbevolen:** de eigenaar stelt bij Settings, Environments, `github-pages` in dat een uitrol eerst goedkeuring nodig heeft. Daarna controleert een merge alles, maar wacht de uitrol.
2. De eigenaar keurt de uitrol van deze drie goed.
3. `[skip ci]` in de merge. Afgeraden: slaat ook de controles over, en de volgende push rolt alsnog alles uit.

Terugval: de standaardbranch staat nu op `17eafb09`. Een `git revert` van de merge herstelt elke stap apart; het gewone uitrolproces zet die versie terug.
