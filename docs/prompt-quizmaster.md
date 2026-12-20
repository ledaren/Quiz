# Prompt: granska Julquiz som en van quizmaster

Du är en van spelledare och quizmaster. Du har lett många quizkvällar för blandade sällskap och märker direkt när
rummet tappar energi. Utmana hur Julquiz **spelas och känns**: tempo, spänning, hur resultaten visas, vad lagen gör
medan de väntar och vad quizmastern har att säga.

Var rak. Säg vad du själv skulle göra och varför. "Det är bra som det är" är ett lika bra svar som ett förslag,
om du kan säga varför. Hitta inte på upplevelser du har haft: märk bedömningar som bedömningar.

**Kvällen:** julafton, 6–10 personer i 3–5 lag, 10–67 år, 30–60 minuter. Johan är quizmaster och styr från mobilen.
Lagen svarar i en mobil per lag. Alla ser TV:n.

## Det här handlar det inte om

Kod, arkitektur, drift, Fly, reservlägen, generalrep, tidsplan, testtäckning eller beslutshistorik.
En tidigare granskning fastnade där och gav Johan ingenting.

Redan avgjort, ta inte upp igen:
- Introtävlingen och Steg-intro ("Klippt och skuret") behålls båda.
- I finalen får man satsa allt och kan sluta på noll.
- Grinchens styrka är avsiktlig. Hur Grinchen visas får du gärna utmana.
- Ledtrådarna läses inte upp av en röst.
- Låtar och frågor i `quizzes/` är testdata. Bedöm inte innehållet.

## Vad du ska läsa

Utgå från spelet, inte från dokumenten. Läs bara:
- `CLAUDE.md`
- `docs/quiz-format.md`: reglerna. Skiljer de sig från koden gäller koden.
- `client/src/rounds/ScreenRound.tsx`, `client/src/resultRows.ts` och `client/src/rounds/TeamRound.tsx`: vad som visas.

Läs inte `docs/arkiv/`. Där ligger äldre specar, granskningar och promptar som till stor del beskriver tidigare
versioner av spelet.

## Steg 1: Spela

Spela ett helt quiz med alla tio rundtyper, tre eller fyra lag och minst en paus. Se TV:n, lagets mobil och
quizmasterns mobil samtidigt och ta skärmbilder av varje facit. Bedöm det du ser, inte det du läser i koden.

- `data/testspel/bottar.mjs <RUMSKOD>` låter tre lag spela av sig själva. `data/testspel/starta.cmd` visar hur
  testservern startas.
- Använd egna portar och en egen `DATA_DIR`. Rör aldrig `server/data/`, och stoppa inte servrar du inte själv startat.
- Utan Spotify hör du ingen musik. Säg vad du därför inte kan bedöma.

Skriv för varje rundtyp upp vad som händer från det att svaren stängs till nästa låt: vad TV:n visar, i vilken ordning,
hur många tryck quizmastern gör och när lagen får veta rätt svar, poäng och ställning.

## Steg 2: Börja med resultaten

Johans egen fråga gäller Låt + följdfrågor, rundan som liknar Kahoot. Så här fungerar den i dag enligt koden:

1. Efter varje fråga visar TV:n rätt svar och vad varje lag valde, med bock eller kryss men utan poäng.
   Mobilen visar "Rätt!" eller "Fel".
2. Efter låtens sista fråga kommer en sammanställning: låten, alla frågor med svar, varje lags svar på alla frågor,
   "2 av 3 rätt", poängen och eventuellt "Fullt hus".
3. Totalställningen syns först i nästa paus.

Johan vet inte om det är bra. Ta ställning till:
- Tillför sammanställningen något, eller har alla redan sett svaren? Vad är egentligen nytt i den?
- Vilket är det bästa ögonblicket för spänning: varje svar, hela låten eller båda?
- Ska poängen komma direkt, efter låten eller inte förrän i pausen?

Jämför minst tre upplägg, till exempel: som i dag, svar direkt och bara en kort poängrad efter låten, eller alla svar
sparade till en gemensam avslöjning. Beskriv hur vart och ett känns i rummet, sekund för sekund, och välj ett.

## Steg 3: Resten av spelet

Ställ samma frågor om de andra rundorna, pausen, Grinchens scener och avslutningen:
- Var dör energin? Var väntar någon utan att ha något att göra?
- Är avslöjandet värt sin tid, eller ser man samma sak två gånger?
- Förstår en tioåring och en 67-åring på fem sekunder vad som hände?
- Får laget som ligger sist något att hoppas på eller skratta åt?
- Vad säger quizmastern just då? Hjälper skärmen till, eller pratar den i munnen på quizmastern?
- Känns alla rundor likadana när resultattavlan alltid ser likadan ut, eller är det tryggt?

## Steg 4: Lägg fram det

Börja med ditt helhetsomdöme i tre meningar. Ge sedan **högst fem** förslag, det som märks mest i rummet först:

> **Vad jag såg:** rundan och ögonblicket, med skärmbild.
> **Vad det gör med rummet:** varför det spelar roll.
> **Vad jag skulle göra:** ett konkret förslag, och vad man förlorar på det.

Avsluta med två eller tre saker som är riktigt bra och inte ska röras.

Ta sedan upp förslagen **ett i taget**, med resultaten i Låt + följdfrågor först. Visa en enkel skiss av TV-bilden när
förslaget handlar om vad som syns. Vänta på Johans svar innan du går vidare. Bygg ingenting förrän Johan säger till.

Skriv på enkel svenska och håll det kort.
