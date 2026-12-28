# FLW-VISUAL-EVOLUTION-01: pilot aankomst → vestibule → hal

Status: **pilot klaar voor beoordeling door de eigenaar.** Niet gemerged, niet uitgerold. Vergelijkingsbasis: productie `17eafb0`.
Alles is omkeerbaar: `?ve=0` toont het oude beeld; `?ve=field`, `?ve=relief`, `?ve=joinery` (of combinaties) tonen losse onderdelen.

Vervolg: [prestaties, materiaal en vorm](VIS-01B-02.md), daarna [ruimte, vormen en de woonkamer](VIS-02CDE.md), [herstel, laadtijd en woonkamer D](VIS-02FGH.md), [stabilisatie en kamers later laden](VIS-02IJ.md).

**VIS-03, eigen gezicht:** [audit](VIS-03A-audit.md) · [Art Direction Guide](VIS-03B-art-direction-guide.md) · [woonkamer E](VIS-03C-woonkamer-e.md) · [productie en prestaties](VIS-03D-productie.md) · [bewijs en oordeel](VIS-03E-oordeel.md) · [identiteit en E+](VIS-03F-identiteit-en-verfijning.md) · [technische consolidatie](VIS-03G-technische-consolidatie.md) · [inventaris van E+](VIS-03G-assets.md)

**VIS-04, materiaal en onderdelen:** [E+ Assets](VIS-04A-assets.md) · [techniek en voorstellen](VIS-04A-techniek.md)

**VIS-04B, werkwijze:** [gordijnen](VIS-04B-gordijnen.md) · [**productiehandleiding**](VIS-04B-productiehandleiding.md) · [benchmark](VIS-04B-benchmark.md) · [mobiel advies](VIS-04B-mobiel-advies.md) · [volgorde en risico's](VIS-04B-integratie-en-risicos.md)

**VIS-05, hal en trap:** [vooronderzoek hal](VIS-05-vooronderzoek-hal.md) · [drie trappen, review 1](VIS-05A-ruimtelijke-compositie.md) · [aankomst en trap, laatste studie](VIS-05A2-aankomst-en-trap.md) · [de definitieve hal](VIS-05BE-definitieve-hal.md) · [**de verfijnde hal**](VIS-05F-verfijning-hal.md)

**VIS-06B t/m E, PERF-01, REL-01:** [de definitieve achterhal en overloop](VIS-06BE-definitieve-achterhal.md) · [wat je telefoonmeting bewijst, en drie standen](PERF-01-telefoonmeting.md) · [23 open voorstellen en een proefomgeving](REL-01-voorstellen-en-staging.md)

**VIS-05G en VIS-06A:** [waarom de testversie bleef laden, en de nieuwe telefoonmeting](VIS-05G-laden-en-meten.md) · [van experiment naar productie, in losse stappen](VIS-05G-consolidatie.md) · [achterhal en overloop, drie richtingen](VIS-06A-achterhal-overloop.md)

## 1. Diagnose

| | |
|---|---|
| **Beschermen** | Bomen en ondergroei, BOSLUST-deur, verhoudingen en raamdetail van het huis, props, lucht, lichtstabiliteit (LIGHT-R08), leesbaarheid van puzzels. |
| **Grootste gemis** | Licht zonder plaats: op Low geen schaduw, geen hoekdonkerte, geen raamlicht. Kamers waren gelijkmatig verlichte dozen, meubels zweefden. |
| **Verder** | Kale hal vergeleken met de concept-art; vlak voorplein in dezelfde waarde als de gevel; bijna zwarte houten plafonds; stippellijnen langs elke plint en kroonlijst. |
| **Bijgestelde aanname** | "Meer geometrie en betere texturen" is niet het knelpunt. Productie zit al boven het eigen driehoeksbudget; het tekort zat in licht. |
| **Gevonden fout** | Op High lekte zon door muren: grote valse lichtvlakken in hal en bibliotheek. |

## 2. Richting in regels

1. **Licht heeft een plaats.** Kamers worden lichter naar ramen toe en donkerder in hoeken. Licht hangt nooit af van camera of speler.
2. **Warm binnen, koel buiten,** en dat contrast groeit naar de avond.
3. **Waarde vóór detail.** Eerst grote licht-donkervlakken, dan pas textuur. Gevel lichter dan het grind ervoor.
4. **Eén datumlijn per ruimte.** Hal en vestibule: eiken lambrisering op 0,80 m, dezelfde als in de eetkamer.
5. **Constructie is zichtbaar.** Balken dragen, een fries markeert de verdieping, de kroonluchter hangt aan een balk.
6. **Materiaal reageert:** voegen vangen strijklicht, geboende vloeren spiegelen vaag. Nooit plasticglans.
7. **Geen sierrichel dunner dan een pixel** op telefoonafstand; liever één schuin vlak.
8. Geen filters, geen fotorealisme, geen ruis als detail.

## 3. Wat is er gebouwd

| Onderdeel | Keuze | Wat het doet |
|---|---|---|
| **Lichtveld** `lightField.ts`, `scripts/lightfield/` | Vervangt het dimmen op basis van camerapositie | Schaduw, hoekdonkerte en daglicht van huis en voorplein, vooraf berekend uit de echte spelscène in één 3D-textuur (25 cm). |
| **Materiaalrespons** `relief.ts` | Verbetert | Bestaande textuur als hoogte gelezen; vage vloerglans. Op Low alleen reliëf op gevelsteen en tegels. |
| **Haltimmerwerk** `hallJoinery.ts` | Hergebruikt `wainscot` uit de eetkamer | Lambrisering, trapwand, fries en balken in bestaande materiaalbatches. |
| **Lijstprofielen** `arch.ts` | Refactor | Eén schuin profiel in plaats van gestapelde latten: stippellijnen weg, minder driehoeken. |
| **Voorplein** `arrivalStudy.ts` | Verfijnt | Warmer, iets donkerder grind met een ingereden ring rond de plantenbak. |

Bij een laadfout van het lichtveld blijft de vorige verlichting staan. Het bestand is eigen werk, gebakken uit deze repository.
Opnieuw bakken is nodig na wijzigingen aan muren, ramen of grote meubels (ongeveer 5 minuten): zie de kop van `scripts/lightfield/bake.mjs`.

**Alternatieven die op analyse afvielen (niet gerenderd):** schaduwkaarten op Low (verdubbelt ongeveer de draw calls), screen-space occlusie (kost een extra volledige
beeldpas en verschuift met de camera), lightmaps per vlak (vereist nieuwe UV's voor alle samengevoegde geometrie).

**Getest en afgewezen:** hetzelfde lichtveld bij BOSLUST. De deur wint iets, het bospad wordt alleen donkerder
([beeld](img/08-bos-test-negatief.jpg)). Dit is een techniek voor gebouwen, niet voor bos.

## 4. Bewijs

Zelfde camera, kijkhoek, venster en tijd; echte WebGL-beelden uit het spel.
[Hal](img/01-hal-low.jpg) · [Aankomst](img/02-aankomst-low.jpg) · [High](img/03-high-desktop-en-familie.jpg) 
[Per onderdeel](img/07-per-onderdeel.jpg) · [Buiten de pilot](img/04-buiten-de-pilot.jpg) · [Avond](img/05-avond.jpg) · [Neutraal en clay](img/06-neutraal-en-clay.jpg)

In de neutrale opname houdt de pilot zijn eigen binnenlicht; die vergelijking is daar dus niet volledig neutraal.

| Meting | Productie | Pilot |
|---|---|---|
| Driehoeken Low: hal / voorplein / bibliotheek | 852.984 / 1.079.650 / 874.356 | 853.330 / 1.079.996 / 871.724 |
| Draw calls Low: hal / voorplein / bibliotheek | 143 / 164 / 117 | 143 / 163 / 117 |
| Rekentijd Low (software-renderer): voorplein / hal / bibliotheek | 1,00 | 1,22 / 1,11 / 1,10 |
| Rekentijd High (software-renderer): voorplein / hal / bibliotheek | 1,00 | 1,07 / 1,11 / 1,11 |
| Shaderprogramma's in het landhuis | 129–137 | 147–157 (eerste keer laden duurt langer) |
| Download / videogeheugen | – | +686 KiB lichtveld, +5 kB script / +5,8 MiB |

De rekentijd is gemeten zonder grafische kaart, met ongeveer 10% ruis. Dat zegt iets over de verhouding, **niets over beeldsnelheid op een telefoon**.
Over alle 32 vergelijkbare camerastandpunten: −2.632 tot +346 driehoeken en hooguit 2 draw calls verschil.
Productie zat op veel plekken al boven het eigen budget (750.000 driehoeken, 150 draw calls). De pilot lost dat niet op.

**Gecontroleerd**

- Typecontrole, build, 539/539 unittests en 4/4 budgettests: geslaagd.
- 2.343 botsvlakken, 140 vloeren, 8 hellingen en 141 interacties: identiek aan productie. Familie-editie (2.342 en 140): ook identiek.
- Botsingen en opslag 21/21. Aanraakbediening en het scherm bij ontbrekende WebGL: geslaagd. Rooktest familie-editie: geslaagd (met aangepast browserpad).
- Browsertests met fouten: 3 lichttests (L1, L4, L5), 12 budgetmetingen en `walkthrough`. **Dezelfde fouten treden op in productie.** De
  walkthrough loopt vast omdat het script de verplaatste voordeur niet kent.
- De browsertests draaiden vóór de laatste glanscorrectie op hout (één getal); unittests, contract en beelden zijn daarna herhaald.

**Beslissingen onderweg:** zwevend stof geschrapt (weinig winst); reliëf op Low beperkt tot steen en tegels (rekentijd); houtglans gehalveerd
(maakte vloeren grijs-lila); lambrisering doorgetrokken in de entree-uitbouw (viel pas op in beweging).

## 5. Roadmap

| # | Stap | Waarom | Moeite | Risico |
|---|---|---|---|---|
| **Snel** | | | | |
| 1 | Pilot meten op een echte telefoon | Enige open vraag vóór adoptie | uren | geen |
| 2 | Open branch `perf-r03-b-window-outdoor-visibility` beoordelen | Pakt de bestaande overschrijding van het driehoeksbudget aan | uren | laag |
| **Fundament** | | | | |
| 3 | Lichtveld als standaard voor het hele huis, kamer voor kamer nagelopen | Werkt daar al; vooral bijstellen | 1–2 dagen | laag |
| 4 | Houtkleur: minder oranje-rood, meer spreiding | Hout is nu de dominante kleur in elke kamer | 1 dag | smaak: vraagt akkoord |
| 5 | Randen van het voorplein: blad, gras, bandensporen | Grootste resterende leegte buiten | 1 dag | laag |
| **Groter** | | | | |
| 6 | Keuken en eetkamer: plafond en hiërarchie zoals de hal | Nu nog het zwaarst en vlakst | 2–3 dagen | middel |
| 7 | Bos: eigen aanpak voor lichtplekken en diepte | Lichtveld werkt hier niet | onderzoek | middel |

## 6. Resterende tekortkomingen

- Het voorplein blijft overdag een grote lege vlakte.
- Lambrisering werkt op kleurcontrast; in de clay-render is de diepte op Low nauwelijks zichtbaar.
- Zonvlekken zijn op Low zacht (voxels van 25 cm). Tussen de zonnestanden 47° en 24° wordt gemengd, niet verschoven.
- Verplaatste meubels, deuren en opgepakte spullen veranderen het gebakken licht niet; alleen de voordeur is gekoppeld.
- Donkere meubels, zoals de maquettetafel, steken minder af tegen de lambrisering.
- De tegelglans is bescheiden, ver van de spiegeling in de concept-art.
