# Ledtrådar Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** En ny rundtyp `clues` (Ledtrådar): emoji-rebusar där ledtrådar kommer en i taget, lagen gissar en gång per rebus och poängen sjunker per steg.

**Architecture:** Ny regelmodul `shared/src/rounds/clues.ts` bredvid Röda tråden, nytt per-rebus-state (`clueStep`, `clueGuesses`) i `GameState`, vyer som visar raderna hittills. Servern spelar rebusens låt vid facit. Klienten får en gissningsruta, en TV-vy med raderna, en dömningslista och ett editorformulär.

**Tech Stack:** TypeScript, React 19, Fastify + Socket.IO, Vitest.

**Spec:** docs/superpowers/specs/2026-12-06-ledtradar-design.md

## Global Constraints
- Rundtyp `clues`, i editorn "Ledtrådar".
- 1–8 rebusar per runda; 2–6 ledtrådsrader per rebus, varje rad 1–120 tecken efter trim.
- `cluePoints`: 1–6 positiva heltal, standard `[10, 8, 6, 4, 2]`; steg n ger `cluePoints[min(n, längd-1)]`.
- En gissning per lag och rebus, max 120 tecken, bara i fas `playing`.
- Kan inte vara final. 50/50 nekas. Blockerare nekas på sista steget och mot lag som redan gissat; spärren släpps vid Nästa ledtråd.
- Visa video bara i `revealed`. Musik startar bara vid facit, från `startMs`, utan klipp.
- All UI-text på svenska.

## Review Focus
- Rebus med fler ledtrådar än poängsteg: sista poängvärdet gäller för resten (test i Task 2).
- Ångra av en dom efter facit: poängen dras tillbaka, gissningen står kvar (test i Task 2).
- Sparat rum från äldre version utan `clueGuesses`/`clueStep`: `normalizeState` fyller i (test i Task 2).
- Lag blockerat på ett steg kan gissa efter Nästa ledtråd (test i Task 2).
- Lag som går med mitt i en rebus kan gissa på aktuellt steg (test i Task 2).

---

### Task 1: Quizformatet

**Files:** Modify `shared/src/types.ts`, `shared/src/quiz.ts`. Test: `shared/test/clues-quiz.test.ts`.

**Interfaces:**
- Produces: `RoundType` får `'clues'`; `Item.clues?: string[]`; `RoundSettings.cluePoints: number[]`; `export const DEFAULT_CLUE_POINTS = [10, 8, 6, 4, 2]` i `quiz.ts` (exporteras via index).

- [ ] **Step 1: Failing tests** – `validateQuiz` med en `clues`-runda:
  - giltig rebus (title, clues, ingen spotifyUri) → `items[0].clues` trimmade, `artist === ''`, `year === 0`, `settings.cluePoints` = `[10,8,6,4,2]`
  - med `spotifyUri`/`artist`/`year` → behålls; `spotifyUri` som inte börjar med `spotify:track:` → fel
  - 1 ledtråd → fel `/2–6 ledtrådar/`; 7 → samma fel; tom rad → fel `/ledtråd 2 är tom/`; rad på 121 tecken → fel `/högst 120 tecken/`
  - 9 rebusar → fel `/1–8 rebusar/`
  - `cluePoints: [5, 3]` → behålls; `[]`, `[0]`, `[1.5]`, 7 värden → fel `/poängstegen/`
  - `final: true` på clues → fel `/finalen kan inte vara av typen clues/`
  - `quizProblems` på en runda med en trasig rebus listar problemet och inte hela rundan
- [ ] **Step 2:** `npm test -w shared -- clues-quiz` → FAIL
- [ ] **Step 3:** Lägg till `'clues'` i `ROUND_TYPES`, `validateClue(v, where)` (title krävs; spotifyUri valfri men valideras som i validateSong; startMs/clipMs som där), antalsregeln och `cluePoints`-validering i `validateRound`.
- [ ] **Step 4:** `npm test -w shared` → PASS (alla)
- [ ] **Step 5:** Commit `feat: quiz format for the Ledtrådar round`

### Task 2: Spelreglerna

**Files:** Create `shared/src/rounds/clues.ts`. Modify `shared/src/types.ts`, `shared/src/rounds/index.ts`, `shared/src/rounds/common.ts`, `shared/src/game.ts`, `shared/src/powerups.ts`. Test: `shared/test/clues.test.ts`.

**Interfaces:**
- Consumes: Task 1.
- Produces:
  - `export interface ClueGuess { text: string; step: number; verdict?: 'right' | 'wrong'; points?: number }`
  - `GameState.clueStep: number`, `GameState.clueGuesses: Record<string, ClueGuess>` (nollställs i `resetItemState`; `createGame` sätter 0/{}).
  - Actions: `{ type: 'nextClue' }`, `{ type: 'guessClue'; teamId: string; text: string }`, `{ type: 'judgeClue'; teamId: string; correct: boolean }`.
  - `export function cluePointsAt(points: number[], step: number): number` i `clues.ts` (exporteras via `rounds/index.ts` och shared index).

- [ ] **Step 1: Failing tests** (helpers från `test/helpers`, en quiz med en clues-runda på 2 rebusar à 3 ledtrådar):
  - `play` → `phase 'playing'`, `clueStep 0`; `nextClue` ×2 → steg 2; tredje `nextClue` → fel `/sista ledtråden/`
  - `guessClue` på steg 1 → `clueGuesses.a = { text, step: 1 }`; andra gissningen → fel `/redan gissat/`; tom text → fel `/Skriv en gissning/`; 130 tecken → sparas som 120
  - `judgeClue a rätt` på steg 1 → poäng 8; med joker 16; `judgeClue` igen → fel `/redan dömd/`; fel ger 0 poäng
  - rebus med 6 ledtrådar och `cluePoints [10, 5]`: gissning på steg 4 rätt → 5
  - blockerare: mål kan inte gissa (`/blockerade/`); efter `nextClue` kan målet gissa; blockera på sista steget → `/sista ledtråden/`; blockera ett lag som gissat → `/redan gissat/`; målets befintliga gissning orörd
  - `usePowerup fifty` → `/50\/50 går inte/`
  - `showVideo` i `playing` → fel `/efter facit/`; i `revealed` → ok
  - `next` → nästa rebus: `clueStep 0`, `clueGuesses {}`
  - Ångra: `undo` efter `nextClue` → steg tillbaka, en gissning gjord efter behåller sitt steg; blockering som `nextClue` släppte är tillbaka. `undo` efter `judgeClue` (även efter `reveal`) → poängen tillbaka, gissningen kvar utan dom.
  - lag som går med under rebusen kan gissa
  - `normalizeState` på ett state utan `clueStep`/`clueGuesses` → 0 och {}
- [ ] **Step 2:** `npm test -w shared -- clues` → FAIL
- [ ] **Step 3:** Implementera `cluesRules: RoundRules` (`usesAnswerWindow: false`, `score: () => ({})`) som hanterar de tre actionerna; poäng via `award()`, sparas i `guess.points`. I `game.ts`: `guessClue` i `TEAM_ROUND_ACTIONS`; `nextClue`, `judgeClue` i `UNDOABLE`; `showVideo` kräver `revealed` för clues; i `undoLast` läggs gissningar från lag som saknas i snapshotet till, och `blocked` förs bara över när `undoOf !== 'nextClue'`. I `powerups.ts`: reglerna för blockerare och 50/50 ovan (blockeraren tar inte bort clue-gissningar).
- [ ] **Step 4:** `npm test -w shared` → PASS
- [ ] **Step 5:** Commit `feat: game rules for the Ledtrådar round`

### Task 3: Vyer, protokoll och server

**Files:** Modify `shared/src/views.ts`, `shared/src/protocol.ts`, `server/src/index.ts`. Test: `shared/test/views.test.ts` (nya fall), `server/test/server-spotify.test.ts` (nya fall).

**Interfaces:**
- Produces:
  - `PublicView`: `clues?: string[]` (raderna t.o.m. aktuellt steg; alla vid facit), `clueStep?: number`, `clueCount?: number`, `cluePointsNow?: number`, `clueGuessedTeamIds: string[]`.
  - `RevealInfo.clueGuesses?: Record<string, ClueGuess>`; för clues är `winners` lagen med `verdict === 'right'`.
  - `TeamView.myClueGuess?: ClueGuess`; `myAward` för clues = gissningens poäng vid facit.
  - `HostView.allClueGuesses: Record<string, ClueGuess>`.
  - `HOST_ACTIONS` + `nextClue`, `judgeClue`; `TEAM_ACTIONS` + `guessClue`; `TeamActionIn` + `{ type: 'guessClue'; text: string }`.

- [ ] **Step 1: Failing tests**
  - views: på steg 1 visar `publicView.clues` två rader och inte den tredje; `cluePointsNow` 8; gissningarnas text syns inte i publicView före facit, bara `clueGuessedTeamIds`; vid facit finns `reveal.clueGuesses` och `winners`; `teamView.myClueGuess`; `hostView.allClueGuesses`.
  - server: `play` och `next` i clues startar ingen Spotify-uppspelning; `reveal` på en rebus med `spotifyUri` skickar `play` med `position_ms = startMs` och inget paus-anrop efter `clipMs`; utan `spotifyUri` inget anrop.
- [ ] **Step 2:** kör testerna → FAIL
- [ ] **Step 3:** Implementera. I servern: `onPlay` för clues gör inget utom vid `revealed`; rum-hooken anropar `onPlay` vid `reveal` när rundtypen är clues.
- [ ] **Step 4:** `npm test` → PASS
- [ ] **Step 5:** Commit `feat: views and server for the Ledtrådar round`

### Task 4: TV, mobil och quizmaster

**Files:** Modify `client/src/rounds/TeamRound.tsx`, `client/src/rounds/ScreenRound.tsx`, `client/src/rounds/HostRound.tsx`, `client/src/rounds/Powerups.tsx`, `client/src/pages/Host.tsx`, `client/src/waitText.ts`, `client/src/sfx.ts`, `client/src/theme.css`. Test: `client/test/sfx.test.ts`, `client/test/waitText.test.ts`.

**Interfaces:**
- Consumes: Task 3:s vyfält.

- [ ] **Step 1: Failing tests** – `sfxCues`: nytt steg på samma rebus (clueStep 0→1) ger `['swoosh']`; `waitText` för clues ger titeln "Rebus 2 av 4".
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** UI enligt specen:
  - Mobil: `ClueGuess` (raderna hittills, "Lås in gissning (8 p)", sedan "Ni gissade X för 8 p. Vänta på facit."); `RULE_TEXT.clues`; facit visar svaret stort och lagets gissning/poäng; PowerupBar: inget 50/50, ingen blockerare på sista steget, målväljaren utan lag som gissat.
  - TV: rubrik "Rebus N av M", stor poäng för steget, raderna (nyaste med `pop`-animation), lag som gissat med ✓; facit: svaret stort (titel först), varje lags gissning med "steg N · P p" och ✓.
  - Quizmaster: primärknapp "Nästa ledtråd" (sista steget: "Visa facit"), sekundär "Visa facit direkt" före sista steget; facit-panelen visar svaret och raderna med aktuellt steg markerat; dömningslista med Rätt/Fel; "Visa video" bara vid facit; "Spela igen" bara vid facit och bara om rebusen har låt.
- [ ] **Step 4:** `npm test` → PASS, `npx tsc -p client --noEmit` utan fel
- [ ] **Step 5:** Commit `feat: TV, phone and quizmaster views for Ledtrådar`

### Task 5: Editorn, dokumentation och exempel

**Files:** Modify `client/src/editor/quizDraft.ts`, `client/src/editor/RoundForm.tsx`, `client/src/editor/ItemForm.tsx`, `client/src/editor/RoundList.tsx`, `docs/quiz-format.md`, `quizzes/exempel.json`. Test: `client/test/quizDraft.test.ts`.

**Interfaces:**
- Produces i `quizDraft.ts`: `DraftItem.clues?: string[]`; `addClue(round)` (tom rebus `{ id: 'c<n>', title: '', artist: '', clues: [] }`); `cluesFromText(text: string): string[]` (en rad per ledtråd, trimmade, tomma bort); `parseCluePoints(text: string): number[] | undefined` ("10, 8, 6" → [10,8,6]; tomt → undefined).

- [ ] **Step 1: Failing tests** för `addClue`, `cluesFromText`, `parseCluePoints` (inkl. "10,,8" → [10, 8] och "a" → undefined).
- [ ] **Step 2:** → FAIL
- [ ] **Step 3:** Editor: typnamn "Ledtrådar (rebus)"; rundinställning poängsteg som textfält; "+ Rebus"; rebusformulär med svar, ledtrådar (textarea), valfri låt (klistra in en Spotify-låtlänk → befintlig `/api/editor/import` → sätter `spotifyUri`, `artist`, `year`), "Spela från start" när låt finns, videofältet. `quiz-format.md` får avsnittet och `exempel.json` en Ledtrådar-runda före finalen med två rebusar.
- [ ] **Step 4:** `npm test` → PASS (inklusive testet som läser exempel.json, om det finns), `npm run build -w client` → OK
- [ ] **Step 5:** Commit `feat: Ledtrådar in the editor, docs and example`

### Task 6: Spela igenom

- [ ] Kör en clues-runda i webbläsaren med två robotlag (rum via script): rubrik, rader, gissning, blockering, dom, facit med låtnotis, Nästa rebus. Kontrollera TV, mobil och quizmaster.
- [ ] Slutgranskning av hela ändringen med en färsk granskare.
