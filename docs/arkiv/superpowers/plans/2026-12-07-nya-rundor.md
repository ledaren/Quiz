# Nya rundor – implementeringsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Mål:** Ersätta Vilket år, Röda tråden, Ledtrådar och finalflaggan med Vart är vi på väg (`journey`), flervalsfrågor och en Jeopardy-final (`final`).

**Arkitektur:**
- Spelregler läggs i `shared/src/rounds/*` som `RoundRules`, och `applyAction` i `shared/src/game.ts` kör dem.
- `journey` byggs om från `clues`. De interna namnen `clueStep`, `clueGuesses`, `nextClue`, `guessClue`, `judgeClue` och `cluePoints` behålls för att hålla diffen liten.
- Flerval återanvänder `submitTexts`, med automatisk dom.
- `final` får egna regler, egen fas-logik och egna vyfält.
- Klienten visar allt via `publicView`, `teamView` och `hostView`.

**Teknik:** TypeScript, vitest, React och Vite, Fastify och Socket.IO.

**Spec:** `docs/superpowers/specs/2026-12-07-nya-rundor-design.md`

## Globala krav

- Rundtyper efteråt: `intro`, `nearYear`, `questions`, `lyrics`, `film`, `timeline`, `journey`, `final`.
- `journey`:
  - 1–8 resmål, 2–5 steg var.
  - `clue` krävs och är högst 160 tecken.
  - `cluePoints` har standard `[10, 8, 6, 4, 2]`.
- `questions`:
  - `wrongs` innehåller exakt 3 alternativ som skiljer sig från varandra och från `answer`. Jämförelsen sker efter trim och gemener.
  - `answerSeconds` har standard 30.
- `final`:
  - Högst en, och den måste vara sist.
  - Exakt 1 item med 1 fråga.
  - `category` krävs och är högst 80 tecken.
  - `answerSeconds` har standard 45.
  - Rätt ger +insats och fel ger −insats.
  - Avslöjandet går i stigande poäng före finalen, och vid lika poäng i namnordning.
- Felmeddelandena är ordagrant de i specen (avsnittet "Borttagning och gamla quiz").
- Insatser, finalsvar och domar läcker aldrig till publicView eller till andra lags teamView innan laget har avslöjats.
- Alla filer har LF-radslut, och python-skript skriver med `newline='\n'`.
- Varje commit avslutas med `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Riskpunkter att granska

1. **Ett lag går med under finalen,** efter att insatserna låsts. Det ska stå på 0 och avslöjas sist i sin poängordning. Inget ska krascha.
2. **Ångra mitt i finalavslöjandet.** Ångra ska stega tillbaka ett lag, och TV:ns ställning ska följa med.
3. **Flervalssvar som inte finns bland alternativen,** till exempel en manipulerad klient. Servern ska avvisa med "Okänt alternativ".
4. **Ett resmål vars steg saknar låt.** Musiken ska pausas, inte spela föregående stegs låt vidare.
5. **Sparat spel med en gammal rundtyp i databasen.** `rooms.get` ska ge felet "Det här quizet använder rundtyper som inte finns längre", inte krascha servern.

---

### Task 1: `journey` ersätter `clues` (shared + server-uppspelning)

**Filer:**
- `git mv shared/src/rounds/clues.ts shared/src/rounds/journey.ts`
- Ändra:
  - `shared/src/types.ts`
  - `shared/src/quiz.ts`
  - `shared/src/rounds/index.ts`
  - `shared/src/views.ts`
  - `shared/src/rules.ts`
  - `shared/src/powerups.ts`
  - `shared/src/game.ts`
  - `server/src/index.ts`
- Tester: `git mv shared/test/clues.test.ts shared/test/journey.test.ts`. Ta bort `shared/test/clues-quiz.test.ts` och flytta dess valideringsfall till `journey.test.ts`.

**Gränssnitt (producerar):**
- `RoundType` innehåller `'journey'`, inte `'clues'`.
- `interface JourneyStep { clue: string; spotifyUri?: string; startMs?: number; song?: string }`
- `Item.steps?: JourneyStep[]` ersätter `Item.clues`.
- `PublicView`:
  - `clues?: string[]` innehåller stegens `clue`-texter till och med aktuellt steg.
  - Ny: `journeySongs?: string[]`, stegens `song` vid facit, annars utelämnad.
- `export function playbackFor(s: GameState): { uri?: string; startMs: number }` i `shared/src/game.ts`:
  - `journey` ger aktuellt stegs låt.
  - Övriga typer ger itemets låt.
- Server: `play` och `nextClue` i `journey` spelar `playbackFor(state)`. Om `uri` saknas pausas musiken.

- [ ] **Steg 1: Skriv tester i `journey.test.ts`.** Bygg om de befintliga clues-testerna till journey-formatet och lägg till:
  - `validateQuiz` avvisar ett resmål med 1 steg och ett med 6 steg (meddelandet innehåller "2–5 steg").
  - `validateQuiz` avvisar en `clue` längre än 160 tecken.
  - Efter `play` ger `playbackFor` `{ uri: steps[0].spotifyUri, startMs: steps[0].startMs ?? 0 }`. Efter `nextClue` ger den steg 1. Ett steg utan uri ger `uri: undefined`.
  - `publicView` under `playing` har `clues.length === clueStep + 1` och ingen `journeySongs`. Efter `reveal` finns alla `clues` och `journeySongs`.
- [ ] **Steg 2:** Kör `npm test -w shared -- journey`. Förväntat: FAIL.
- [ ] **Steg 3:** Implementera:
  - Typen, valideringen och reglerna. `nextClue` stoppar vid `steps.length - 1`.
  - Vyfälten och `playbackFor`.
  - `scoringText` för journey, till exempel "Gissa resmålet – 10 p på första ledtråden, sedan färre".
  - Blockerarens meddelande i game.ts ändras från `'clues'` till `'journey'`.
  - 50/50 avvisas i journey.
  - Server: `index.ts` använder `playbackFor` för play och nextClue.
- [ ] **Steg 4:** Kör `npm test -w shared` och `npm test -w server`. Förväntat: journey-testerna är gröna. Andra tester som rör `clues` uppdateras eller tas bort i Task 4.
- [ ] **Steg 5:** Commit: `feat(shared): Vart är vi på väg replaces Ledtrådar`.

### Task 2: Flervalsfrågor

**Filer:**
- Ändra:
  - `shared/src/types.ts` (`Question.wrongs?: string[]`)
  - `shared/src/quiz.ts`
  - `shared/src/rounds/questions.ts`
  - `shared/src/powerups.ts`
  - `shared/src/views.ts`
- Skapa: `shared/src/choices.ts`
- Test: `shared/test/questions.test.ts`

**Gränssnitt (producerar):**
- `export function choicesFor(itemId: string, q: Question): string[]`. Fyra alternativ i en deterministisk ordning, med en strängbaserad hash som frö. Exporteras från `shared/src/index.ts`.
- `PublicView.questions[i].choices?: string[]` sätts i `questions`-rundor.
- `FiftyHint.hidden?: Record<string, string[]>` innehåller per fråga de två felaktiga alternativ som döljs (de två första felaktiga i `choicesFor`-ordning).
- `RevealInfo.texts` finns redan och används av TV:n för lagbrickor per alternativ.

- [ ] **Steg 1: Tester:**
  - `choicesFor` ger samma ordning vid två anrop och innehåller `answer` och alla `wrongs`.
  - Över 20 olika fråge-id hamnar rätt svar på minst 3 olika index.
  - `submitTexts` med rätt alternativ ger `judgments[t][q] === 'right'`. Med ett fel alternativ blir det `'wrong'`. Med en text som inte finns bland alternativen kommer felet "Okänt alternativ".
  - `judgeText` i `questions` ger GameError.
  - Facit ger frågans poäng för rätt och 0 för fel. Jokern dubblar.
  - Validatorn avvisar `wrongs` med 2 element, med en dubblett, och med ett element som är lika med `answer`. Meddelandet för saknade wrongs är exakt "Följdfrågor behöver tre felaktiga alternativ (wrongs)."
  - Standard för `answerSeconds` i `questions` är 30.
  - 50/50 i `questions` ger `myFifty.hidden[q]` med 2 felaktiga alternativ.
- [ ] **Steg 2:** Kör `npm test -w shared -- questions`. Förväntat: FAIL.
- [ ] **Steg 3:** Implementera:
  - Valideringen gäller bara `type === 'questions'`. `lyrics` och `film` behåller `wrong`.
  - Den automatiska domen sätts i `submitTexts` när rundtypen är `questions`.
  - Rescore efter facit sker som i dag.
- [ ] **Steg 4:** Kör `npm test -w shared -- questions`. Förväntat: PASS.
- [ ] **Steg 5:** Commit: `feat(shared): follow-up questions are multiple choice`.

### Task 3: Finalen (`final`)

**Filer:**
- Skapa:
  - `shared/src/rounds/final.ts`
  - `shared/test/final.test.ts` (ersätter den gamla, som tas bort)
- Ändra:
  - `shared/src/types.ts`
  - `shared/src/quiz.ts`
  - `shared/src/game.ts`
  - `shared/src/rounds/index.ts`
  - `shared/src/rounds/common.ts`
  - `shared/src/views.ts`
  - `shared/src/rules.ts`
  - `shared/src/protocol.ts`

**Gränssnitt (producerar):**
- `Round.category?: string`.
- `GameState`:
  - `finalOrder?: string[]`: lag-id i avslöjandeordning, satt vid `reveal`.
  - `finalShown?: number`: antal avslöjade lag.
- Ny host-action `{ type: 'revealFinalTeam' }`. Den är ångringsbar och tillåten bara i `revealed` i en `final`-runda när `finalShown < finalOrder.length`.
- Regler:
  - `placeWager` är tillåten i `roundIntro`.
  - `play` låser insatserna (`answersOpened`-spärren ersätts av `phase !== 'roundIntro'` i finalen).
  - `judgeText` tillåter bara `right` och `wrong` i finalen.
  - `reveal` kräver att varje lag med text har en dom. Annars kommer felet "Döm alla svar först". Lag utan svar räknas som fel.
  - Poängen sätts vid `reveal`. `finalWagers` fylls som i dag.
- Vyer:
  - `PublicView.category?: string` finns från rundintro.
  - `PublicView.finalReveal?: { teamId: string; answer?: string; correct: boolean; wager: number; before: number; after: number }[]` innehåller bara de lag som är avslöjade.
  - `PublicView.finalAnswer?: string` finns när alla är avslöjade.
  - I finalens rundintro sätts `PublicView.standings` (ställningen före finalen).
  - Under avslöjandet visar `teams[].score` poängen före finalen för lag som inte avslöjats.
  - `TeamView` har kvar `myWager` och `myMaxWager`. `myTexts` är lagets eget svar.
  - `HostView.finalOrder` och `HostView.finalShown`.
- `powerups` avvisas i finalen med "Inga power-ups i finalen".

- [ ] **Steg 1: Tester:**
  - `placeWager` i roundIntro fungerar. Efter `play` kommer felet "Insatsen är låst".
  - `reveal` med ett odömt svar ger "Döm alla svar först".
  - Domen `half` i finalen ger GameError.
  - Med lagen A=5, B=2, C=2 (namnen "Alfa", "Beta", "Cesar") blir avslöjandeordningen [Beta, Cesar, Alfa].
  - Rätt med insats 3 ger +3. Fel med insats 2 ger −2. Lag utan svar med insats 1 ger −1.
  - Före första `revealFinalTeam` innehåller `JSON.stringify(publicView)` varken `"wager"` eller något lags svarstext, och `teams[].score` är poängen före finalen.
  - Efter ett `revealFinalTeam` har `finalReveal.length === 1` med rätt `before` och `after`.
  - `undo` efter `revealFinalTeam` ger `finalShown` minus 1.
  - Ett lag som går med under `answering` kan inte satsa, står på 0 och kommer med i `finalOrder`.
  - `teamView` för ett annat lag innehåller inte A:s insats eller svar.
  - Validatorn:
    - avvisar `final` som inte är sist
    - avvisar två finaler
    - avvisar saknad `category`
    - avvisar 2 items
  - Standard för `answerSeconds` är 45.
- [ ] **Steg 2:** Kör `npm test -w shared -- final`. Förväntat: FAIL.
- [ ] **Steg 3:** Implementera enligt gränssnitten. `computeAwards` för `final` ger `correct ? w : -w` per lag med insats.
- [ ] **Steg 4:** Kör `npm test -w shared -- final`. Förväntat: PASS.
- [ ] **Steg 5:** Commit: `feat(shared): Jeopardy-style final`.

### Task 4: Ta bort `year`, `thread` och finalflaggan, och städa upp

**Filer:**
- Ta bort:
  - `shared/src/rounds/year.ts`
  - `shared/src/rounds/thread.ts`
  - `shared/test/thread.test.ts`
- Ändra:
  - `shared/src/types.ts`
  - `shared/src/quiz.ts`
  - `shared/src/game.ts`
  - `shared/src/views.ts`
  - `shared/src/rules.ts`
  - `shared/src/powerups.ts`
  - `shared/src/rounds/*`
  - `server/src/rooms.ts`
- Tester som ska uppdateras: alla shared- och server-tester som använder de borttagna typerna. Se `grep -rln "'year'\|'thread'\|final: true" shared/test server/test`.

**Gränssnitt:**
- `MIN_YEAR` och `MAX_YEAR` flyttas till `shared/src/rounds/nearYear.ts` och exporteras därifrån.
- Fält som tas bort ur `RoundSettings`:
  - `closestPoints`
  - `exactBonus`
  - `maxPoints`
  - `yearTolerance`
- Fält som tas bort ur `Round`:
  - `thread`
  - `final`
- Fält och actions som tas bort helt:
  - `threadGuesses` och `threadRevealed` ur `GameState`
  - `guessThread` och `judgeThread` ur actions
  - alla thread-fält ur vyerna

- [ ] **Steg 1: Tester i `quiz.test.ts`.** Validatorn ger exakt:
  - för `type: 'year'`: "Rundtypen Vilket år finns inte längre – använd Närmast året eller Tidslinjen."
  - för `type: 'thread'`: "Röda tråden finns inte längre – använd Vart är vi på väg."
  - för `type: 'clues'`: "Ledtrådar finns inte längre – använd Vart är vi på väg."
  - för `final: true`: "final: true finns inte längre – lägg till en runda av typen Finalen sist."

  I `rooms.test.ts`: ett sparat state med en `year`-runda ger vid `get` felet "Det här quizet använder rundtyper som inte finns längre".
- [ ] **Steg 2:** Kör testerna. Förväntat: FAIL.
- [ ] **Steg 3:** Ta bort koden och lägg in felen. I `rooms.get` fångar en try/catch runt `normalizeState` felet och kastar det nya meddelandet.
- [ ] **Steg 4:** Kör `npm test -w shared`, `npm test -w server` och `cd shared && npx tsc --noEmit -p .`. Förväntat: allt grönt.
- [ ] **Steg 5:** Commit: `refactor: remove Vilket år, Röda tråden and the old final flag`.

### Task 5: Klienten – TV, mobil och quizmaster

**Filer:**
- Ändra:
  - `client/src/rounds/ScreenRound.tsx`
  - `client/src/rounds/TeamRound.tsx`
  - `client/src/rounds/HostRound.tsx`
  - `client/src/rounds/Powerups.tsx`
  - `client/src/pages/Screen.tsx`
  - `client/src/pages/Join.tsx`
  - `client/src/pages/Host.tsx`
  - `client/src/taskText.ts`
  - `client/src/waitText.ts`
  - `client/src/revealHead.ts`
  - `client/src/sfx.ts`
  - `client/src/components/Standings.tsx`
  - `client/src/theme.css`
- Tester:
  - `client/test/taskText.test.ts`
  - `client/test/waitText.test.ts`
  - `client/test/sfx.test.ts`
  - `client/test/revealHead.test.ts`

**Gränssnitt (konsumerar):** vyfälten från Task 1–3 och `choicesFor` (redan i vyn som `questions[i].choices`).

- [ ] **Steg 1: Tester:**
  - `taskText` för journey ger "Vart är vi på väg?". För final i roundIntro ger den "Kategori: <category>".
  - `waitText` för final under `revealed` ger "Titta på TV:n – vi avslöjar lag för lag".
  - `sfxCues` när `finalReveal` växer med ett rätt svar innehåller `'tada'`. Med ett fel svar innehåller den `'wrong'` (eller motsvarande befintlig fel-cue).
  - Inga referenser till `'year'`, `'thread'` eller `'clues'` finns kvar i `client/src` (kontrolleras med grep i steg 4).
- [ ] **Steg 2:** Kör `npm test -w client`. Förväntat: FAIL.
- [ ] **Steg 3: Implementera.**
  - **Flerval:** fyra knappar i mobilen med klasserna `choice choice-0..3` och symbolerna ▲ ◆ ● ■. TV:n visar samma alternativ och lagbrickor vid facit. Quizmastern ser rätt svar och antal svarade, och saknar domknappar.
  - **Journey:**
    - TV:n visar aktuell ledtråd stort och tidigare ledtrådar mindre.
    - Mobilen visar ledtråden, poängen och gissningen. Efter gissningen står "Låst på N poäng".
    - Quizmastern har "Nästa ledtråd (N p)" och domknappar som i dag.
    - Facit visar resmålet och `journeySongs`.
  - **Finalen:**
    - Rundintro på TV:n: kategorin och ställningen. På mobilen: kategorin och WagerForm.
    - Under `playing` och `answering`: frågan.
    - Quizmastern har domknapparna Rätt och Fel per lag. "Avslöja" är spärrad med texten "Döm alla svar först" tills allt är dömt. Därefter visar fotlisten "Avslöja nästa lag (N kvar)".
    - TV-avslöjandet visar ett lagkort per avslöjat lag: svar, Rätt eller Fel, insats och före → efter. Ställningen sorteras om efter `after`.
  - Ta bort UI för year, thread och clues.
- [ ] **Steg 4:** Kör `npm test -w client`, `cd client && npx tsc --noEmit -p .` och `grep -rn "'thread'\|'clues'\|roundType === 'year'" client/src`. Förväntat: grönt, och inga träffar.
- [ ] **Steg 5:** Commit: `feat(client): new rounds on TV, phones and host`.

### Task 6: Editorn

**Filer:**
- Ändra:
  - `client/src/editor/RoundForm.tsx`
  - `client/src/editor/ItemForm.tsx`
  - `client/src/editor/RoundList.tsx`
  - `client/src/editor/quizDraft.ts`
- Tester:
  - `git mv client/test/editorClues.test.tsx client/test/editorJourney.test.tsx`
  - `client/test/quizDraft.test.ts`

- [ ] **Steg 1: Tester:**
  - Rundtypslistan innehåller exakt de åtta typerna i specens ordning. "Finalen" erbjuds bara för sista rundan.
  - Ett nytt `journey`-resmål har 2 tomma steg. "Lägg till steg" stoppar vid 5 och "Ta bort" stoppar vid 2.
  - En ny fråga i `questions` har `wrongs: ['', '', '']`.
  - En ny `final`-runda har `category: ''`, 1 item och 1 fråga.
- [ ] **Steg 2:** Kör `npm test -w client -- editor quizDraft`. Förväntat: FAIL.
- [ ] **Steg 3: Implementera.**
  - Formulär för stegen: ledtråd, låtsökning (återanvänd befintlig sökkomponent), starttid och låtnamn.
  - Tre fält för felaktiga alternativ.
  - Kategorifältet för finalen.
- [ ] **Steg 4:** Kör `npm test -w client` och tsc. Förväntat: PASS.
- [ ] **Steg 5:** Commit: `feat(editor): forms for the new rounds`.

### Task 7: Quizfiler, dokumentation och verifiering i webbläsaren

**Filer:**
- `quizzes/exempel.json`
- testkvällens quiz (sökväg via `grep -rl Testkvällen quizzes server/data --include=*.json`)
- `docs/quiz-format.md`

- [ ] **Steg 1: Skriv om quizfilerna.**
  - Varje `questions`-fråga får 3 `wrongs`.
  - `clues` och `thread` ersätts av en `journey`-runda med 2 resmål à 3 steg.
  - Sist kommer en `final`-runda med kategori.
  - Låtarnas Spotify-id tas från quizets befintliga låtar.
- [ ] **Steg 2:** Lägg till ett test i `shared/test/quiz.test.ts` som laddar båda filerna med `validateQuiz` utan fel.
- [ ] **Steg 3:** Uppdatera `docs/quiz-format.md`. Avsnitten för de borttagna typerna och den gamla finalen ersätts av journey, flerval och final.
- [ ] **Steg 4:** Kör `npm test` och `npm run build`. Förväntat: allt grönt.
- [ ] **Steg 5: Verifiera i webbläsaren** med testdrivern i scratchpad (`driver.mjs`). Spela igenom flerval (mobil och TV), journey (stegbyte och låst gissning) och finalen (satsning, dom, avslöjande lag för lag, ångra) på TV-, mobil- och quizmastervyn.
- [ ] **Steg 6:** Commit: `docs: quiz format and example quizzes for the new rounds`.
