# VIS-03F: architectonische identiteit en verfijning

Variant **E+** staat naast E; E zelf is niet gewijzigd. Niets is samengevoegd of uitgerold. De hal is niet aangeraakt.

**Kort:** E had een sterk idee en een verkeerd gebint. E+ houdt het licht, de haard, de tegels en het palet, en verliest de boerderij.
De geschiedenis van het huis hoeft daardoor niet te veranderen. Advies voor het hele landgoed: **één landhuis met landelijke binnenarchitectuur (B), met onder de grond iets dat ouder is (C)**. Beide zijn een voorstel, geen canon.

## 1. Architectonische identiteit

### Wat al vastligt

| Bron | Wat er staat | Wat het betekent |
|---|---|---|
| Gevel in het spel (`src/world/manor.ts`) | Eén symmetrisch blok van 36 × 30 m in zandsteen, met schilddak, kroonlijst en portiek; dienstvleugel met eigen dak, glazen serre | In één keer ontworpen, zijdelen later denkbaar |
| Concept-art (`assets/branding`) | Licht landhuis met leien dak, toren en topgevels, asymmetrisch | Deftig; nergens een boerderij |
| Plattegrond (`src/world/roomdefs.ts`) | Centrale hal over twee lagen. Boven de woonkamer liggen Reiskamer en Sterrenkamer | De woonkamer draagt een verdieping |
| Kelder en bos | "Oude gang", grendeldeur, oude put, BOSLUST | Onder en rond het huis is iets ouder dan het huis lijkt |
| `docs/design/v0.2` | Weekendhuis van de vriendengroep; "geen verzonnen eigenaar of datum"; een museale uitleg is eerder afgewezen | De groep is het onderwerp, niet een adellijke familie |

De zin "Het landgoed is gegroeid" in `src/core/state.ts` gaat over een update van het spel. Ik gebruik hem dus niet als bewijs.

### Drie richtingen

| | A. Boerderij als kern | B. Eén huis, landelijk ingericht | C. Ouder huis, uitgebreid |
|---|---|---|---|
| Authenticiteit | Boerderij naast of vóór het landhuis komt voor; geen bron gevonden waarin het gebint ín zo'n landhuis bleef | **Sterk.** Vanaf circa 1870 zetten ontwerpers oud-Hollandse balken, schouwen en lambrisering bewust in nieuwe huizen | **Sterk.** Buitenplaatsen zijn vaak in fasen verbouwd |
| Geloofwaardige bouw | Zwak: een gebint met schuine zijbeuken past niet onder een verdieping | **Goed:** balken op stijlen dragen de vloer erboven | Goed |
| Aansluiting op de gevel | Botst met de symmetrie | **Past** | Past; vleugel en serre lezen als later |
| Andere kamers | Alleen de westkant profiteert | **Eén taal, per kamer sterker of zachter** | Elke bouwfase een eigen accent; risico op lappendeken |
| Bestaande geschiedenis | Niets wijst op een boerderij | Vraagt niets | **Sluit aan op gang, kelder en put** |
| Verhaal in de omgeving | Sterk, maar moet verzonnen worden | Komt van de bewoners, niet van de muren | **Sterk zonder namen of jaartallen** |
| Onderscheidend | Hoog, richting openluchtmuseum | Middel; tegels, bladmotief en eigen kunst moeten het doen | Middel tot hoog |
| Wat moet er veranderen | Gevel, verdieping, bibliotheek, kelder | Niets buiten de kamers | Enkele sporen: metselwerk in de kelder, een naad bij de vleugel |
| Inspanning (inschatting) | Groot | **Klein** | Klein tot middel, te spreiden |

Voor een jachthuis vond ik in het spel geen enkele aanwijzing. Dat deel van richting C valt af.

**Oordeel:** A zou precies doen wat we willen voorkomen: het verleden van het landgoed aanpassen om één gebint te redden.
B en C sluiten elkaar niet uit. B is een antwoord op "hoe ziet het eruit", C op "wat zit eronder".
**Wat dit oordeel omver zou halen:** een afbeelding of tekst van jou waarin wel een boerderij voorkomt.

**Zekerheid:** hoog over wat er in spel en documenten staat; redelijk over de bouwgeschiedenis (een handvol bronnen, geen archiefonderzoek).

![Drie geschiedenissen op de echte plattegrond, en de vorm van E en E+ in grijs](img/27-identiteit.jpg)

**Bronnen:** [Oud Groevenbeek](https://edepot.wur.nl/114893) (boerderij die landhuis werd) · [Zwaluwenburg](https://edepot.wur.nl/253037) en andere buitenplaatsen (herhaald verbouwd) ·
[Hollands binnenhuis, Bulletin KNOB](https://doaj.org/article/37af3165c05345c7b22bfec121115772) (hergebruik van oud-Hollandse interieurdelen, 1870–1920) ·
[balklagen in het Nederlandse huis](https://dbnl.org/tekst/_jaa030199601_01/_jaa030199601_01_0006.php) · [Jachthuis Sint Hubertus](https://www.wikiwand.com/nl/Jachthuis_Sint-Hubertus) (ter vergelijking).

## 2. Van E naar E+

Klopt het dat gebint, bedstede en landelijke decoratie samen naar een museum trekken? **Ja.** Elk los is te verdedigen, samen vertellen ze een verkeerd verhaal: zes boerderijsignalen in één kamer.

| Punt | E | E+ |
|---|---|---|
| Constructie | Gebint met schuine plafonds onder een slaapverdieping | Twee hoofdbalken op vier stijlen, kinderbalken dwars, vlak plafond. De tussenmuur van de verdieping staat dwars op beide balken en rust erop |
| Bedstede | Slaapplek in de woonkamer, terwijl de slaapkamers boven liggen | Leesnis tussen boekenkasten, met lamp: zelfde geborgenheid, wel een reden |
| Midden | Leeg | Bank met de rug naar de hal, wandtafel met lamp, ronde tafel bij binnenkomst |
| Zitplaatsen bij de haard | 4 en een kruk | 6 (bank voor drie, drie stoelen) en een kruk |
| Avond | Rustig, wat koel | Lamp achter de bank, in de nis, boven de tafel en bij de leesstoel; warmere lampkleur |
| Hout van dichtbij | Poriën te grof en te hard | Tekening half zo sterk, zonder extra textuur; gelijkmatiger vloer |
| Schilderijen | "De kust na de regen" (FLW-D2-026) hing los aan de zuidwand; boven de haard hing een illustratie die voor E was gemaakt | FLW-D2-026 boven de haard: zelfde asset, zelfde ID, nu de hoofdrol. Daarnaast plattegrond, eik en heide |
| Overgang naar de hal | Vergrijsd hout tegen mahonie | Warm bruin eiken en doorlopende lambrisering |
| Kapitelen | Schoren | Eikenblad, naar FLW-S3-001 uit de eigen beeldenreeks |

**Eigen kunst.** FLW-S3-001 staat in de inventaris op REVIEW_READY. Het motief is nagebouwd, niet de asset gebruikt; jouw akkoord op dat motief is nog nodig.
Zes andere stukken met die status heb ik niet gebruikt. Persoonlijke voorwerpen op de schouw staan op dezelfde plek, met dezelfde ID's.

![D, E en E+ vanaf dezelfde plekken](img/28-d-e-eplus.jpg)

## 3. Kritische blik als nieuwe speler

| Vraag | E | E+ |
|---|---|---|
| Waar gaat de aandacht heen? | Naar de stijlen, daarna het vuur | Naar het vuur en het schilderij erboven; de lamp op de wandtafel leidt erheen |
| Welke architectuur domineert? | Het gebint | Balken en plafond; de haard wint van dichtbij |
| Uitnodigend en bewoond? | Half: het midden is een looppad | Ja: zes plaatsen, spel op tafel, open boek, laarzen |
| Rust en hiërarchie? | Veel hout vraagt tegelijk aandacht | Beter. De balkjes blijven een druk patroon als je omhoogkijkt |
| Interactieve objecten herkenbaar? | Ja | Ja; de vloerlamp staat wat los in de hoek |
| Schaal overtuigend? | Ja | Ja, al is de kamer met 12,5 × 13,5 m eigenlijk een zaal |
| Specifiek Feh Lu We? | Tegels, bos buiten | Tegels, eigen schilderij, eikenblad, plattegrond, bos buiten |
| Generiek of primitief? | Bedstede, kale wanden | Gestoffeerde stoelen, planten, effen gordijnen. **E+ is minder uitgesproken dan E** |
| Grootste beperking | Ongeloofwaardige constructie | Stof en kleine spullen missen fijn detail; licht op meubels is vlakker dan op muren |

Dat E+ minder opvalt, is de prijs van deze keuze. Ik vind hem terecht: een kamer waarin je uren speelt, moet niet elke seconde om aandacht vragen.

## 4. Techniek

### De hapering bij binnenkomst

**Mijn eerdere uitleg klopte niet.** In VIS-03D schreef ik dat één beeld lang duurt "op het moment dat een kamer binnenkomt". Dat suggereert laden. Gemeten met E, stand Laag:

| Onderdeel | Tijd | Waar |
|---|---|---|
| Download en uitpakken van gzip | 2,2 tot 2,9 s | Achtergrond, houdt geen beeld op |
| Vormen opbouwen | 60 tot 86 ms samen | Verdeeld over 30 beelden, zwaarste 13 tot 29 ms |
| Shaders maken | al bij de start | Niet tijdens het lopen |
| Materialen klaarzetten | 44 ms | In het zware beeld |
| Vormen naar de kaart | 55 ms | In het zware beeld, 11,6 MB van huis en hal |
| Texturen | 19 ms | In het zware beeld |
| **Eerste keer echt tekenen** | **circa 800 ms** | In het zware beeld: 8 tot 10 materialen tegelijk nieuw |

Proef op de som: dezelfde kamer al bij de start gebouwd, zonder laden onderweg, gaf een nóg zwaarder beeld (1.467 tegen 1.183 ms). Die meting wacht na elke opdracht op de grafische kaart en is daardoor trager dan het spel.

**Oplossing** (`src/world/firstDraws.ts`, losse wijziging `57da9af1`): onderweg tekent het spel per beeld één driehoek met een materiaal dat nog niet gebruikt is. De muren verbergen hem.

| Zwaarste beeld | Zonder | Met |
|---|---|---|
| Gewone meting | 783 ms | **333 ms** |
| Meting die op de kaart wacht | 1.183 ms | **450 ms** (het huidige spel: 433 ms) |
| Gemiddeld beeld | 183 ms | 183 ms |

Dit is software-rendering. Of een telefoon dezelfde hapering heeft, weet ik niet: daar kan het stuurprogramma dit anders doen. De testversie heeft een knop "Meting: hapering bij binnenkomst (E)".
Alleen actief bij kamers die later laden (staat standaard uit) en in de testversie. Eerder te doen door ook de hal zo voor te bereiden.

### De mislukte controles met E

In VIS-03E stond 15 tegen 18 van 21. Dat zijn vier nieuwe meldingen en één die juist slaagde. Alle vier vergelijken met de oude inrichting:

| Controle | Wat hij aanneemt | Wat er echt telt | Uitkomst E en E+ |
|---|---|---|---|
| Botsingen gelijk aan origineel | Zelfde meubels | Nergens door een meubel lopen | {{open}} |
| Zelfde lampen | Geen extra lampen | Alle 5 lampen en 14 objecten op hun plek | Ja; er komen lampen bij |
| Vuur bij minder beweging | Vuur bestaat uit drie delen | Vuur zichtbaar en stil | Ja |
| Bank, stoel en tafel houden tegen | Meubels op de oude plek | Zie de eerste regel | {{open}} |

**Geen echte regressies.** De tests zijn niet aangepast. `scripts/living-contract.mjs` stelt de bedoelde vraag wel. Pas als je een variant kiest, horen de oude tests een nieuwe basis te krijgen.

### Kosten en controles

{{kosten}}

## 5. Advies

**Identiteit.** Eén deftig landhuis, van binnen landelijk en persoonlijk, met onder de grond sporen van iets ouders. Geen eigenaar, geen jaartal.

**Kwaliteitsnorm: E+.** Concreet:

1. Elke zichtbare constructie draagt iets, en eindigt op een muur, stijl of console.
2. Eén hoofdrol per kamer; alle andere vormen steunen die.
3. Eén materiaaltaal door het huis: warm eiken, kalk, gedempte lambrisering. Per kamer één eigen kleur.
4. Berekend daglicht en vier lampen met een reden.
5. Minstens drie dingen die alleen hier kunnen staan: eigen kunst, eigen motief, spoor van de groep.
6. Hout met rustige tekening; grove poriën alleen buiten.

**Schaalbaarheid.** {{schaal}}

**Beste volgende stap voor de hal: niet verbouwen, maar afstemmen.** De hal heeft al een goede vorm. Eerst als studie: mahonie naar het eiken van E+, dezelfde lambrisering, berekend daglicht, één plek voor eigen kunst. Zo zie je de overgang kloppen vóór er iets nieuws gebouwd wordt.

### Nog te beslissen door jou

1. Klopt "B met C eronder" met jouw beeld van het huis?
2. E of E+ als norm? Ik adviseer E+.
3. Mag het eikenbladmotief van FLW-S3-001 in de architectuur?
4. Meting op je telefoon, daarna pas definitief.
