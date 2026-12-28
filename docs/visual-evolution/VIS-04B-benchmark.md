# VIS-04B: één meting voor elke versie en elke kamer

`node scripts/bench.mjs LEA low` telt voortaan alles op dezelfde plekken, met dezelfde deuren, looproutes en instellingen. Dit vervangt de losse tellingen uit VIS-03D, VIS-03G en VIS-04A.
De budgetten zijn niet veranderd: **750.000 driehoeken en 150 tekenopdrachten** in stand Laag, 1,5 MB per kamerbestand.

## 1. Waarom E+ eerst 548.000 / 124 had en daarna 465.000 / 149

Beide getallen klopten als telling. Ze telden iets anders. **De conclusie die ik er in VIS-04A aan verbond, klopte niet.**

| | VIS-03G: 548.000 / 124 | VIS-04A: 465.000 / 149 |
|---|---|---|
| Plekken | 252 blikken door het hele huis, drie deurstanden | 8 blikken in de woonkamer, één deurstand |
| Welk beeld | Het tweede na een sprong | **Het eerste na een sprong** |
| Gevolg | Hoogste driehoeken: hoek van de kamer met alle deuren open | Bijna de helft van de opdrachten is voorbereiding van materialen |

Direct na een sprong van de camera bereidt het spel ieder nieuw materiaal voor met één driehoek en één tekenopdracht. Dat gebeurt één keer. Het volgende beeld op dezelfde plek:

| Zelfde plek, zelfde blik | Eerste beeld | Tweede beeld |
|---|---|---|
| E+ | 465.000 / 149 | 465.000 / **71** |
| E+ Assets | 494.000 / 150 | 494.000 / **69** |

**Rechtzetting:** in VIS-04A schreef ik dat E+ Assets "precies op de grens van 150" zit. Dat was een meetfout van mij. Er is binnen ruimte voor 27 opdrachten, niet voor nul. Beide verslagen en de vergelijkingspagina zijn gecorrigeerd.

## 2. Het protocol

| Onderdeel | Vast |
|---|---|
| Binnen | 252 blikken in 19 kamers × deuren dicht, bibliotheekdeur open, alles open |
| Buiten | 13 plekken rond het huis × 8 richtingen × dezelfde deurstanden (312) |
| Wandeling binnen | Van de laan door de hal en woonkamer naar de bibliotheek, met draaiende deuren; elk vierde beeld (187) |
| Wandeling in de tuin | Voorplein, voordeur en om het huis (363) |
| Huis | Geheugen, shaderprogramma's, bestanden, en wat er per onderdeel in beeld staat |
| Instelling | 640 × 360, scherpte 1, Laag (of Hoog) |
| Voorbereiding na een sprong | Apart geteld. Tijdens het lopen telt álles mee |

Alle plekken staan in `scripts/bench/places.mjs`. Verandert daar iets, dan gaat het protocolnummer omhoog en zijn oude cijfers niet meer te vergelijken.

**Herhaalbaar:** E+ twee keer volledig gemeten geeft bij 1.114 beelden 1.104 keer exact hetzelfde, en 10 keer één tekenopdracht verschil. Een verschil van meer dan één opdracht is dus echt.

**Een tweede script telt iets hoger.** `occlusion-check.mjs` loopt dezelfde route, maar zet het weglaten bij elk beeld uit en weer aan om te vergelijken. Daar is het hoogste 600k / 137. Voor het budget geldt alleen de benchmark.

**Wat het niet zegt:** hoe snel een telefoon is. Tellingen zijn exact, tijden horen bij de telefoonmeting.

## 3. Uitkomsten, stand Laag

Hoogste driehoeken / hoogste tekenopdrachten (dat zijn meestal twee verschillende beelden).

| | A, het spel nu | E+ | E+ Assets | Met gordijn Veluws |
|---|---|---|---|---|
| Binnen, 252 blikken | 446k / 115 | 546k / 121 | 577k / 123 | 582k / 123 |
| Wandeling binnen | 436k / 117 | 517k / 123 | 538k / 123 | 547k / 123 |
| Wandeling tuin | 503k / 129 | 522k / 129 | 522k / 129 | 522k / 129 |
| Buiten, 312 blikken | 586k / **165** | 602k / **163** | 602k / **163** | 602k / **163** |
| Beelden boven budget | 1 | 1 | 1 | 1 |

A staat hier mét de technieken uit VIS-03G, dus zuiniger dan het spel dat nu online staat. Het ene beeld boven budget is steeds hetzelfde: vanuit de noordwesthoek van de tuin met élke deur van het huis open. De woonkamer voegt daar niets aan toe.

**Stand Hoog** heeft geen vastgesteld budget. Hier zit de schaduw in de telling: bijna elk object wordt daar twee keer getekend.

| Hoog | A | Met gordijn Veluws |
|---|---|---|
| Binnen | 1.155k / 372 | 1.373k / 363 |
| Wandeling binnen | 1.176k / 328 | 1.417k / 325 |
| Buiten | 1.093k / 299 | 1.062k / 273 |
| Texturen op de videokaart | 124 MB | 190 MB |

Hoog is dus geen kandidaat voor telefoons. Een middenstand moet van Laag vertrekken, niet van Hoog.

## 4. Hoeveel ruimte is er nog

| E+ Assets met gordijn | Nu | Grens | Over |
|---|---|---|---|
| Driehoeken binnen | 582k | 750k | **168k** |
| Tekenopdrachten binnen | 123 | 150 | **27** |
| Driehoeken buiten | 602k | 750k | 148k |
| Tekenopdrachten buiten | 163 | 150 | **−13** (één beeld), verder 5 |
| Kamerbestand woonkamer | 1,48 MB | 1,5 MB | **0,02 MB: vol** |
| Kamerbestand bibliotheek | 0,38 MB | 1,5 MB | 1,12 MB |

Voor de rest bestaat geen vastgestelde grens. Dit zijn de standen, met het huidige spel ernaast:

| | A | E+ | E+ Assets | Met gordijn | Kamers uit bestand |
|---|---|---|---|---|---|
| Vormen op de videokaart | 45,8 MB | 53,9 | 56,6 | 56,8 | **40,7** |
| Texturen op de videokaart | 59,6 MB | 98,4 | 101,1 | 101,4 | 89,7 |
| Shaderprogramma's | 108 | 140 | 144 | 144 | 146 |
| Texturen, aantal | 60 | 88 | 89 | 89 | 87 |
| Werkgeheugen, code + vormen | 38 + 137 MB | 43 + 190 | 44 + 201 | 44 + 205 | 43 + 174 |
| Opgehaald | 1,3 MB | 3,3 | 4,2 | 4,2 | 3,6 |

Bij "kamers uit bestand" zijn woonkamer en bibliotheek alleen in het geheugen als je in de buurt bent. Het zwaarste binnenbeeld is daar 354k / 126, omdat de telling springt en verre kamers dan nog een schets zijn.

**Waar het in één beeld zit** (E+ Assets, overzicht woonkamer): kamer 175k / 17, bibliotheek achter de open deur 114k / 7, begroeiing buiten 70k / 14, losse voorwerpen 53k / 20, huis zelf 46k / 8, andere binnendelen 34k / 6.

## 5. Zo blijven volgende kamers binnen het budget

1. **Driehoeken zijn nu niet de krapste post, tekenopdrachten wel.** De woonkamer kostte er maar 8 extra (115 → 123), omdat alles op vorm en materiaal is samengevoegd. Dat moet de regel blijven.
2. **De hal is de zwaarste plek voor tekenopdrachten.** De twee hoogste standen (123 en 122) staan op de galerij en in de lobby, niet in de woonkamer. Van hieruit zie je alle kamers tegelijk.
3. **Een kamer kost het meest als je er níet bent.** Achter een open deur telt hij volledig mee. De bibliotheek is van daaruit 114k. Een eenvoudigere vorm voor "gezien vanuit de kamer ernaast" is de grootste reserve, en staat al klaar als techniek.
4. **Texturen en shaders zijn gedeeld.** De stap van A naar E+ was duur (39 MB, 32 programma's). E+ Assets voegde daarna 2,7 MB en 4 programma's toe, en een gordijnmotief 0,3 MB en nul. De volgende kamer hoort op dat tweede niveau te zitten.
5. **De woonkamer is vol.** Nog iets toevoegen betekent iets anders kleiner maken, of het bestand splitsen in een deel "schil" en een deel "stoffering".

**Werkmaten per kamer (voorstel, geen nieuw budget):**

| Per kamer | Richtmaat | Onderbouwing |
|---|---|---|
| Driehoeken van dichtbij | tot 150k | Woonkamer: 175k; past, maar is de zwaarste van het huis |
| Driehoeken vanuit de buurkamer | tot 45k | Drie buren tegelijk blijven dan onder de 168k ruimte |
| Extra tekenopdrachten | tot 8 | Woonkamer deed het met 8 |
| Nieuwe shaderprogramma's | 0, hooguit 2 | Elke nieuwe kost starttijd |
| Eigen texturen | tot 3 MB | De rest komt uit de gedeelde platen |
| Kamerbestand | tot 1,2 MB | Laat 20% over voor verfijning; de woonkamer had dat niet meer |

**Twijfel bij deze maten:** ze zijn afgeleid van één rijke kamer. Na de hal weten we of ze kloppen.

## 6. Gebruik

```
npx vite build -c vite.review.config.ts --outDir dist-review && npx vite preview --outDir dist-review --port 4500 --strictPort
node scripts/bench.mjs LEA low                    # alles, ongeveer anderhalve minuut
node scripts/bench.mjs LEA,LGB high binnen,loop uit.json
LATE=1 node scripts/bench.mjs LEA                 # kamers uit een bestand
```

Het script stopt met een foutcode bij een verkeerde naam. Beelden boven budget staan met naam in de uitvoer, zodat je ze kunt nalopen.

## 7. De hal erbij (VIS-05F, 28 december 2026)

Zelfde vaste benchmark, stand Laag. Beide met woonkamer E+ Assets en gordijn B. Links de goedgekeurde hal, rechts de verfijnde. Budget: 750k driehoeken en 150 tekenopdrachten.

| Reeks | Beelden | HD, hoogste | HV, hoogste | Helft van de beelden, HD → HV |
|---|---|---|---|---|
| Binnen | 252 | 651k / 129 | 655k / **119** | 56 → 52 |
| Buiten | 312 | 690k / **169** | 678k / **148** | 64 → 60 |
| Vaste route | 187 | 597k / 130 | 596k / **119** | 83 → 77 |
| Route met tuin | 363 | 607k / 134 | 606k / **120** | 80 → 71 |
| Extra: zwaarste zichtlijn in de hal, alle deuren open | 45 | 600k / 144 | 599k / **133** | – |

- **Buiten staat nu ook het zwaarste beeld binnen het budget.** Dat was al vóór de hal te hoog (163) en werd door de hal 169.
- Het doel van 135 in huis is gehaald, met 2 over. Dat is krap: een volgende kamer moet zijn eigen ruimte meebrengen.
- Driehoeken veranderen nauwelijks. De winst zit in samenvoegen, niet in weglaten.
- Prijs: 4 shaderprogramma's meer (148 → 152). Vormen op de videokaart 62,5 → 59,5 MB.
- De punten uit hoofdstuk 4 gaan over de stand vóór de hal.
