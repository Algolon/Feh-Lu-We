# VIS-04B: wat naar het spel kan, in welke volgorde, en wat er mis kan gaan

**Er is niets samengevoegd of uitgerold.** Dit is een voorstel. Elke stap vraagt een apart akkoord.

**Controles van deze ronde:** typecontrole en productiebuild schoon, 620 van 620 unittests, budgettest 4 van 4, speltests met gordijn B 47 van 47. De code van het gewone spel is op de versiestempel na teken voor teken gelijk aan die van VIS-04A.

## 1. Open pull requests, opnieuw bekeken op 27 december

| PR | Wat | Stand | Raakt |
|---|---|---|---|
| [#139](https://github.com/Algolon/Feh-Lu-We/pull/139) | GitHub-controle terug op Ubuntu 24.04 | Open, zonder conflicten, **controle groen** | 1 bestand |
| [#138](https://github.com/Algolon/Feh-Lu-We/pull/138) | Twee fouten met kamers achter een dichte deur | Open, controle rood door het probleem dat #139 oplost | 5 bestanden |
| [#140](https://github.com/Algolon/Feh-Lu-We/pull/140) | 129 → 79 shaders bij de start | Idem | 4 bestanden |
| [#137](https://github.com/Algolon/Feh-Lu-We/pull/137) | Minder driehoeken | Idem | 23 bestanden |

De rode controles gaan niet over de inhoud: de testbrowser bestaat niet voor de nieuwe Ubuntu-versie. De productiebranch is sinds het maken van de PR's niet veranderd, dus ze passen nog.
#137 en #140 raken samen twee bestanden, #137 en #138 één. Samen gebouwd gaf dat eerder geen conflicten (VIS-02I).

## 2. Voorstellen voor productie, elk los te beoordelen

| | Voorstel | Hangt af van | Telefoon eerst? | Zichtbaar | Omvang | Terugvallen |
|---|---|---|---|---|---|---|
| **P1** | Compacte opslag van vaste vormen | Niets | Nee | Nee | Klein, 1 dag | Eén schakelaar |
| **P2** | Achter muren weglaten | Niets. **Overlapt deels met #137** | **Ja** | Nee | Middel, 1 tot 2 dagen | Eén schakelaar, ook per toestel |
| **P3** | Shadervoorbereiding onderweg | #140 eerst, anders bereid je dubbele shaders voor | **Ja** | Nee | Klein, 1 dag | Eén schakelaar |
| **P4** | Strengere laadcontroles | Kamers los laden | Nee | Nee | Klein | Alleen een test |
| **P5** | Geloofwaardigheidscontrole als vaste test | Elke kamer moet eerst worden beschreven | Nee | Nee | Halve dag per kamer | Alleen een test |
| **P6** | Woonkamer E+ Assets in het spel | P1, P2, P3, kamers los laden, jouw akkoord | **Ja** | **Ja** | 3 tot 5 dagen | Vlag terug naar huidige kamer |

**P4 en P5** hebben in productie nog niets om te controleren zolang er geen kamer uit een bestand komt. Ze reizen dus mee met P6. Ze los voorstellen zou alleen lege tests opleveren.

**De overlap tussen P2 en #137 verdient aandacht.** Allebei verminderen ze wat er getekend wordt. #137 doet dat met vaste regels per kamer en per deur, P2 rekent het per beeld uit en vindt meer. Ze werken samen, maar #137 is het grootste en langzaamst startende voorstel (0,3 tot 1 s).
**Als de telefoonmeting van P2 goed is, is de vraag of #137 nog nodig is.** Alle cijfers van P2 zijn tot nu toe gemeten mét de wijzigingen van #137 erbij, dus dat weet ik nu niet. Het moet gemeten worden voordat je #137 samenvoegt. Ik wijk daarmee af van mijn eerdere volgorde, waarin #137 gewoon als vierde kwam.

## 3. Aanbevolen volgorde

| Stap | Wat | Waarom hier | Wanneer stoppen |
|---|---|---|---|
| 1 | **#139** | Zonder dit is elke controle rood | – |
| 2 | **#138** | Echte fouten, klein | Speltest faalt |
| 3 | **#140** | Snellere start, beeld gelijk | Een beeldverschil |
| 4 | **P1** compacte opslag | Onzichtbaar, los, geen telefoon nodig | Een beeldverschil |
| – | *Telefoonmeting* | Beslist over 5 tot en met 8 | – |
| 5 | **P2** weglaten | Maakt ruimte voor alles hierna | Trager op de telefoon |
| 6 | **#137, of een deel ervan** | Alleen wat P2 niet al oplost | Geen winst bovenop P2 |
| 7 | **P3** shadervoorbereiding | Heeft #140 nodig | Nieuwe haperingen |
| 8 | **P6** woonkamer met P4 en P5 | Alles eronder staat dan | Jouw oordeel |
| 9 | Hal (VIS-05) | Bouwt op dezelfde weg | Jouw oordeel |

Zelfstandig: #139, #138, #140, P1 en P2. Afhankelijk: P3 van #140, P4 van kamers los laden, P6 van bijna alles.
**De eerste vier stappen hoeven nergens op te wachten.** Na elke stap: volledige controle, benchmark, en een dag laten staan voor de volgende.

## 4. Terugvallen

1. **Elke techniek heeft een eigen schakelaar.** Uit betekent: precies het gedrag van daarvoor.
2. **Eén wijziging per keer samenvoegen**, zodat één commit terugdraaien genoeg is.
3. **De opslag verandert nergens.** Een opgeslagen spel werkt dus ook na terugdraaien. Uitzondering: een nieuwe trap in de hal; daar moet dit apart worden getest.
4. **De huidige woonkamer blijft in de code** tot de nieuwe een tijd goed draait.
5. Bestand van een kamer ontbreekt of faalt: het spel tekent een schets en loopt door. Dat is getest.

## 5. Risico's nu

| | Risico | Kans | Gevolg | Wat helpt |
|---|---|---|---|---|
| 1 | **E+ Assets is te zwaar voor een gewone telefoon** | Onbekend | Hoog | De meting. Tot dan geen uitrol |
| 2 | Weglaten achter muren kost meer dan het oplevert op een trage processor | Middel | Hoog: zonder die techniek is E+ Assets 796k / 113 en dus boven budget | Meting 3; #137 is dan het alternatief |
| 3 | **Kamerbestand van de woonkamer is vol** (1,48 van 1,5 MB) | Zeker | Middel | Niets toevoegen, of splitsen in schil en stoffering |
| 4 | Alles hangt aan één grote, niet samengevoegde branch | Zeker | Middel, groeit | Stap 1 tot en met 4 niet laten liggen |
| 5 | De hoofdtrap raakt botsing, opslag en routes | Zeker bij keuze II | Middel | Eerst ruimte, dan pas aankleding |
| 6 | Bestanden lopen uit de pas met de broncode | Klein | Middel | Een test faalt dan |
| 7 | Kamers gaan op elkaar lijken door dezelfde families | Middel | Hoog voor de ervaring | Eén eigen idee per kamer, keuze door jou |
| 8 | Tekenopdrachten in de hal: alle kamers tegelijk in beeld | Middel | Middel | Benchmark op galerij en lobby bij elke nieuwe kamer |
| 9 | Eigen tests vangen de stijl niet | Zeker | Middel | Jij beoordeelt; een test doet dat nooit |

**Risico 4 is het risico dat vanzelf groter wordt.** De andere wachten op een meting of een keuze; dit wacht alleen op toestemming voor vier kleine, onzichtbare stappen.
