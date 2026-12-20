# Fas 3 – Power-ups och final Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Joker, Blockerare, 50/50 och en finalrunda med satsning, serverauktoritativt och synligt i lag-, quizmaster- och TV-vyerna.

**Architecture:** Ett gemensamt power-up-lager i `shared/src/game.ts` + ny `shared/src/powerups.ts`. All poäng går via `award()` (joker ×2) och en central `computeAwards()`/`rescore()` som även hanterar finalens insatser. Grentyperna får en valfri `fraction()` för finalen.

**Tech Stack:** TypeScript, Vitest, Fastify + Socket.IO, React 19 (befintligt).

**Spec:** `docs/superpowers/specs/2026-12-05-fas3-powerups-design.md`

## Global Constraints
- All UI-text på svenska.
- Standardförråd `{ joker: 1, blocker: 1, fifty: 1 }`.
- Joker: bara i `roundIntro`, en per runda och lag, aldrig i final.
- Blockerare: bara i `playing`/`answering`, inte på sig själv, en gång per mållag och låt.
- 50/50: bara i `playing`/`answering`, inte i thread.
- Final: endast sista rundan, typer `questions | lyrics | year | timeline`. Insats är 0..max(poäng, 0), låses när svaren öppnas. Ger −insats om f = 0, annars insats·f avrundat till 0,5.
- Insatser, 50/50-ledtrådar och blockerade svar får inte läcka till andra lag eller TV:n före facit.
- `quizSchemaVersion = 3`. Gamla sparade rum ska laddas via `normalizeState`.
- Commits slutar med `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. **Blockering av ett lag vars trådgissning redan dömts rätt med joker** → hela den utdelade poängen (inklusive dubbleringen) dras av. Test i Task 3.
2. **Dömning efter facit i en jokerrunda eller i finalen** → poängen justeras med skillnaden mellan nya och gamla utdelningar, aldrig dubbelt. Test i Task 2 och Task 5.
3. **Lagets poäng sjunker under insatsen innan facit** (t.ex. blockerad trådpoäng i samma runda kan inte hända i finalen, men ±-knappen kan) → förlusten blir ändå bara insatsen; poäng kan bli negativ och det är okej. Test i Task 5.
4. **50/50-ledtråd eller insats syns i ett annat lags vy eller på TV:n** → bara eget lag före facit. Test i Task 4 och Task 5.
5. **Rum sparat före fas 3 laddas** → lagen får fullt förråd och spelet fortsätter. Test i Task 2.

---

### Task 1: Typer och quizvalidering

**Files:**
- Modify: `shared/src/types.ts`, `shared/src/quiz.ts`
- Test: `shared/test/quiz.test.ts`

**Interfaces:**
- Produces:
  - `type PowerupKind = 'joker' | 'blocker' | 'fifty'`
  - `type Powerups = Record<PowerupKind, number>`
  - `Quiz.powerups: Powerups`
  - `Round.final?: boolean`
  - `RoundSettings.yearTolerance: number`
  - `Question.wrong?: string`
  - GameState: `powerups: Record<string, Powerups>`, `jokers: string[]`, `blocked: Record<string, string>` (mål → blockerare), `fifty: string[]`, `wagers: Record<string, number>`, `effect?: { id: number; kind: PowerupKind; teamId: string; targetId?: string }`
  - `ThreadGuess.points?: number`
  - Action: `{ type: 'usePowerup'; teamId: string; kind: PowerupKind; targetId?: string }`, `{ type: 'placeWager'; teamId: string; amount: number }`
  - `quizSchemaVersion = 3`

- [ ] **Step 1: Write failing tests** in `quiz.test.ts`:
  - `defaults powerups to one of each`: `validateQuiz(minimal).powerups` equals `{ joker: 1, blocker: 1, fifty: 1 }`.
  - `reads powerup counts`: `powerups: { joker: 2, blocker: 0 }` → `{ joker: 2, blocker: 0, fifty: 1 }`.
  - `rejects negative or fractional powerup counts`: `{ joker: -1 }` and `{ fifty: 1.5 }` throw.
  - `final only on the last round`: final on round 1 of 2 throws.
  - `final not allowed for intro or thread`: throws.
  - `yearTolerance defaults to 0`.
  - `keeps question.wrong`: a question with `wrong: 'Titanic'` keeps it.
- [ ] **Step 2: Run** `npm test -w shared -- quiz` → expected FAIL.
- [ ] **Step 3: Implement** the types and validation in `types.ts`/`quiz.ts`. `wrong` is optional text. `final` is an optional boolean.
- [ ] **Step 4: Run** `npm test -w shared` → expected PASS. Then run `npx tsc -p shared --noEmit`; it may fail in `game.ts` because createGame lacks the new fields, which Task 2 fixes.
- [ ] **Step 5: Commit** `feat: quiz format for powerups and final`

### Task 2: Inventory, joker and central scoring

**Files:**
- Create: `shared/src/powerups.ts`
- Modify: `shared/src/game.ts`, `shared/src/rounds/common.ts`, `rounds/intro.ts`, `rounds/thread.ts`, `rounds/questions.ts`
- Test: `shared/test/powerups.test.ts`, `shared/test/game.test.ts`

**Interfaces:**
- Consumes: the types from Task 1.
- Produces:
  - `award(s: GameState, teamId: string, pts: number): number` in `rounds/common.ts`. It applies ×2 if `s.jokers` includes the team and the round is not final, adds the result to the score and returns the points actually added.
  - `computeAwards(s): Record<string, number>` and `rescore(s): void` in `game.ts`. `computeAwards` gives the final's awards or `rules.score` with the joker applied. `rescore` adjusts every team's score by the difference against `s.lastAwards` and updates `lastAwards`.
  - `handlePowerup(s, a): void` in `powerups.ts`. In this task only joker; Tasks 3–4 extend it.
  - `resetItemState` also resets `blocked`, `fifty` and `wagers`. `beginRound` resets `jokers`.
  - `effect.id` is incremented on every power-up use.

- [ ] **Step 1: Write failing tests** in `powerups.test.ts`:
  - `a new team gets the quiz inventory`.
  - `joker only in roundIntro`: playing → GameError.
  - `joker once per round`: second use in the same roundIntro → GameError.
  - `joker uses up inventory`: 0 left → a second round's joker → GameError('Ni har inga jokrar kvar').
  - `joker doubles year points at reveal`.
  - `joker doubles intro points at judgeBuzz`.
  - `joker doubles thread points and stores guess.points`.
  - `joker: judgeText after reveal adjusts by the doubled difference` (Half → Right with points 1 gives +1 under joker, total 2).
  - `joker is cleared when the next round starts`.
  - `joker is rejected in a final round`.
  - `normalizeState gives old teams a full inventory` (in `game.test.ts`). Build a state without `powerups`/`jokers` and check it.
- [ ] **Step 2: Run** `npm test -w shared` → the new tests FAIL.
- [ ] **Step 3: Implement.**
  - Replace every `score +=` in intro/thread/reveal with `award`.
  - Remove the post-reveal adjustment from `questions.ts`. Instead, `game.ts` calls `rescore(s)` after the rounds handler when `a.type === 'judgeText' && s.phase === 'revealed'`.
  - `reveal` uses `computeAwards` and `award`. Store `lastAwards` with the points actually added.
  - In `rescore`, the scores of intro/thread are not part of `computeAwards`, so `rescore` only touches the reveal awards.
- [ ] **Step 4: Run** `npm test -w shared` and `npx tsc -p shared --noEmit` → PASS.
- [ ] **Step 5: Commit** `feat: powerup inventory and joker`

### Task 3: Blockerare

**Files:**
- Modify: `shared/src/powerups.ts`, `shared/src/game.ts`
- Test: `shared/test/powerups.test.ts`

**Interfaces:**
- Produces:
  - `usePowerup` blocker.
  - A team action from a team in `s.blocked` (buzz, submitYear, submitTexts, place, guessThread) → `GameError('Ni är blockerade på den här låten')`. The check sits in `game.ts` before `rules.handle`.

- [ ] **Step 1: Write failing tests:**
  - `blocker removes the target's year answer, texts, judgments and placement`.
  - `blocked team cannot answer until next song`; after `next` it can.
  - `blocker on a thread guess judged right removes its points, joker included`: a team with joker and maxPoints 5 gets 10. After the block the score is back to before and the verdict is 'wrong'.
  - `blocker locks the target out in intro`.
  - `blocker not allowed while buzzed`, `not on yourself`, `not twice on the same target and song`, `not in revealed`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test -w shared` → PASS.
- [ ] **Step 5: Commit** `feat: blocker powerup`

### Task 4: 50/50 och vyer för power-ups

**Files:**
- Modify: `shared/src/powerups.ts`, `shared/src/views.ts`
- Test: `shared/test/powerups.test.ts`, `shared/test/views.test.ts`

**Interfaces:**
- Produces:
  - `usePowerup` fifty. It is rejected in thread, and in questions/lyrics when no question has `wrong`.
  - PublicView: `powerups: Record<teamId, Powerups>`, `jokers: string[]`, `blocked: Record<string, string>`, `effect?`, `final: boolean`.
  - TeamView: `myFifty?: { options?: Record<qid, [string, string]>; decade?: number; initials?: { artist: string; title: string } }`. The options are sorted alphabetically with `localeCompare('sv')`. The decade is `Math.floor(year/10)*10`.
- [ ] **Step 1: Write failing tests:**
  - `fifty gives the team two options per question with wrong`.
  - `fifty rejected in thread` and `fifty rejected when no question has wrong`.
  - views: `teamView shows myFifty only for the team that used it`, `publicView never contains fifty hints`, `year/timeline fifty gives the decade`, `intro fifty gives initials`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat: fifty-fifty powerup and powerup views`

### Task 5: Final med satsning

**Files:**
- Modify: `shared/src/game.ts`, `shared/src/rounds/common.ts` (`RoundRules.fraction?`), `rounds/year.ts`, `rounds/questions.ts`, `rounds/timeline.ts`, `shared/src/views.ts`
- Test: `shared/test/final.test.ts`, `shared/test/views.test.ts`

**Interfaces:**
- Produces:
  - `RoundRules.fraction?(s, teamId): number`, which returns 0..1.
  - `placeWager` is allowed in `roundIntro`/`playing` of a final round. It needs an integer 0..max(score, 0), otherwise `GameError('Satsa mellan 0 och <max>')`.
  - The final's `computeAwards` runs for every team.
  - HostView: `wagers`. TeamView: `myWager`. `RevealInfo.wagers` only at reveal.

- [ ] **Step 1: Write failing tests** in `final.test.ts`:
  - `wager must be 0..score`.
  - `wager locked after openAnswers`.
  - `year final: within tolerance wins the wager, otherwise loses it`, with tolerance 2.
  - `questions final: half judged gives half the wager rounded to 0.5`.
  - `no wager counts as 0`.
  - `team without an answer loses its wager`.
  - `judging after reveal in a final adjusts by the difference`.
  - `timeline final: right placement wins`.
  - views: `wagers hidden from other teams and TV before reveal, shown at reveal`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test -w shared` → PASS.
- [ ] **Step 5: Commit** `feat: final round with wagers`

### Task 6: Server – lagåtgärder

**Files:**
- Modify: `shared/src/protocol.ts`, `server/src/index.ts`
- Test: `server/test/rooms.test.ts` (or the existing socket test file)

**Interfaces:**
- Produces:
  - `TeamActionIn` gets `{ type: 'usePowerup'; kind: PowerupKind; targetId?: string }` and `{ type: 'placeWager'; amount: number }`. `TEAM_ACTIONS` is extended.
  - The server coerces `kind` against the list of kinds, `targetId` with `String` and `amount` with `Number`.
- [ ] **Step 1: Write a failing test:** a team sends `usePowerup` blocker against the other team over the socket. The other team's view shows `blocked`, and an unknown `kind` gets an error ack.
- [ ] **Step 2: Run** `npm test -w server` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Commit** `feat: team powerup actions on the server`

### Task 7: Klient-UI

**Files:**
- Create: `client/src/rounds/Powerups.tsx` (PowerupBar, BlockPicker, FiftyHint, WagerForm, ScreenEffect)
- Modify: `client/src/rounds/TeamRound.tsx` (50/50 options as buttons that fill the field), `client/src/pages/Join.tsx`, `Host.tsx`, `Screen.tsx`, `client/src/rounds/HostRound.tsx`, `client/src/rounds/ScreenRound.tsx`, `client/src/theme.css`

**What it shows:**
- **Team phone:**
  - A row with Joker / Blockera / 50/50 and the count left. A button is disabled when it can't be used now.
  - Blockera opens a list of the other teams.
  - Final: the wager form ("Satsa 0–X poäng") before answers open, then "Ni satsade X".
  - Blocked: "Blockerade av <lag>".
- **Quizmaster:** the team list shows 🃏 for an active joker, ⛔ for blocked, and the wager in the final.
- **TV:**
  - A 3-second effect overlay when `effect.id` changes ("Tomtarna blockerar Renarna!", "Renarna kör joker!", "Tomtarna tar 50/50").
  - A joker badge on the scoreboard.
  - Final: "FINAL" on the round intro, and the wagers in the reveal.

- [ ] **Step 1: Implement** the components above.
- [ ] **Step 2: Run** `npm run build -w client` → no errors.
- [ ] **Step 3: Commit** `feat: powerup and final UI`

### Task 8: Docs och exempelquiz

**Files:**
- Modify: `docs/quiz-format.md`, `quizzes/exempel.json`, `shared/test/quiz.test.ts` (the example quiz validates)

- [ ] **Step 1: Write a failing test:** `exempel.json validates and has a final round and a question with wrong`.
- [ ] **Step 2: Update the docs.** Add the `powerups`, `final`, `yearTolerance` and `wrong` sections, plus the rules for each power-up.
- [ ] **Step 3: Update the example.** Add `wrong` to the questions, and add a final round (`year`, 2 songs, `yearTolerance: 2`) at the end.
- [ ] **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Commit** `docs: powerups and final in the quiz format`

### Task 9: E2E i webbläsaren

- [ ] **Step 1:** Run `npm run dev` with a temporary DATA_DIR, then create a room with `exempel.json`. Open the host, the TV and 2 teams on different origins.
- [ ] **Step 2:** Play through:
  - joker in the intro round;
  - blocker during a questions song;
  - 50/50 on a question and on a year;
  - the final with wagers (one team wins, one loses).

  Check the scores, the TV effect, that no hints or wagers leak, and that reloading a team tab keeps its inventory.
- [ ] **Step 3:** Fix bugs with a test first where the bug is logic. Run `npm test` → PASS.

### Task 10: Slutgranskning
- [ ] Review package, opus reviewer with the Review Focus above. Fix Critical/Important with TDD and log the minors.
