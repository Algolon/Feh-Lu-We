# VIS-04B: drie gordijnen

**Keuze: B, Veluws.** E+ Assets zelf is niet veranderd en blijft de referentie. De drie staan als aparte varianten in de testversie.

![Vier gordijnen naast elkaar](img/38-gordijnen.jpg)

## 1. Wat er beter is dan in E+ Assets

| | E+ Assets | Nu, alle drie |
|---|---|---|
| Hangen | Doek van één maat, gerimpeld | Doek van echte breedte, bovenaan in vaste plooien genomen, aan ringen |
| Plooien | Smal en gelijkmatig | Beginnen bij de ring en lopen onderaan uit elkaar |
| Gewicht | Hangt recht | Valt over de vensterbank en rust op de vloer |
| Vloer | Rechte zoom | Zoom rust op de planken, met een lichte knik |
| Rail | Ringen op vaste afstand, losse steuntjes | Ring met haak boven elke plooi, steunen met een plaat tegen de muur |
| Variatie | Panelen lijken op elkaar | Vier verschillende panelen |
| Tegenlicht | Nauwelijks | Doek voor het raam wordt lichter en warmer |

**Eerlijk:** van de andere kant van de kamer is het verschil bescheiden. Vanaf twee meter zie je het meteen.

## 2. De drie

| | A Klassiek | **B Veluws** | C Landhuis |
|---|---|---|---|
| Stof | Effen, fijne streep van de weving | A, met een geweven rand van varen en heide langs de open kant | Blokpatroon over het hele doek |
| Op afstand | Rustig | Rustig, net als A | Onrustig naast kleed en tegels |
| Dichtbij | Netjes, maar kan in elk huis hangen | **Iets te ontdekken, en van deze plek** | Mooi weefsel |
| Risico | Geen | Rand kan te klein zijn om op te vallen | Fijn patroon kan op een telefoon gaan flikkeren |
| Extra kosten | 0 | 1 laag in de stoffenplaat, 0,3 MB | Idem |

**Waarom B:** de woonkamer heeft al veel patroon. Een rustig doek met een rand die je pas van dichtbij leest, past bij hoe het huis zijn verhaal vertelt. A is het goedkope alternatief als je de rand niet mooi vindt.
Geen eikenblad: dat motief blijft voorbehouden aan plekken waar een balk rust.

De rand is een eigen ontwerp. Het blokpatroon van C is geïnspireerd op Nederlands pellengoed ([Rijksmuseum, damast](https://www.rijksmuseum.nl/en/collection/BK-1971-249), [Rijksmuseum, pellenpatroon](https://www.rijksmuseum.nl/en/collection/object/BK-1980-470-B--1e5ceae945cb154e78277470a02f7657), [TextielMuseum](https://textielmuseum.nl/en/damast-weaving-and-laundry/)); de indeling is zelf getekend.

![Licht door de dag](img/39-gordijnen-licht.jpg)

## 3. Kosten en controle

| | E+ Assets | Met B |
|---|---|---|
| Zwaarste beeld binnen | 577k / 123 | 582k / 123 |
| Shaderprogramma's | 144 | 144 |
| Kamerbestand | 1,44 MB | 1,48 MB (grens 1,5) |

Per paneel 1.250 driehoeken, van ver 300. Doorsteken en zweven: 0 vondsten. Achter muren weglaten: 211 beelden vergeleken, 0 verschillen. Objecten, lampen, minder beweging en loopruimte: alles goed. Het spel met gordijn B: van begin tot eind 2/2, botsing en opslaan 21/21, aanraken 12/12, regressie 12/12.

**Drie dingen om te weten**
- Om ruimte te maken voor breder doek zijn in deze varianten twee prenten op de zuidmuur kleiner en staan het vondstentafeltje en de kist iets anders. In E+ Assets niet.
- Het wijnrood is gebleven. Een zachtere kleur is gratis; dat is een smaakkeuze die ik bij jou laat.
- Het kamerbestand is nu vol.

Maken: `node scripts/assets/curtains.mjs`. Test: `tests/vis-04b-curtains.test.ts`.
