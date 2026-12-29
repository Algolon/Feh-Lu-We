# VIS-07A: biljartkamer en tuinsalon, drie richtingen

Status: **ruimtelijke studies, wacht op de keuze van de eigenaar.** Uitgangspunt: `86cdd08a` (VIS-06). Branch `claude/vis-07-biljartkamer`. Alleen in de reviewbuild; `STUDY.billiard` is leeg in het spel.

## Wat vaststaat
- `BUILD_BRIEF.md` noemt "additional rear room contains a pool/billiard table". De tafel stond dus oorspronkelijk beneden.
- BIL-R01 (PR #136) zette hem boven, om 1,40 m keuruimte en om hem vanuit de hal te zien. Rek, paneel, schetsen en lamp bleven beneden, "aparte volgende iteratie".
- Het type is een tafel met zes pockets, 1,90 × 3,50 m. Dat is geen standaardmaat.
- Kamer: 6,84 m breed, 4,69 m diep in de oosthoek (daarachter ligt de diensttrap), 5,49 m bij de glazen deur, 3,1 m hoog.

## Bevindingen
- **Puzzel.** De ballen zijn het antwoord op het paneel, met "raam bovenaan" (`[0,5,8]`). Beneden zit het raam in de noordwand en klopt dat. Boven zit het in de zuidwand; met dat raam bovenaan leest men `{0,3,8}`. Afgeleid uit de coördinaten. Niets aan de puzzel is gewijzigd.
- **Zichtbaarheid** is geen argument meer voor boven: sinds de glazen deur ziet men de kamer vanuit de achterhal.

## Richtingen (`S7A`, `S7B`, `S7C` in `src/review/bench.ts`)
| | A tuinkamer | B klassiek | C tuinsalon met biljart |
|---|---|---|---|
| Tafel | boven | beneden, 1,90 × 3,50 dwars | beneden, 1,29 × 2,28 in de oosthoek |
| Vrije ruimte | n.v.t. | 1,39 lang, 1,67 kort | 1,40 oost, west open, **1,20 kort** |
| Rechte weg naar de tuin | vrij | **nee**, om de tafel heen | vrij |
| Hal, kamer open (Laag) | 619k / 139 | 624k / 138 | 620k / 138 |
| Hal, alle deuren open | 650k / 147 | 655k / 145 | 651k / 147 |

Nu: 593k / 135 en 620k / 143. Budget 750k / 150. Verse start per variant; tussen metingen schommelt het aantal opdrachten enkele stuks (hoogste gemeten: 149). Wie zonder herladen wisselt, krijgt tot vier opdrachten extra, ook bij VIS-06; oorzaak niet uitgezocht. Vormen in geheugen +3 tot +5 MB, texturen gelijk.

**Advies: C.** De zevenvoetstafel is daarbij een echte maatwijziging. De grote tafel past in de oosthoek niet met eerlijke speelruimte. Aan de korte kanten hoort in C een korte keu.

Een vierde richting is niet gebouwd. De tafel in C een kwartslag draaien geeft 1,70 m langs de lange kanten, maar steekt ongeveer 0,5 m in de looproute.

## Tafelstudie (`src/studio/billiard.ts`, gelijke maat 1,90 × 3,50)
Bestaand 2.804 driehoeken / 3 opdrachten; B 10.557 / 4; C 74.521 / 4. Advies B: het verschil met C is in het spel nauwelijks te zien.

## Hergebruik
Ongewijzigd: stoelen, bank, bankje, potten en planten, tegels, houtplaat, prenten, glasdeuren. Aangepast: lamp, keurek, lambrisering, visgraat. Nieuw: tafel, keu, ballen, cassettezoldering, latwerk (A), zithoek boven. Geen nieuwe texturen, geen nieuwe rendertechniek.

## Open bij de definitieve bouw
Lichtveld voor deze kamer (nu oogt hij 's avonds door de glazen deur koeler dan van binnen); licht bij de zithoek boven; enkele tekenopdrachten terugwinnen.

## Zelf nadoen
`scripts/vis-07-studie.mjs` (beelden), `vis-07-tafel.mjs`, `vis-07-plattegrond.mjs`, `vis-07-meting.mjs last|lopen`, `vis-05-hal-film.mjs … tuin`.

## In dezelfde branch
- Telefoonmeting: `achterhal-berken.webp` ontbrak (404). Een ontbrekend bestand stopt de meting nu met een melding.
- Meetpaneel: knop "Scherpte 2 met zachte randen". Geen standaard gewijzigd.
- Wandlamp bij de badkamer op de overloop gedimd, alleen in VIS-06.
