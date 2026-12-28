# VIS-05G: van experiment naar productie, in losse stappen

> **Bijgewerkt door [REL-01](REL-01-voorstellen-en-staging.md):** de beoordeling van de 23 voorstellen daar is op inhoud gedaan en vervangt de tabel hier. De achterhal en overloop zijn een nieuwe stap 13.

**Stand 28 december 2026.** Er is niets samengevoegd en niets uitgerold. Elke stap hieronder vraagt een apart akkoord. Dit vervangt de volgorde uit [VIS-04B](VIS-04B-integratie-en-risicos.md).

## 1. Waar alles staat

| | Branch | Stand |
|---|---|---|
| **Productie** | `ccr-75ef4113-kfkimm` | `17eafb09`, 18 oktober. Sindsdien niet veranderd. **Elke push hierop zet het spel meteen online** |
| **Experiment** | `claude/vis-05-hall` | Ruim 90 commits voor op productie, 0 achter |
| Eerdere werkbranch | `claude/serene-ramanujan-glh1tc` | Opgegaan in `claude/vis-05-hall` |

**Verschil tussen experiment en productie:** ongeveer 14.000 regels in ruim 320 bestanden. Daarvan raakt een klein deel het gewone spel.

| Deel | Omvang | In het gewone spel? |
|---|---|---|
| `src/studio`: kamers, onderdelen, materialen | 4.000 regels | Nee, wordt pas geladen als erom gevraagd wordt |
| `src/review` en scripts: testversie en controles | 4.500 regels | Nee |
| Documentatie en beeld | 3.200 regels | Nee |
| `src/world`, `src/core`, `src/interactions` | 2.000 regels, 37 bestanden | **Ja** |

## 2. Het grootste risico van doorgaan op deze branch

**Wie de hele branch samenvoegt, verandert meteen het uiterlijk van het spel.** Het lichtveld, het reliëf en de betimmering van de eerste pilot (VIS-01) staan op deze branch standaard aan. Er zit dus een zichtbaar ontwerpbesluit verstopt in iets wat een technische samenvoeging lijkt.

| Risico | Gevolg | Wat ik voorstel |
|---|---|---|
| Techniek, licht en ontwerp zitten in dezelfde bestanden (`world.ts`, `manor.ts`, `estate.ts`) | Een onderdeel los terugdraaien kan niet meer | De branch **nooit in één keer** samenvoegen. Hij blijft bron en referentie |
| Productie verandert intussen | Conflicten op dezelfde bestanden | Nu nog nul: productie staat stil sinds oktober. Hoe langer dit duurt, hoe duurder |
| #137 zit ook in deze branch | Botst in 4 bestanden als #137 later in gewijzigde vorm binnenkomt | #137 eerst beoordelen, daarna pas de besparingen van VIS-03G |
| Alle nieuwe kamers staan in één branch | Beoordelen wordt ondoenlijk | Per kamer een eigen wijziging |

## 3. De vier eerdere pull requests

| PR | Wat | Nog nodig? | Controle op GitHub | Advies |
|---|---|---|---|---|
| **#139** | Bouwen op Ubuntu 24.04 | **Ja, als eerste** | Groen | Overnemen. Zonder deze kan geen enkele andere groen worden |
| **#138** | Twee kamerdelen verdwenen achter een dichte deur | **Ja.** Zit niet in de experimentele branch; de fout staat dus ook daar nog | Rood door #139 | Overnemen na #139 |
| **#140** | Een derde minder shaders bij de start | **Ja.** Staat letterlijk ook in de experimentele branch | Rood door #139 | Overnemen na #138 |
| **#137** | Minder driehoeken door vaste regels per kamer en deur | **Onbeslist.** De latere techniek (weglaten wat achter muren staat) doet deels hetzelfde en vindt meer | Rood door #139 | Open laten, zoals je besloot. Niet sluiten: de nieuwere techniek bouwt op zijn code |

De vier passen onderling zonder conflict, in elke volgorde. Dat is nu opnieuw gecontroleerd.
**Wat over #137 nog ontbreekt:** alle cijfers van de nieuwere techniek zijn gemeten mét #137 eronder. Of die zonder #137 genoeg oplevert, is niet bewezen.

**Oudere pull requests.** Er staan nog 19 open uit oktober.

| Groep | Nummers | Oordeel |
|---|---|---|
| Lampen en kamerlicht (LIGHT) | 101, 107, 110, 113, 114, 115, 118, 124 | Proeven die elkaar opvolgen. Het lichtveld kiest een andere weg. Kandidaat om te sluiten, na jouw blik op #118 en #124 |
| Ramen (WINDOW) | 63, 70, 72, 78, 80, 82 | #78 vat de eerste vier samen. Voor de vervolgkamers relevant: eerst vergelijken met wat al live is |
| Begroeiing (VEG, VIS-R01C) | 31, 65, 66 | Buiten dit traject. Laten staan |
| Overig | 9, 49 | 9 is een oude bibliotheekproef, 49 alleen documentatie |

Dit oordeel over de oudere groep berust op titel, doel en datum. Ik heb hun inhoud niet opnieuw getest.

## 4. Voorstel: dertien losse stappen

**T** is techniek zonder zichtbaar verschil, **Z** is zichtbaar en dus een ontwerpbesluit.

| | Stap | Soort | Hangt af van | Telefoon eerst? | Bewijs |
|---|---|---|---|---|---|
| 1 | #139, bouwen op Ubuntu 24.04 | T | – | Nee | Compleet |
| 2 | #138, twee kamerfouten | T | 1 | Nee | Compleet |
| 3 | #140, minder shaders | T | 1 | Nee | Compleet |
| 4 | **Geluid houdt de start niet tegen** (nieuw, 2 regels) | T | – | Nee | Compleet; past schoon op productie |
| 5 | Compacte opslag van vaste vormen | T | – | Nee | Compleet |
| – | *Telefoonmeting* | | | | *Ontbreekt* |
| 6 | Weglaten wat achter muren staat | T | – | **Ja** | Aantallen bewezen, snelheid op telefoon niet |
| 6b | **Van dichtbij naar ver tekenen** (nieuw, één bestand) | T | – | **Ja** | Rekentijd −16 tot −25% in software, beeld gelijk op samenvallende randen na |
| 7 | #137, of wat daarvan nog nodig is | T | 6 gemeten | **Ja** | Onvoldoende |
| 8 | Shaders voorbereiden onderweg | T | 3 | **Ja** | Alleen in software |
| 9 | Kamers uit een bestand laden | T | 6, 8 | **Ja** | Goed getest, nooit op telefoon |
| 10 | Lichtveld, reliëf en betimmering (VIS-01) | **Z** | 9 niet nodig | **Ja** | Beeld goedgekeurd als richting, uitrol niet |
| 11 | Woonkamer E+ Assets met gordijn B | **Z** | 6, 8, 9, 10 | **Ja** | Beeld goedgekeurd |
| 12 | Hal en trap (VIS-05F) | **Z** | 10, en 11 aanbevolen | **Ja** | Beeld goedgekeurd; verplaatst ook opgeslagen spelers op de oude trap |

**Stap 1 tot en met 5 hoeven nergens op te wachten.** Alles daarna wacht op één geldige telefoonmeting.

**Zo voer je een stap uit:** nieuwe branch vanaf productie, alleen de bestanden van die stap, volledige controle, beeldvergelijking van productie voor en na, samenvoegen na jouw akkoord, een dag laten staan. Terugdraaien is dan één commit.

**Wat ik afraad:** de woonkamer en de hal samen uitrollen. De hal raakt het opgeslagen spel, de woonkamer niet. Los van elkaar weet je bij een klacht waar je moet zoeken.

## 5. Wat onvoldoende bewezen is

- Snelheid van de vernieuwde kamers op een echte telefoon, op elke scherpte.
- Of #137 naast stap 6 nog iets toevoegt.
- Gebruiksrechten van FLW-D2-038. Het beeld is goedgekeurd, de administratie staat open.
- Berkenstudie FLW-D2-021: **artistiek door jou goedgekeurd op 28 december.** Gebruiksrechten nog open.
