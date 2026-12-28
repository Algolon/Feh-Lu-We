# VIS-04B: advies voor telefoons

> **Vervangen door [PERF-01](PERF-01-telefoonmeting.md).** Daar staan je nieuwe meting, wat die bewijst en het voorstel voor drie standen. Dit document blijft als geschiedenis.

**Stand:** er is nog geen meting van E+ of E+ Assets op een telefoon. Er is één oude meting, van het huidige spel. Alles hieronder is voorbereiding. **Er is geen nieuwe kwaliteitsstand ingevoerd.**

## 1. Wat we van de oude meting mogen gebruiken

26 december, Adreno 830, beeld 360 × 622, scherpte 1 van 3, Laag: gemiddeld 119 beelden per seconde, mediaan 8,3 ms.

- Dat is de grens van het scherm. We weten dus niet hoeveel ruimte er over is.
- **De telefoon werd tijdens de meting 26% trager.** Door warmte, spaarstand of iets op de achtergrond. Als vergelijking tussen versies is deze meting daarom niet bruikbaar; dat had ik eerder scherper moeten zeggen.
- Het is een sterke telefoon. Over een gewone telefoon zegt hij weinig.

**Fout gevonden in de meetknoppen.** Beeldkwaliteit, de proef met muren en de duurtest maten altijd E+, ook als je E+ Assets had gekozen. Dat is hersteld: ze meten nu wat jij hebt aanstaan, en de uitslag noemt de variant, het gordijn, de build en de beeldmaat.

## 2. Zo meet je, samen ongeveer 25 minuten

Vooraf: telefoon **koel en niet aan de lader**, batterij boven 50%, spaarstand uit, **liggend**, andere apps dicht. Tussen de metingen een paar minuten rust.

| # | Kies | Knop | Duur | Beslist |
|---|---|---|---|---|
| 1 | – | Meting: woonkamer A, E, E+ en E+ Assets | 5 min | Kost E+ Assets te veel? |
| 2 | **E+ Assets, gordijn Veluws** | Meting: beeldkwaliteit | 6 min | Scherpte, randen, schaduw |
| 3 | idem | Meting: achter muren weglaten | 3 min | Is dat rekenwerk het waard? |
| 4 | idem | Duurtest: 10 minuten | 10 min | Wordt hij warm en trager? |

Na elke meting: **Bewaar voor Claude.** Wil je maar één ding doen, doe dan 2.

**Hoe ik controleer of er echt gemeten is wat er staat** (`scripts/phone-check.mjs`): ik speel de meting hier na met dezelfde versie, beeldmaat en instellingen. Driehoeken en tekenopdrachten horen bij de variant, niet bij de telefoon. Wijken ze meer dan 2% af, dan stond er iets anders. Ook afgekeurd: onderbroken metingen, en meer dan 15% vertraging tijdens de meting.

## 3. Advies per onderdeel

| Onderdeel | Voorlopig advies | Reden | Wat het omgooit |
|---|---|---|---|
| **Scherpte** | 1,5 | Grootste zichtbare stap: tegels en nerf worden leesbaar. 2 is alleen naast elkaar te zien en kost bijna twee keer zoveel punten | Mediaan boven 13 ms op 1,5: dan 1,25 |
| **Zachte randen** | Aan | Trapjes langs balken en roeden kruipen bij het lopen. Dat stoort meer dan een iets lagere scherpte | Kost het meer dan 2 ms: uit bij scherpte 2 |
| **Schaduw** | Alleen het vooraf berekende licht | In deze kamer vrijwel geen verschil te zien, wel 60 tot 75% extra driehoeken in dat beeld | Kamers zonder berekend licht: die zien er dan kaal uit |
| **Materiaal** | Zoals Laag: stoffenplaat 256, weerspiegeling alleen op glazuur en metaal | De grotere plaat zie je pas binnen een halve meter; spiegeling op hout was de duurste post | Hout blijkt goedkoop op een videokaart |
| **Vast tempo** | 60 beelden per seconde | Dit is een rustig verkenningsspel. Stabiel 60 is beter dan wisselend 80 tot 120, en spaart warmte en batterij | Jouw oordeel bij het lopen |
| **Lang spelen** | Duurtest is beslissend, niet de korte meting | Een telefoon houdt zijn topsnelheid vaak maar een paar minuten vol | – |

## 4. Mogelijke standen (voorstel, niet gebouwd)

| | Laag, nu | **Midden, voorstel** | Hoog, nu |
|---|---|---|---|
| Scherpte | 1 | 1,5 | tot 2 |
| Zachte randen | uit | aan | aan |
| Schaduw per beeld | uit | uit | aan |
| Stoffenplaat | 256 | 256 | 512 |
| Tempo | scherm | 60 | scherm |
| Beeldpunten | 1× | 2,25× | tot 4× |
| Bedoeld voor | Oude telefoon | Gewone en goede telefoon | Computer |

Hoog tekent hier tot 1,4 miljoen driehoeken en 363 opdrachten. **Dat is geen stand voor telefoons.** Midden bouwt daarom op Laag, niet op Hoog.

**Zelf bijsturen** (later, alleen als de duurtest het vraagt). Alleen de scherpte mag meebewegen, in drie stappen: 1,5, 1,25 en 1. Omlaag als drie seconden lang meer dan 5% van de beelden te laat komt; pas omhoog na dertig rustige seconden; nooit tijdens het lopen door een deur.
Meubels, licht en materialen blijven altijd gelijk. **Wat ik afraad:** onderdelen laten verdwijnen als het te traag gaat. Dat zie je, en het breekt het vertrouwen in de ruimte.

## 5. Beslisregels als de meting er is

| Uitslag E+ Assets op scherpte 1,5 | Dan |
|---|---|
| Mediaan onder 11 ms en duurtest onder 15% trager | Midden voorstellen zoals hierboven |
| 11 tot 14 ms | Midden met scherpte 1,25; hout zonder spiegeling proberen |
| Boven 14 ms | Laag houden, en eerst onderzoeken wat er per beeldpunt kost |
| Goed bij de start, slecht na tien minuten | Zelf bijsturen wordt nodig |
| Weglaten achter muren is trager | Die techniek uit op telefoons, budget opnieuw bekijken: zonder is het 765.000 tot 796.000 |

**Eén telefoon is geen norm.** Voor een definitieve stand heb ik minstens ook een toestel van drie tot vijf jaar oud nodig.

## 6. Nieuwe meting met één knop (VIS-05F)

De startknop **Meting starten** vervangt de vier losse metingen hierboven voor de hal. Duur ongeveer 12 minuten; de pagina laadt zichzelf twee keer opnieuw.

| | |
|---|---|
| Versies | Verfijnde hal, huidige spel, definitieve hal, verfijnde hal met gewone woonkamer, en ter controle nog eens de verfijnde hal |
| Scherptes | 1 met harde randen, 1,5 met zachte randen, 2 met zachte randen |
| Route | 97 m lopen: voorplein, hal, trap op, trap af, woonkamer; deuren gaan onderweg open |
| Per ronde | Gemiddelde FPS, P50, P95, P99, haperingen boven 50 ms, verloop in vijf stukken, echte beeldmaat, instellingen, geheugen |
| Apart geteld | Opbouwen van de wereld, eerste gebruik van alle materialen, en gewoon tekenen |
| Beveiliging | Een gestoorde ronde gaat over. Eerste en laatste ronde van elk deel zijn gelijk; verschillen ze meer dan 15%, dan werd de telefoon warm |

**Wat vast staat:** de meting zelf werkt, nagespeeld in software met 15 rondes. **Wat niet vast staat:** elke uitspraak over snelheid. Er is nog geen telefoonmeting van de hal.

**Hoe we de uitslag lezen**

| Uitkomst op jouw telefoon (Adreno 830, sterk) | Dan |
|---|---|
| P95 onder 18 ms op scherpte 2 | Stand Hoog kan scherpte 2 krijgen; voor gewone telefoons blijft 1,5 het voorstel |
| P95 onder 18 ms op 1,5, niet op 2 | 1,5 met zachte randen; meest waarschijnlijk, gezien je voorkeur voor een rustige 60 |
| Ook 1,5 lukt niet | Eerst zoeken wat het beeldpuntwerk zo duur maakt, vóór een volgende kamer |

Een gewone of oudere telefoon is naar schatting twee tot vier keer zo traag. Dat is een aanname over klassen toestellen, geen meting. Hij is te toetsen door dezelfde knop op één toestel van een paar jaar oud in te drukken.
