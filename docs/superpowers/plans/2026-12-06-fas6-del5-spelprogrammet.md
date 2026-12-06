# Fas 6 del 5 – Spelprogrammet Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** TV:n blir en tv-studio med ljudeffekter, mobilerna får studions färger och quizmastern får Ångra, ljudreglage och fem UX-rättningar.

**Architecture:** Spelläget (shared) får `sfx`, en ögonblicksbild för Ångra och en räknare `undoCount`. TV:n räknar fram ljud ur skillnaden mellan föregående och nuvarande `PublicView` med en ren funktion, `sfxCues`, och spelar dem via en liten ljudhanterare som tål saknade filer. Utseendet byggs i `theme.css` efter mockup B, och de få delar som har logik, som prispallen, tidslinjens etiketter och väntetexterna, läggs i rena funktioner med tester.

**Tech Stack:** TypeScript, React 19, Vite, Vitest (node-miljö i client), Fastify och Socket.IO, ren reducer i `shared`.

**Spec:** `docs/superpowers/specs/2026-12-06-fas6-del5-spelprogrammet-design.md`. Utseendet följer `.b` i `docs/superpowers/mockups/tv-forslag.html`.

## Global Constraints
- **Ljud på TV:n:**
  - Bara TV:n spelar ljud. Mobilerna har bara vibration.
  - Ingen effekt hörs när en video visas, när ljudet är avstängt eller vid första vyn efter laddning eller återanslutning.
  - Ljud hörs bara när spelet går framåt. Bakåtsteg, till exempel efter Ångra, är tysta.
  - En saknad eller trasig ljudfil ger tystnad och får aldrig kasta.
- **Animationer:** `prefers-reduced-motion` tar bort rörelse och väntan men inte ljudet. Rumskod, nedräkning och facit syns tydligt hela tiden.
- **Gamla sparade rum:** all ny state ska fungera efter `normalizeState`.
  - `sfx` har förvalet `{ on: true, volume: 2 }`.
  - `undo` och `undoCount` får saknas.
- **Ångra:**
  - Ett steg, utan "gör om", och Ångra själv går inte att ångra.
  - Ångra ändrar inte `sfx`, video eller anslutningar.
- **Musiken:** ingen sänkning av musiken när en effekt spelar. Volymen gäller bara effekterna, med steget 1 som 0.35, 2 som 0.65 och 3 som 1.0.
- **Ljudfiler:**
  - Laddas ner först efter användarens ok per fil, med filnamn, källa, storlek och licens.
  - Licensen ska vara CC0. Mixkit eller Pixabay används bara om användaren uttryckligen godkänner det.
  - Filerna ska vara högst cirka 150 kB och redovisas i `client/public/sfx/LICENSES.md`.
- **Inga nya typsnitt och inga nya npm-beroenden.** Editorn ändras inte.
- **Copy och commits:**
  - Copy är på svenska och exakt som specen anger: "Ångra", "Effekter på/av", "Grattis, …!", "Rätt!" och "Låt X av Y".
  - Commits slutar med `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Ingen push.

## Review Focus
1. **Ångra efter att svarstiden gått ut.** Ett återställt `answering` vars `answersClosesAt` ≤ now blir `playing` direkt, och serverns timer schemaläggs inte för en passerad tid. Testet ligger i Task 2.
2. **Ångra under pausen och Ångra av `startIntermission` eller `endIntermission`.** Båda ska fungera, eftersom `undo` måste vara tillåten under pausen. Testet ligger i Task 2.
3. **Att serverns automatiska `closeAnswers` inte skriver över ögonblicksbilden**, så att Ångra efter en automatisk stängning fortfarande ångrar quizmasterns senaste steg. Testet ligger i Task 2.
4. **TV:n får en vy efter Ångra som ser ut som ett framåtsteg**, till exempel buzz igen eller pausen igen. Den ska vara tyst eftersom `undoCount` ändrades. Testet ligger i Task 3.
5. **Delad förstaplats:**
   - Prispallen ställer lagen på samma steg (1, 1, 3).
   - "Grattis" nämner alla.
   - Quizmasterns slutvy visar alla vinnare.

   Testerna ligger i Task 4 och Task 6.

---

### Task 1: Ljudinställningen i spelläget (`sfx`, `setSfx`)

**Files:**
- Modify: `shared/src/types.ts`, `shared/src/game.ts`, `shared/src/views.ts`, `shared/src/protocol.ts`
- Test: `shared/test/sfx.test.ts` (ny)

**Interfaces:**
- Produces:
  - `export type SfxVolume = 1 | 2 | 3`.
  - `GameState.sfx: { on: boolean; volume: SfxVolume }`.
  - Action `{ type: 'setSfx'; on: boolean; volume: SfxVolume }`, med i `HostAction` och `HOST_ACTIONS`.
  - `PublicView.sfx: { on: boolean; volume: SfxVolume }`.

- [ ] **Step 1: Write the failing tests** in `shared/test/sfx.test.ts`:
  - `createGame` gives `sfx` equal to `{ on: true, volume: 2 }`.
  - `normalizeState` of an old state without `sfx` gives `{ on: true, volume: 2 }`.
  - `setSfx { on:false, volume:3 }` updates `s.sfx` in the lobby, during `answering` and during the pause (`intermission`).
  - `setSfx` with `volume: 4` or `on: 'ja'` throws `GameError`.
  - `publicView(s).sfx` equals `s.sfx`.
- [ ] **Step 2: Run** `npm test -w shared -- sfx`. Expected: FAIL (the `sfx` property is missing).
- [ ] **Step 3: Implement:**
  - Add the types.
  - Set the default in `createGame`.
  - Fix `normalizeState`: `s.sfx = old.sfx ?? fresh.sfx`. This already works through the spread if `createGame` sets it, but the test pins it.
  - Add the `case 'setSfx'` with validation.
  - Add `'setSfx'` to `INTERMISSION_ACTIONS`.
  - Add `sfx` to `publicView`.
  - Add it to `HostAction`/`HOST_ACTIONS` in `protocol.ts`.
- [ ] **Step 4: Run** `npm test -w shared`. Expected: PASS, all of it.
- [ ] **Step 5: Commit** `feat: sound effect setting in game state`.

### Task 2: Ångra (H1) in shared and the server

**Files:**
- Modify: `shared/src/types.ts`, `shared/src/game.ts`, `shared/src/views.ts`, `shared/src/protocol.ts`, `server/src/index.ts`, `server/src/rooms.ts`
- Test: `shared/test/undo.test.ts` (ny), `server/test/rooms.test.ts`

**Interfaces:**
- Consumes: `GameState.sfx` from Task 1.
- Produces:
  - `GameState.undo?: GameState`, a snapshot without its own `undo`.
  - `GameState.undoCount?: number`.
  - Action `{ type: 'undo'; now: number }`. In `HOST_ACTIONS` it is `'undo'`, and the client sends it without `now`, like `openAnswers`.
  - `closeAnswers` gets `auto?: true`.
  - `PublicView.undoCount: number`, defaulting to 0.
  - `HostView.canUndo: boolean`.
- **Rules:**
  - `UNDOABLE = startRound, play, openAnswers, closeAnswers (not auto), reveal, next, adjustScore, judgeBuzz, judgeText, judgeThread, startIntermission, endIntermission`.
  - Before such an action, save `structuredClone(prev)` without `undo` as `s.undo`.
  - Every other action leaves `s.undo` unchanged.

- [ ] **Step 1: Write the failing tests** in `shared/test/undo.test.ts`, using `gameWith`/`run` from `helpers.ts`:
  - `undo restores the state before reveal`: after `reveal`, the scores are back, `phase` is `answering` (when `now` is before the deadline), and `canUndo` is false afterwards.
  - `undo twice throws`: the second `undo` throws `GameError` with the message `/Inget att ångra/`.
  - `undo keeps new teams and connections`: team `c` joins after `reveal` and `a` gets `setConnected false`. After `undo`, `c` still exists with its power-ups, and `a.connected` is false.
  - `undo keeps sfx and video`: `setSfx` and `showVideo` after the action survive `undo`.
  - `undo of openAnswers removes answers`: `submitYear` after `openAnswers`, then `undo`, gives `answers` equal to `{}` and `phase` `playing`.
  - `restored answering past the deadline closes`: `openAnswers now:0` (30 s), `reveal`, then `undo now: 999_999`. The result is `phase` `playing` with `answersClosesAt` undefined.
  - `undo works during and of the intermission`:
    - `startIntermission` then `undo` gives `intermission` undefined.
    - `startIntermission`, `endIntermission`, `undo` gives `intermission` true.
  - `auto closeAnswers keeps the snapshot`: `openAnswers`, then `closeAnswers auto:true`, then `undo`. The result is `playing` with `answersOpened` false, which means the `openAnswers` was undone.
  - `undoCount increases`: it is 0 to begin with, and 1 after `undo` in both `publicView` and `hostView`.
  - `saved snapshot has no nested undo`: two undoable actions in a row leave `s.undo.undo` undefined.
- [ ] **Step 2: Run** `npm test -w shared -- undo`. Expected: FAIL.
- [ ] **Step 3: Implement in `game.ts`:**
  - Store the snapshot at the top of `applyAction` when `UNDOABLE` matches and `!(a.type==='closeAnswers' && a.auto)`.
  - `case 'undo'`:
    - Take `r = structuredClone(s.undo)`, or throw `GameError('Inget att ångra')` if there is none.
    - Keep `sfx`, `video` and `videoSeq` from `s`.
    - For teams:
      - each team in `r.teams` takes `connected`, `name` and `color` from `s`;
      - teams in `s` that are missing from `r` are appended together with `s.powerups[id]`.
    - If `r.phase === 'answering' && (r.answersClosesAt ?? 0) <= a.now`, set `r.phase = 'playing'` and clear `answersClosesAt`.
    - Set `r.undoCount = (s.undoCount ?? 0) + 1` and `delete r.undo`.
  - Add `'undo'` to `INTERMISSION_ACTIONS`. `undo` is not in `CLEARS_VIDEO`.
  - `views.ts`:
    - `publicView.undoCount = s.undoCount ?? 0`;
    - `hostView.canUndo = !!s.undo`.
- [ ] **Step 4: Run** `npm test -w shared`. Expected: PASS.
- [ ] **Step 5: Server.**
  - In `index.ts`, `host:action` adds `now: Date.now()` for `undo` too.
  - In `rooms.ts`, `scheduleClose` dispatches `{ type: 'closeAnswers', auto: true }`.
  - Add a test to `server/test/rooms.test.ts`: `undo via host:action restores and re-arms the close timer`. Follow the file's existing pattern. After `openAnswers`, `reveal` and `undo`, the state is `answering` and is auto-closed after `answerSeconds`, using a short `answerSeconds` in the quiz.
- [ ] **Step 6: Run** `npm test -w server`. Expected: PASS.
- [ ] **Step 7: Commit** `feat: host undo of the last game step`.

### Task 3: Ljudögonblick och ljudhanterare på TV:n

**Files:**
- Create: `client/src/sfx.ts`, `client/test/sfx.test.ts`
- Modify: `client/src/pages/Screen.tsx`

**Interfaces:**
- Consumes: `PublicView.sfx`, `PublicView.undoCount` from Tasks 1 and 2.
- Produces:
  - `export type Cue = 'join' | 'jingle' | 'buzzer' | 'bonk' | 'swoosh' | 'tick' | 'gong' | 'drumroll' | 'tada' | 'zap' | 'applause' | 'fanfare'`.
  - `export function sfxCues(prev: PublicView | undefined, next: PublicView): Cue[]`.
  - `export function tickCue(prevSec: number | undefined, sec: number | undefined): boolean`. It is true when `sec` is 5, 4, 3, 2 or 1 and differs from `prevSec`.
  - `export function createSfx(make?: (url: string) => AudioLike): { unlock(): void; play(cue: Cue, s: { on: boolean; volume: 1|2|3 }): void }`, where `AudioLike = { volume: number; currentTime: number; play(): Promise<void> | void }`.
  - The default factory is `new Audio('/sfx/<cue>.mp3')`.
  - `export const VOLUME = { 1: 0.35, 2: 0.65, 3: 1 }` and `export const GAIN: Record<Cue, number>`, all 1 for now. GAIN is adjusted after the files exist, in Task 7.
- **`sfxCues` rules, in order:**
  - **No sound at all when:**
    - `prev` is undefined;
    - `next.video` is set;
    - `next.undoCount !== prev.undoCount`;
    - `next.code !== prev.code`.
  - **`join`:** `next.teams` contains an id that `prev` lacks.
  - **`jingle`:** `next.phase==='roundIntro'` and either `prev.phase==='lobby'` or `next.roundNo > prev.roundNo`.
  - **`buzzer`:** `next.buzzTeamId` is set and differs from `prev.buzzTeamId`.
  - **`bonk`:** `next.lockedOut.length > prev.lockedOut.length`.
  - **`swoosh`:** `prev.phase !== 'answering' && next.phase === 'answering'`.
  - **`gong`:** `prev.phase==='answering' && next.phase==='playing'`.
  - **`drumroll` and `tada`:** `next.phase==='revealed' && prev.phase !== 'revealed'`, with the same `roundNo` and `itemNo`.
  - **`zap`:** `(next.effect?.id ?? 0) > (prev.effect?.id ?? 0)`.
  - **`fanfare`:** `next.phase==='finished' && prev.phase !== 'finished'`.
  - **Standings:** `export function standingsStart(prev, next): boolean`, with the same silent cases. It is true when `next.intermission && !prev.intermission`, or when `finished` begins.
    - Only then does Screen give `Standings` an `onStep` that plays `drumroll` per team and `applause` at the leader, as described in Task 4.
    - `sfxCues` gives no sound for the pause itself, so the drum roll is never played twice.
- **Playback:** `createSfx.play`:
  - does nothing when `!s.on`;
  - caches one element per cue;
  - sets `currentTime = 0` and `volume = VOLUME[v] * GAIN[cue]`;
  - wraps `play()` in try/catch plus `.catch(() => {})`.

  `unlock()` creates every element and calls `load?.()`, so that the click on "Starta TV-vyn" unlocks playback.

- [ ] **Step 1: Write the failing tests** in `client/test/sfx.test.ts`, with a `view(over)` helper that builds a minimal `PublicView`:
  - One test per rule above, so each cue is tested once.
  - `first view is silent`.
  - `video silences`.
  - `undo is silent even when it looks forward`: `prev` is in a pause with `undoCount` 0 and `next` is back from the pause with `undoCount` 1, and then the reverse; both give `[]`, and `standingsStart` is false.
  - `standingsStart`: true at the start of the pause and at `finished`, false while the pause continues.
  - `gong not on reveal`: answering to revealed gives `drumroll` and `tada`, not `gong`.
  - `next song is silent`: revealed to playing gives `[]`.
  - `tickCue`: (6,5) is true, (5,5) is false, (1,0) is false, (undefined,3) is true.
  - **`createSfx`:**
    - with a fake factory, `play('buzzer', {on:true, volume:3})` sets the volume to 1 and calls `play`;
    - `on:false` makes no call;
    - a factory whose `play()` throws, or returns a rejected promise, does not throw.
- [ ] **Step 2: Run** `npm test -w client -- sfx`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `client/src/sfx.ts`.
- [ ] **Step 4: Run** `npm test -w client`. Expected: PASS.
- [ ] **Step 5: Wire it up in `Screen.tsx`:**
  - Create one `createSfx()` in a `useRef`.
  - "Starta TV-vyn" calls `unlock()`.
  - A `useRef` holds the previous view.
  - On every new view, if `started` is true, play `sfxCues(prev, view)`, then update the ref. The ref is always updated, so missed sounds are never replayed.
  - Ticks: `tickCue(prevSecondsLeft, secondsLeft)` during `answering`, but not when `view.video` is set.
  - Reveal hold: when the cues contain `drumroll` because of `revealed` and reduced motion is off, the TV shows "Och svaret är…" for 1500 ms before the answer turns over, then plays `tada`. The `tada` is therefore delayed 1500 ms, not played at once.
  - On reload the first view gives no cues, so the final state shows directly.
- [ ] **Step 6: Run** `npm run build -w client`. Expected: no TS errors.
- [ ] **Step 7: Commit** `feat: tv sound cues and sound manager`.

### Task 4: TV:n i studiostil

**Files:**
- Create: `client/src/podium.ts`, `client/test/podium.test.ts`
- Modify: `client/src/theme.css`, `client/src/pages/Screen.tsx`, `client/src/components/Standings.tsx`, `client/src/components/YearLine.tsx`, `client/src/rounds/ScreenRound.tsx`, `client/src/rounds/Powerups.tsx` (only the class for `ScreenEffect`)

**Interfaces:**
- Consumes: `Cue` and the sound manager from Task 3. `Standings` gets an `onStep?(i: number, last: boolean)` prop, which Screen sets only when `standingsStart` is true (Task 3).
- Produces:
  - `export function podium(rows: StandingRow[]): { steps: { place: number; teams: StandingRow[] }[]; rest: StandingRow[] }`. Steps are grouped by `place`. Only places ≤ 3 go on the podium, ordered by place, and everything else goes in `rest`.
  - `export function winnersText(rows: StandingRow[]): string`. It gives `"Tomtarna"`, `"Tomtarna och Renarna"` or `"A, B och C"` for all teams with place 1.
  - `export function labelLanes(pos: number[], correct: number, gap = 9): number[]`.
    - `pos` holds percentages sorted ascending, and the function returns a lane per dot.
    - Even lanes go above the line, odd lanes below, and the distance from the line grows with `Math.floor(lane/2)`.
    - Two dots within `gap` % of each other never share a lane.
    - A dot within `gap/2` % of `correct` never gets lane 0, because the yellow bar sits there.
- **Look, following mockup B (`.b`):**
  - The stage background `.screen` is the radial `#3a0f16 → #1a0609 → #0b0204`, with slowly sweeping spotlights. The sweep is off under reduced motion.
  - A `.marquee` sign with bulbs chasing round the edge, used for the lobby's quiz title and the round intro's round name.
  - The room code and QR stay large and static.
  - Teams in the lobby pop up as name tags.
  - The round intro shows "Runda X av Y" and the rule text.
  - Playing shows a glowing equalizer and "Låt X av Y".
  - The answer countdown is `.clock`. Under 6 s it pulses red, and team chips light up when they have answered.
  - Buzz shows a full-screen flash in the team colour and the team name large.
  - The reveal uses `.rights` (gold for right, dimmed for wrong) in the shared reveal and in the year round.
  - The film image and video sit in a `.monitor` frame.
  - The pause and the end show a podium (`.podium .s1/.s2/.s3`). Steps grow in from last place to the leader, and the list holds the rest.
  - At the end there is CSS-only confetti, plus "Grattis, {winnersText}!".

- [ ] **Step 1: Write the failing tests** in `client/test/podium.test.ts`:
  - `podium groups ties`: places [1,1,3,4] give steps `[{place:1, teams:[A,B]}, {place:3, teams:[C]}]` and rest `[D]`.
  - `podium with two teams` gives two steps and no rest.
  - `winnersText` for one, two and three winners.
  - **`labelLanes`:**
    - `[10, 12, 50]` with correct 80 gives three lanes where 10 and 12 differ;
    - `[50]` with correct 51 gives a lane other than 0;
    - widely spaced dots all get lane 0 or 1.
- [ ] **Step 2: Run** `npm test -w client -- podium`. Expected: FAIL.
- [ ] **Step 3: Implement** `client/src/podium.ts`.
- [ ] **Step 4: Run** `npm test -w client`. Expected: PASS.
- [ ] **Step 5: Build the look** according to the list above. `YearLine` uses `labelLanes`, setting the lane as a CSS variable `--lane` for the label's offset. `Standings` uses `podium()` and `winnersText()` and calls `onStep`.
- [ ] **Step 6: Verify in the browser.**
  - Use `node_modules/.cache/drive.mjs` with a host-created room, which has no Spotify.
  - At 1280×720, take screenshots of the lobby, round intro, playing, answering (also under 6 s), buzz, reveal, Närmast året with labels close together, the pause with a shared 1st place, and the end.
  - Check that the room code, the countdown and the answer are readable, and that reduced motion (emulated) shows the final state directly.
- [ ] **Step 7: Run** `npm run build -w client && npm test -w client`. Expected: PASS.
- [ ] **Step 8: Commit** `feat: game-show studio look on tv`.

### Task 5: Mobilerna

**Files:**
- Create: `client/src/waitText.ts`, `client/test/waitText.test.ts`
- Modify: `client/src/pages/Join.tsx`, `client/src/rounds/TeamRound.tsx`, `client/src/theme.css`

**Interfaces:**
- Produces: `export function waitText(v: Pick<PublicView, 'phase'|'roundType'|'itemNo'|'itemCount'>): { title: string; text: string }`.
- **Copy:**
  - `playing` or `buzzed` gives the title `Låt {itemNo} av {itemCount}`.
    - In film the title is instead `Bild {itemNo} av {itemCount}`.
    - In the timeline round, `itemNo`/`itemCount` already exclude the start card.
  - The text depends on the round type:
    - year, nearYear, questions, lyrics, timeline: `Lyssna – snart får ni svara.`;
    - film: `Titta på TV:n – snart får ni svara.`;
    - otherwise: `Lyssna noga.`
  - `answering` for a team that has already answered or is blocked uses the same title with the text `Väntar på de andra lagen.`

- [ ] **Step 1: Write the failing tests** for `waitText`: a year song 3 of 5, film 2 of 4, a timeline round, and intro.
- [ ] **Step 2: Run** `npm test -w client -- waitText`. Expected: FAIL.
- [ ] **Step 3: Implement**, and use it in `Join.tsx` in place of today's `Lyssna…`.
- [ ] **Step 4: Style the phones:**
  - Studio colours through the same CSS variables as the TV (the stage background on `.page.team`).
  - The team colour as a strip in `.team-bar`.
  - The `.buzz` button glows in a slow pulse, with no pulse under reduced motion.
  - In `TeamReveal`, when `myAward > 0`, show a short golden "Rätt!" burst (CSS, about 900 ms) and call `navigator.vibrate?.([60, 40, 120])` once per reveal, in a try block.
  - A wrong answer gets only the calm text that is there today.
- [ ] **Step 5: Run** `npm run build -w client && npm test -w client`. Expected: PASS. Then take browser screenshots of a phone at 375×812 for wait, buzz, slider and the right-answer reveal.
- [ ] **Step 6: Commit** `feat: studio look and clearer waiting on phones`.

### Task 6: Quizmastern, H1–H6

**Files:**
- Modify: `client/src/pages/Host.tsx`, `client/src/theme.css`
- Test: `client/test/podium.test.ts` (`winnersText` is already covered). The host's tie rule is pinned in shared: `shared/test/views.test.ts`.

**Interfaces:**
- Consumes:
  - `HostView.canUndo` and `{type:'undo'}` from Task 2;
  - `{type:'setSfx', on, volume}` and `view.sfx` from Task 1;
  - `winnersText` from Task 4.
- **Behaviour:**
  - **H1:** an "Ångra" button (`btn-quiet`) in `sticky-action`, to the left of the main button. It is shown when `view.canUndo`, also during the pause.
  - **H2:** during `view.intermission`, only "Fortsätt" and the teams' −/+ buttons are shown. The facit panel's buttons, "Visa video", the pause button and the Spotify panel are hidden.
  - **H3:** "Visa facit direkt" and "Stäng svaren" move to their own `.row.host-secondary` under the facit panel, separate from the main button and from "Spela igen"/"Pausa musiken".
  - **H4:** when `spotifyOk && deviceId`, the Spotify panel collapses to one line: "Spelar på: {name}" and the button "Byt", which expands the panel again. Otherwise the panel looks as it does today.
  - **H5:** the end view shows "Vinnare: {winnersText(view.standings.teams)}".
  - **H6:** a panel with a checkbox "Effekter på/av" and three volume buttons "1 2 3", where the active one is highlighted. Both send `setSfx`. It is shown in every phase.

- [ ] **Step 1: Write the failing test** in `shared/test/views.test.ts`: `hostView standings at finished include all tied winners with place 1`. It is RED only if `standings` is missing from the host view when the quiz is finished. If it passes at once, ledger that `hostView` already inherits `standings` and let the client step carry the change.
- [ ] **Step 2: Run** `npm test -w shared -- views`. Note the result.
- [ ] **Step 3: Implement H1–H6** in `Host.tsx`.
- [ ] **Step 4: Run** `npm run build -w client && npm test`. Expected: PASS across all three workspaces.
- [ ] **Step 5: Verify in the browser with `drive.mjs`:**
  - Ångra after "Visa facit" brings back "Visa facit".
  - The pause shows only "Fortsätt" and −/+, plus "Ångra".
  - The sound settings reach the TV view (`view.sfx`).
  - A shared winner is shown with both names.
- [ ] **Step 6: Commit** `feat: host undo, sound controls and calmer controls`.

### Task 7: Ljudfilerna (kräver användarens ok per fil)

**Files:**
- Create: `client/public/sfx/<cue>.mp3` (12 files), `client/public/sfx/LICENSES.md`
- Modify: `client/src/sfx.ts` (`GAIN` only)

- [ ] **Step 1: Search for candidates**, one per `Cue`, CC0 first.
  - Look on Freesound with the CC0 filter, on OpenGameArt and on Kenney.
  - Record the filename, the source URL, the size and the licence for each.
  - Files that are not mp3 are listed as they are. Rule on the format in the ledger, since `new Audio` in Chrome and Edge also plays ogg and wav.
- [ ] **Step 2: STOP. Show the list to the user** and wait for an ok per file. Nothing is downloaded before then. Any file that isn't CC0 is marked clearly with its licence.
- [ ] **Step 3: Download the approved files** into their own empty folder in the scratchpad.
  - Check the type with `file` and the size against the ~150 kB limit.
  - Then copy them to `client/public/sfx/<cue>.<ext>`.
  - If the extension isn't mp3, `createSfx` gets a filename table instead of `<cue>.mp3`.
- [ ] **Step 4: Write `LICENSES.md`**, one row per file: cue, filename, source URL, creator, licence and download date.
- [ ] **Step 5: Even out the levels.** There is no ffmpeg on the machine, so the files aren't re-encoded. Balance them by ear with `GAIN` in `sfx.ts`, listening on the TV view in the browser, and note in the ledger that the final adjustment happens at the dress rehearsal.
- [ ] **Step 6: Run** `npm run build -w client && npm test -w client`. Expected: PASS. Run through one round in the browser and check that the sounds play.
- [ ] **Step 7: Commit** `feat: sound effect files with licenses`.
