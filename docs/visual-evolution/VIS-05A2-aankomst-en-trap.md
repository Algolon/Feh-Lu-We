# VIS-05A2, aankomst en trap als één geheel

**Status: wacht op de definitieve trapkeuze van de eigenaar.** Experimentele branch `claude/vis-05-hall`. Het gewone spel is niet veranderd; alle eerdere trappen blijven in de testversie.
Zelf lopen: testversie, Meten, "Aankomst en trap". Maten: `src/review/stairPlans.ts`.

**Advies: D, de rechte trap met drie stenen treden rond een laag bordes,** met een doorgang van 3,40 meter in eiken met bovenlicht.

![Vijf trappen, zelfde camera's](img/46-vijf-trappen.jpg)

## 1. Besluiten van de eigenaar (27 december 2026)

- A valt af. B en C2 zijn de hoofdkandidaten. C blijft een architectonische referentie.
- Eén laatste ruimtelijke studie (B+, C2+ en D), daarna de definitieve keuze.
- Hoe makkelijk een trap te bouwen is, telt minder dan beeldkwaliteit, beleving en navigatie.
- De glazen doorgang mag binnen dit experiment veranderen. Gevel en hoofdlijnen van de plattegrond blijven.
- Pull requests blijven open. Geen GitHub-instellingen, geen uitrol.

## 2. De glazen doorgang

![Vier doorgangen](img/47-doorgang.jpg)

Vier vormen gebouwd: 2,40 m (nu), 2,90 m, 3,40 m in staal, 3,40 m in eiken met bovenlicht. De deur zelf blijft hetzelfde voorwerp, met dezelfde id, bediening en opslag.

Deel van trap D dat in beeld komt en niet achter muur, deur of kozijn zit (glas telt als doorzicht):

| Doorgang | Voordeur | Bijna 2 m binnen | Midden vestibule | Eerste stap in de hal |
|---|---|---|---|---|
| 2,40 m, zoals nu | 3% | 18% | 51% | 99% |
| 2,90 m staal | 17% | 30% | 62% | 99% |
| 3,40 m staal | 30% | 45% | 74% | 99% |
| 3,40 m eiken, bovenlicht | 28% | 41% | 72% | 99% |

Bij de andere trappen, zelfde eiken doorgang, vanaf de voordeur: B 40%, C2 36%, B+ 33%, C2+ 25%. D is daar dus niet de zichtbaarste; hij wint pas in de hal.

Gemeten met `scripts/vis-05-stairs.mjs zicht`. Het zegt hoeveel je ziet, niet hoe helder. Door twee ruiten achter elkaar is de trap flets; daarom heeft het nieuwe glas in de studie 40% van de dekking van het oude.

**Wat ik onderweg heb afgewezen.**
1. Smalle deuren (2 × 0,95 m) die de hal in draaien. Dat gaf vanaf de voordeur de hoogste cijfers (34 tot 37%), maar in het vestibule keek je tegen stijlen en grepen aan. Het beeld van nu was rustiger. Het cijfer won, het beeld verloor. Vlak voor het glas zag je bovendien minder dan nu.
2. Brede deuren (2 × 1,20 m) die haaks in het vestibule staan, zoals nu. Die staan precies voor de nieuwe zijramen.
3. **Gekozen:** deuren zo breed als nu, die 158° open draaien tot bijna tegen de wand. De vrije doorgang blijft 2,40 m.

**Gedeeltelijk of volledig in beeld?** Gedeeltelijk. Vanaf de voordeur leiden de loper, het licht en de galerij naar binnen, met een glimp van de trap. In het vestibule komt hij langs de deurstijl tevoorschijn, en bij de eerste stap in de hal staat hij er helemaal (99%). De hele voet van D vanaf de voordeur vraagt een opening van ongeveer 5,5 m: dan is er geen vestibule meer.

**Eerlijk over de winst.** Van 2,40 naar 3,40 m stijgt het cijfer bij de voordeur van 3 naar 28%, en het is nergens op de route slechter dan nu. In het beeld zelf is de winst kleiner: je kijkt van ver en door twee ruiten. De grootste verbetering is het eiken kozijn met bovenlicht: het hoort bij de hal, terwijl het zwarte staal er los van staat. Wie het goedgekeurde staal (ENT-GLASS-R01) wil houden, verliest vooral die samenhang.

**Gevolg:** de lichtschakelaar van de kroonluchter schuift bij 2,90 en 3,40 m naar opzij, omdat op zijn plek glas komt.

## 3. De drie nieuwe trappen

| | B | C2 | **B+** | **C2+** | **D** |
|---|---|---|---|---|---|
| Vorm | Rechte steek | Zes treden, bordes, kwartslag | Rechte steek, twee brede begintreden | Vier treden, laag bordes, kwartslag | Drie stenen treden rond een laag bordes, dan rechtdoor |
| Optreden × aantrede | 19 × 16,8 / 29 cm | idem | idem | idem | idem |
| Breedte | 2,20 m | 1,50 | 2,00 | 1,50 | 1,80, voet 2,20 |
| Bordes | geen | op 1,01 m | geen | 1,50 × 1,50 op 0,67 m | 2,20 × 1,35 op 0,51 m |
| Vrije oostwand | 4,1 m | 4,3 | 4,1 | 3,7 | 3,0 |
| Looptijd hal naar galerij | 3,3 s | 3,4 s | 3,3 s | 3,3 s | 3,5 s |

Vrije hoogte overal minstens 2,85 m. Plannen en doorsneden: [B+](img/48-plan-Bp.jpg) · [C2+](img/49-plan-C2p.jpg) · [D](img/50-plan-D.jpg).

**B+.** De kale zijkant van vijf meter heeft nu lambrisering, een gesloten trapboom, een zitnis en een kast. De lambrisering van de hal klimt aan de muurkant mee. De beste zijkant van alle vijf. Wat blijft: het is een trap langs een muur, zonder plek waar je aankomt.

**C2+.** Bordes een derde lager, voet 1,15 m vrij van de loper, zicht naar de keuken vrij. Duidelijk beter dan C2. Wat blijft: de leuning van het bordes staat met de rug naar de voordeur. Dat hoort bij deze vorm; verfijning lost het niet op.

**D.** De eerste treden zijn van dezelfde steenfamilie als de vloer en lopen rond het bordes, zodat je van drie kanten opstapt. Daarna een rechte eiken trap met een zware eerste paal. Van C zijn de brede voet en het welkom gebleven, zonder extra galerij en dichte wand. De bocht halverwege is weg. Zwakke punten: hij neemt de meeste wand in, en van opzij kan de voet een podium worden als de steen te licht of te glad wordt.

**De loper** is in alle drie kleiner: 2,80 × 5,70 m in plaats van 3,40 × 6,50, nog in het midden van de as.

**Zitnis onder D?** De lange steek van D ligt op dezelfde hoogte als die van B+, dus de nis en de kast passen volgens de maten. Niet gebouwd. Dat is een detail voor na de keuze, geen nieuwe variant.

## 4. Licht en materiaal in de beelden

Het lichtveld van de hal is per trap opnieuw berekend (17 KB per trap, alleen in de testversie). De vegen van de oude trap zijn weg. Controle: de hal van nu, op dezelfde manier berekend, wijkt gemiddeld 0,3 van 255 stappen af van het bestaande bestand. Het is tijdelijk licht, geen eindlicht. De berekening is gemaakt met iets smallere deuren dan in het eindbeeld; op trap en wanden heeft dat geen zichtbare invloed.

Eiken, natuursteen, kalkwit en messing zijn kleuraanduidingen. B en C2 hebben dezelfde tinten gekregen, maar geen nieuwe vorm. Zij missen de rode traploper en het paneelwerk en ogen daardoor kaler; vergelijk ze ook in "alleen vorm". "Alleen vorm" toont alles in twee tinten klei onder hetzelfde licht.

## 5. Weging

| | Gewicht | B | C2 | B+ | C2+ | D |
|---|---|---|---|---|---|---|
| Architectonische kwaliteit en karakter | 25% | 6,0 | 6,0 | 8,0 | 7,0 | 8,5 |
| Eerste indruk en ruimtelijke beleving | 20% | 6,5 | 5,5 | 7,0 | 6,0 | 8,5 |
| Aansluiting op de concept-art | 15% | 5,0 | 6,0 | 6,0 | 7,0 | 8,0 |
| Navigatie en functie | 15% | 9,0 | 7,0 | 9,0 | 7,5 | 8,0 |
| Ruimtelijke samenhang | 15% | 6,0 | 6,0 | 8,5 | 7,0 | 8,0 |
| Techniek en onderhoud | 10% | 9,0 | 7,0 | 8,0 | 7,0 | 7,0 |
| **Gewogen** | | **6,7** | **6,2** | **7,7** | **6,9** | **8,1** |

De cijfers zijn oordelen, geen metingen. Hoe stevig is dit? Zonder de concept-art wordt het 8,1 voor D en 8,0 voor B+. Telt techniek voor 25% mee, dan 7,9 tegen 7,8. D blijft dus vooraan, maar het verschil is klein.

**Waar mijn oordeel afwijkt van de cijfers.**
- Het verschil tussen D en B+ is voor mij groter dan het cijfer. De eerste stap in de hal bepaalt hoe het huis voelt, en die weegt in de som maar deels mee.
- C2+ scoort hoger dan B. Toch zou ik eerder B bouwen: een kale zijkant is te verbeteren, een bordes met de rug naar de deur niet.

## 6. Getest

| | Uitkomst |
|---|---|
| Alle vijf trappen met de nieuwe doorgang: op en af, lopen, rennen, slingeren, bij 60, 30 en 15 beelden per seconde; alle uitgangen van de hal | 27 van 27 controles goed, bij elke trap |
| Bewaard op de oude trap (108 plekken) | Met overzetten staat iedereen goed. Zonder overzetten zit twee derde tot drie kwart vast of valt; de omzetting uit VIS-05A blijft dus nodig |
| Testversie op telefoonformaat, met de duimknop van het vestibule naar de galerij | D, B+ en C2+ met 3,40 m eiken en B+ met 2,90 m: boven. Terug naar de trap van nu werkt |
| Eenheidstests, typecontrole, productiebuild | 652 van 652 goed; geen typefouten; geen studiecode in de productiebuild |

Kosten, zwaarste beeld binnen, tegenover de hal van nu onder dezelfde omstandigheden (`STAIR=D:G34b node scripts/bench.mjs LGB low binnen,loop`):

| Laag | Nu | B | C2 | B+ | C2+ | D |
|---|---|---|---|---|---|---|
| Driehoeken, zwaarste beeld | 872k | 871k | 880k | 875k | 884k | 875k |
| Tekenopdrachten, zwaarste beeld in huis | 201 | 218 | 217 | 221 | 221 | 221 |
| Tekenopdrachten, wandeling door hal en woonkamer | 150 | 166 | 165 | 169 | 169 | 169 |

**Let op: 19 tot 20 tekenopdrachten extra bij de nieuwe trappen.** Het budget is 150 en zat in de hal al vol. De oorzaak is de proefopstelling: trap (12) en doorgang (6) staan als losse onderdelen boven op het huis en worden altijd getekend, ook als je ze niet ziet. In een definitieve versie horen ze in de bestaande bundels van de hal, die grotendeels dezelfde materialen gebruiken. Ik verwacht dan enkele extra opdrachten, maar dat is niet gemeten. **Eis voor de uitwerking: niet boven de hal van nu uitkomen.** Eén los onderdeel is het doorzichtige zijglas, dat blijft waarschijnlijk apart.

Dit is een losse studie boven op de hal. De budgetten zijn niet veranderd. Niet gemeten: echte telefoons, laadtijd en haperingen.

## 7. Afwijkingen van het levelplan

| Levelplan | Afwijking | Geldt voor |
|---|---|---|
| S01 op x 93,05–94,92, z 86,5–95,5 | Voet naar z 90,3 / 89,4 / 89,2; breedte zie boven | B+ / C2+ / D |
| Foyerdeur 2,40 m in de wand z 84 | Opening 2,90 of 3,40 m met zijramen; deuren blijven 2 × 1,20 m | G29, G34, G34b |
| Deuren tot 92° open | 158° open | Nieuwe doorgangen |
| Schakelaar kroonluchter op x 91,5 | Naar x 91,87 / 92,12 | 2,90 / 3,40 m |
| Loper 3,40 × 6,50 m | 2,80 × 5,70 m | B+, C2+, D |

## 8. Browsertests op de combinatie van PR 139, 138 en 140

Lokaal samengevoegd op `17eafb09`, geen conflicten, 10 bestanden. Ernaast dezelfde tests op de ongewijzigde productiebasis.

| Onderdeel | Productiebasis | Combinatie |
|---|---|---|
| Volledige walkthrough, 70 stappen, 31 aanwijzingen, finale | Goed ¹ | Goed ¹ |
| Opslaan en hervatten; touch; botsingen; regressies (12) | Goed | Goed |
| Familie-editie; schilderijenatlas; GPU-herstel; WebGL-uitval; handpan | Goed | Goed |
| Zichtbaarheid van kamers door deuren (geometrie die ontbreekt) | 5 meldingen | 3 meldingen: **2 hersteld door PR 138**, geen nieuwe |
| Renderbudgetten | 12 overschrijdingen | Dezelfde 12. Laag: hoogstens 3 tekenopdrachten meer. Hoog: hoogstens 10 meer, waarschijnlijk door de ruimtes die weer in beeld komen. Tot 2.400 driehoeken minder |
| Licht (3), kunstwerk (1), BOSLUST-route (2), meubelplaatsing (2), items (5), route oprit (1) | 14 fouten | Dezelfde 14 |
| Bedieningsscherm | 5 fouten | Dezelfde 5, plus wisselende tijdfouten ² |

¹ De walkthrough uit de repository loopt op beide versies vast: de looproute kent de verplaatste voordeur van 18 oktober niet. Ik heb die test niet aangepast, maar buiten de repository een kopie met bijgewerkte route gedraaid.

² Twee keer volledig gedraaid. De eerste keer liep een klik op desktop vast (30 s), de tweede keer slaagde die en was een melding al weg toen de test keek: die blijft 3,6 s staan, en een software-browser op 1440 × 900 is trager. In een derde run van alleen het desktopdeel slaagden beide stappen. De drie pull requests wijzigen niets aan de schermcode. Ik beoordeel dit als traagheid van de testmachine.

**Conclusie:** de drie pull requests voegen in deze tests geen fout toe. De bestaande fouten staan al in productie en verdienen een eigen opruimronde. Software-rendering zegt niets over snelheid of shaderproblemen op een echte telefoon.

## 9. Uitrolplan

Elke merge naar `ccr-75ef4113-kfkimm` zet het spel nu direct online. De laatste uitrol (18 oktober) duurde 8 minuten controleren en een halve minuut plaatsen.

1. **Eerst #139.** Verandert niets aan het spel, maar zonder deze wijziging mislukt elke bouw op GitHub, **ook een terugval**.
2. **#138.** Werk de branch bij, wacht op groen, voeg samen. Kijk bij de sauna, de BOSLUST-hut en de afdaling.
3. **#140.** Zelfde stappen. Kijk bij de start en in het paddenstoelenbos.
4. Na elke stap: beide edities openen, een bestaande opslag hervatten, op één echte telefoon.
5. #137 blijft open.

**Terugval**

| Situatie | Handeling | Duur |
|---|---|---|
| Fout door #138 of #140 | "Revert" op die pull request, samenvoegen, uitrol afwachten | Ongeveer 10 minuten |
| Beide terug | Eerst #140, dan #138 | Ongeveer 20 minuten |
| **#139** | **Niet terugdraaien:** daarna kan er niets meer uitgerold worden | |
| Oude uitrol opnieuw draaien | Kan niet: GitHub staat dat tot [30 dagen](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs) na de eerste run toe, de laatste is van 18 oktober | |

De opslag verandert in geen van de drie, dus terugdraaien kost spelers niets.

## 10. Aparte goedkeuring voor een uitrol

Gelezen, niets gewijzigd. De repository is openbaar, de standaardbranch is niet beveiligd en er zijn geen regels ingesteld. De instellingen van de omgeving `github-pages` kon ik hier niet inzien.

| Mogelijkheid | Oordeel |
|---|---|
| **Goedkeuring op de omgeving** (Settings, Environments, `github-pages`, Required reviewers) | **Aanbevolen.** [Beschikbaar voor openbare repository's in elk abonnement](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments). Geen codewijziging. Laat "Prevent self-review" uit, anders kun je je eigen uitrol niet goedkeuren |
| Alleen handmatig uitrollen (`workflow_dispatch`) | Kan, maar vraagt een wijziging in de workflow, en die samenvoegen geeft zelf nog één automatische uitrol |
| Aparte uitrolbranch | Meer onderhoud, zelfde uitkomst |
| Wachttijd | Vertraagt alleen, vraagt niets |

**Twee valkuilen.** Het gebouwde pakket blijft standaard [één dag](https://github.com/actions/upload-pages-artifact/blob/main/action.yml) bewaard: keur binnen 24 uur goed, anders eerst alle taken opnieuw draaien. En er kan maar [één uitrol tegelijk wachten](https://docs.github.com/en/actions/concepts/workflows-and-actions/concurrency): een derde merge verdringt de tweede. Handel elke uitrol dus af vóór de volgende merge.
