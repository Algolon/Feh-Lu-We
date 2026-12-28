# VIS-05F: de hal verfijnd en technisch afgerond

**Besluit van de eigenaar, later op 28 december 2026: de verfijnde hal (`HV`) is de voorlopige artistieke kwaliteitsreferentie voor het huis**, met woonkamer E+ Assets en gordijn B Veluws. De eerder goedgekeurde hal (`HD`) blijft als historische referentie staan. Er komt geen nieuwe ontwerpronde voor de hoofdhal, behalve bij een aantoonbare fout of een nodige aansluiting op een buurkamer. De technische vrijgave voor telefoons volgt apart.

**Stand 28 december 2026:** gebouwd en gecontroleerd op de experimentele branch. Niet samengevoegd, niet uitgerold. De goedgekeurde hal (`HD`) is als ontwerp ongewijzigd; de verfijning (`HV`) staat ernaast. Bekijken: testversie, knop "Verfijnde hal (VIS-05F)".

![Eerste stap in de hal: goedgekeurd en verfijnd, dag en avond](img/55-hal-verfijnd.jpg)

## 1. Vastgelegde besluiten

| Goedgekeurd op 28 december 2026 | |
|---|---|
| Trap | Variant D, huidige ligging |
| Doorgang | Eik, 3,40 m, met bovenlicht |
| Vloer | Natuursteen, band rond de treden |
| Kleur | Gedempt groene panelen, blauwgrijze loper |
| Kroon | Bestaande vorm van klimmend eik |
| Kast | Ingebouwd onder de trap |
| Kunst | Vier seizoenen, FLW-D2-038, **onder voorbehoud van gecontroleerde herkomst en gebruiksrechten** |

**Herkomst van FLW-D2-038.** Het bestand draagt zelf een herkomstrecord (C2PA): gemaakt via de beelddienst van OpenAI op 9 oktober 2026 om 17:33:30 UTC, 50 seconden later opgeslagen in de projectbibliotheek. De controlesom klopt met het register.
Niet aangetoond: de handtekening van dat record is gelezen maar niet geverifieerd, en een schriftelijke verklaring over gebruiksrechten ontbreekt. De status blijft daarom "klaar voor beoordeling". Dit is geen juridisch oordeel.

**Bijgewerkt op 28 december 2026.** Twee zaken, los van elkaar:

| FLW-D2-038 | Stand |
|---|---|
| Artistiek | **Goedgekeurd door de eigenaar** |
| Administratief: herkomst en gebruiksrechten | **Open**, tot er een vastgelegde verklaring is |

## 2. De stenen aanzet: waarom hij op een podium leek

| Oorzaak, gezien vanaf spelafstand | Aanpak | Effect |
|---|---|---|
| De loper hield op waar het eik begint: twee trappen op elkaar | Loper loopt door tot op de onderste trede, op koperen roeden | **Grootste** |
| Eén gladde vorm: voegen onzichtbaar | Losse blokken, voeg van 3,6 mm, eigen tint en ruwheid | Groot van dichtbij, middel op afstand |
| Dikke ronde neuzen | Scherpere rand, slijtage alleen op de looplijn | Middel |
| Geen schaduw waar steen op vloer staat | Donkere aansluiting | Klein, maar het blok staat nu |
| Open spleet naast de treden; je keek in de holle trap. **Zat ook in de goedgekeurde hal** | Paneel sluit aan op het steen | Fout hersteld |

Een andere vorm met strakkere hoeken is gebouwd en vergeleken (`HS2`). Die leest sterker als podium en is afgewezen. De verhouding van de treden en de looproute zijn dus gelijk gebleven.

![Vier stappen van dichtbij](img/56-trapaanzet.jpg)

## 3. Licht

- **Kroon:** 30 cm lager en verlicht door zijn eigen kaarsen. Eik en messing zijn nu leesbaar van onderen, vanuit de vestibule en vanaf de galerij.
- **Wandlampen:** het spel laat hooguit drie lampen tegelijk echt schijnen. Daardoor kon een lamp branden zonder licht te geven. Vier vaste lampen in hal en vestibule hebben nu eigen berekend licht, gekoppeld aan hun bestaande schakelaar. Het maximum van drie is niet verhoogd. De bewegende lampen blijven voor wat je zelf aansteekt.
- **Overdag:** het plafond is neutraler; wanden en vloer zijn niet verkleurd.
- **Avond:** lichtplekken bij de lampen, donkere hoeken ertussen. Met kroon en tafellamp uit vind je je weg nog.

![Vier dagfasen, boven goedgekeurd, onder verfijnd](img/57-dagfasen-verfijnd.jpg)

## 4. Bewoning

Drie dingen: een opgevouwen plaid op de bank, een omgevallen laars, een paraplu in de kruik die er al stond. Een postbakje en een sleutelbos zijn geprobeerd en geschrapt: die lazen als aanwijzing.
De rode kratten zijn rustiger rood en één stapel staat iets gedraaid. Ze zijn nog steeds het roodst in de ruimte en hebben dezelfde botsing.

## 5. Vier seizoenen

Volgorde langs de trap omhoog: lente, zomer, herfst, winter. Van dichtbij scherp, passend in de lijst, zichtbaar bij het klimmen en bij het afdalen. Het kunstwerk is niet gewijzigd. Geen puzzel verwijst ernaar.

## 6. Techniek

| Zwaarste beeld | Goedgekeurd | Verfijnd | Grens of doel |
|---|---|---|---|
| Buiten | 169 | **148** | 150, budget |
| Binnen, alle deuren open | 144 | **133** | 135, doel |
| Binnen, vaste benchmark | 129 | **119** | 135, doel |
| Driehoeken, hoogste | 690k | 678k | 750k, budget |
| Deuren in beweging | 126 | 115 | – |
| Shaderprogramma's | 148 | 152 | – |

**Hoe:** zachte en harde lichtvlekken in één opdracht, één doorgang voor glas, lege verzamelingen weg, kleine verzamelingen met hetzelfde materiaal samen, en kelders niet tekenen voor wie ver weg in de tuin staat. Punt voor punt vergeleken: buiten hooguit 7 van 255 verschil, binnen 3, plus enkele punten in een kaarsvlam.

**Drie soorten kosten, los gemeten**

| Soort | Huidig spel | Goedgekeurde hal | Verfijnde hal |
|---|---|---|---|
| Wereld opbouwen | 11 tot 12 s | 16 tot 17 s | 12 tot 18 s |
| Eerste gebruik van alle materialen | 7 tot 11 s | 8 tot 15 s | 8 tot 17 s |
| Gewoon beeld, hal | ongeveer 195 ms | ongeveer 345 ms | ongeveer 360 ms |
| Gewoon beeld, woonkamer | ongeveer 230 ms | ongeveer 445 ms | ongeveer 465 ms |

Gemeten zonder videokaart. Alleen de verhouding telt, met een ruis van ongeveer 5% bij gewoon beeld; opbouwen en eerste gebruik schommelen te veel voor een vergelijking. De goedgekeurde en de verfijnde hal ontlopen elkaar weinig. Beide vragen hier per beeld bijna twee keer zoveel rekenwerk als het huidige spel. **Dat laatste is het grootste open risico, en alleen een telefoon geeft het antwoord:** een videokaart verwerkt beeldpunten heel anders.

Het nieuwe lamplicht maakte de hal eerst 8 tot 11% zwaarder per beeld. Door de vier lampen in één berekening te doen is dat 3 tot 7%, met hetzelfde beeld.

**Hersteld buiten de opdracht om:** wie vanuit de hal de woonkamer in keek, kon witte vlekken op de vloer zien, ook in de goedgekeurde hal. Dat heb ik in VIS-05 gemist. Oorzaak: een ongeldige kleur bij een vlak dat precies van opzij wordt gezien. Hersteld bij de bron, dus ook in `HD`. Alle andere beeldpunten bleven gelijk. Het gewone spel gebruikt dit onderdeel niet en heeft de fout niet.

**Fout in eigen werk, gevonden en hersteld:** de regel die kelders weglaat, hield ook het water van de vijver, de treden in het zwembad en de put voor ondergronds. Van ver ontbrak in de verfijnde hal dus de vijver. Mijn eerste vergelijking keek niet die kant op; `scripts/occlusion-check.mjs` met `OUTSIDE=1` wel. Water onder de open lucht telt nu niet meer als ondergronds, met een test (`tests/tight.test.ts`). Het gewone spel heeft deze regel niet.

## 7. Telefoon

Eén knop, 12 minuten: vier versies bij drie scherptes, met P50, P95, P99, haperingen, verloop en echte beeldmaat. Zie [mobiel advies](VIS-04B-mobiel-advies.md), hoofdstuk 6. De meting is in software nagespeeld en klopt. **Er is nog geen telefoonmeting van deze hal;** elke uitspraak over 60 beelden per seconde wacht daarop.

## 8. Controle

Op de eindcode, tenzij anders vermeld. Software, geen telefoon.

| Controle | Uitkomst |
|---|---|
| Hele spel met de verfijnde hal, voordeur tot eindbrief (`scripts/vis-05-hal-doorloop.mjs`) | 62 stappen, 31 aanwijzingen, uitgespeeld; `HD` en huidig huis ook |
| Weglaten van wat je niet ziet, buiten | 312 beelden, 0 verschillen |
| Idem, binnen | 24 beelden, 0 verschillen |
| Budget, vaste benchmark | 0 beelden erboven |
| Looproutes, trap op en af | 76 van 76 en 54 van 54 |
| Vrije hoogte | 2,28 m in de vestibule, 2,58 m op de galerij, 2,78 m eronder |
| Oude spelstanden op en rond de trap | 24 van 24, waaronder 366 plekken op de oude trap |
| Voorwerpen die zweven of door elkaar steken | 0 |
| Minder beweging | vuur zichtbaar en stil |
| Kamers laden en verlaten | 9 van 9, geen gaten |
| Losse tests | 664 van 664 |
| Gewoon spel, vóór en na dit pakket | 10 plekken, 0 verschil |
| Gewoon spel, volledige doorloop | 72 stappen, uitgespeeld |
| Familie-editie | goed |

De looproutes, spelstanden en voorwerpen zijn gedaan vóór de vijverreparatie; die raakt vormen en botsingen niet.

Eén bestaande controle is aangevuld: `believe` kent de kruik al als een voorwerp waar iets in hoort te staan, en de paraplu hoort daar nu bij. Geen test is afgezwakt.

**Fouten die er al waren:** het gewone spel haalt 78 van de 92 browsertests. Dezelfde 14 falen in de versie van vóór dit pakket: drie lichttesten (L1, L4, L5), acht budgetmetingen (zeven op stand Hoog, en op stand Laag het beeld vanaf het voorplein met 161 tekenopdrachten) en drie proeven met oude voorbeeldversies van woonkamer en BOSLUST. Eén budgetmeting op Hoog, bij het zwembad, schommelt rond de grens en faalde alleen in de oude versie.

## 9. Oordeel

| Wijziging | Zichtbaar | Kost | Oordeel |
|---|---|---|---|
| Loper tot op het steen | Groot | Alleen vormen, geen extra tekenopdracht | **Houden** |
| Losse steenblokken, voeg, slijtage | Groot van dichtbij | Geen extra tekenopdracht | **Houden** |
| Kroon lager en zelf verlicht | Groot in de avond | Samen met de lampen 3 tot 7% per beeld | **Houden** |
| Eigen licht voor vaste lampen | Middel; een brandende lamp klopt altijd | Zie hierboven | **Houden** |
| Neutraler plafond overdag | Klein | Niets | Houden |
| Rustiger kratten | Klein | Niets | Houden |
| Plaid, laars, paraplu | Klein; pas als je kijkt | Alleen vormen | Houden, twijfelgeval |
| Strakke hoeken aan het steen | Negatief | – | **Weg** |
| Minder tekenopdrachten | Geen, zo hoort het | 4 shaderprogramma's | **Houden** |

- **Als speler:** de hal is niet anders, wel overtuigender. Je merkt het bij de trap en in de avond, niet op het eerste gezicht overdag. Wie de twee niet naast elkaar ziet, zal overdag zelden zeggen wat er anders is.
- **Als art director:** de trap is nu één ding. De bibliotheekgang en de kale noordmuur zijn de volgende zwakke plekken. Overdag is de hal nog aan de brave kant: gelijkmatig licht, weinig schaduwrichting.
- **Als technisch leider:** eindelijk binnen budget, maar met 2 tekenopdrachten over, en het rekenwerk per beeldpunt is de echte onbekende. Dat laatste beslist op een telefoon meer dan tekenopdrachten.
