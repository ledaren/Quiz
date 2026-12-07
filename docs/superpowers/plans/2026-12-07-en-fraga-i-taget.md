# En fråga i taget – implementationsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Mål:** Flervalsfrågorna i `questions` visas en i taget, med svaret direkt efter varje fråga. Mobil och TV får plats utan scroll.

**Arkitektur:** `GameState` får `questionNo`, som anger aktuell fråga (0-baserad), och `questionShown`, som säger om svaret på den frågan visas. Två nya värdactions tillkommer: `showAnswer` och `nextQuestion`. Vyerna visar bara aktuell fråga, och svaret per fråga ligger i `questionReveal`. Klienten ritar en fråga i taget.

**Teknik:** TypeScript-monorepo (shared, server, client med React och Vite), vitest.

**Spec:** `docs/superpowers/specs/2026-12-07-en-fraga-i-taget-design.md`

## Globala krav
- Gäller bara rundtypen `questions`. `lyrics` och `film` använder samma regler (`questionRules`) men får inte ändras.
- Svensk text i gränssnittet. Filerna har LF-radslut.
- Commits slutar med `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Riskpunkter att granska
1. **Ångra efter Visa svar och efter Nästa fråga.** Ångra ska stega tillbaka exakt ett steg.
2. **Ett blockerat eller frånkopplat lag** får inte hindra att frågan stängs när alla andra har svarat.
3. **Svar på en fråga som inte är öppen,** till exempel en gammal klient som skickar alla frågor. Det ska avvisas med "Den frågan är inte öppen".
4. **Ett sparat rum mitt i en `questions`-låt från före ändringen.** Saknas `questionNo` ska den tolkas som 0.
5. **En låt med en enda fråga.** Flödet blir Öppna fråga 1, Visa svar, Visa facit, utan Nästa fråga.

---

### Task 1: shared – en fråga i taget

**Filer:** `shared/src/types.ts`, `shared/src/rounds/questions.ts`, `shared/src/rounds/common.ts` (`resetItemState`), `shared/src/game.ts` (UNDOABLE, CLEARS_VIDEO och fall för de nya actions), `shared/src/protocol.ts` (HOST_ACTIONS), `shared/src/powerups.ts`, `shared/src/views.ts`, `shared/src/normalize*` (om `normalizeState` finns), `shared/test/questions.test.ts` samt de tester som skickar flera frågor samtidigt.

**Gränssnitt som skapas:**
- `GameState.questionNo: number` och `GameState.questionShown?: boolean`. Båda nollställs i `resetItemState`.
- Actions: `{ type: 'showAnswer' }` och `{ type: 'nextQuestion'; now: number }`, båda värdactions.
- `PublicView.questionNo?: number` (1-baserad), `questionCount?: number` och `questionReveal?: { questionId: string; answer: string; picks: Record<string, string> }`.
- I `questions`-rundan innehåller `PublicView.questions` bara aktuell fråga fram till låtens facit, och därefter alla frågor.
- `answeredTeamIds` räknar i `questions`-rundan bara de lag som svarat på aktuell fråga.
- `FiftyHint.hidden` innehåller bara aktuell fråga.

- [ ] **Steg 1:** Skriv tester i `shared/test/questions.test.ts` (describe "en fråga i taget") och se dem misslyckas:
  - `shows only the current question until the song is revealed`
  - `accepts only the open question` (fel: "Den frågan är inte öppen")
  - `locks an answer when the team taps` (fel: "Svaret är låst")
  - `closes the question when every connected, unblocked team has answered` (`answersClosesAt` blir `now`)
  - `shows the answer and who picked what` (`showAnswer` ger `questionReveal`, fasen blir `playing` och svaret låses)
  - `opens the next question straight away` (`nextQuestion` ger `questionNo` 1, fasen `answering` och ny deadline. Det går inte före `showAnswer` och inte på sista frågan: "Det finns ingen fler fråga")
  - `scores every question at the song's reveal`
  - `undoes showAnswer and nextQuestion one step at a time`
  - `50/50 hides two wrong choices on the current question only and can be used again on the next`
  - `reads a saved state without questionNo as the first question`
- [ ] **Steg 2:** Implementera. `submitTexts` i flerval tar bara emot aktuell frågas id och svaret låses vid första tryck. När alla anslutna lag som inte är blockerade har svarat sätts `answersClosesAt = a.now`; serverns timer stänger då direkt. `showAnswer` kräver fasen `playing` eller `answering` och att svaret inte redan visas. Det stänger svaren och sätter `questionShown`. `nextQuestion` kräver `questionShown` och att det finns en fråga till. Det ökar `questionNo`, nollställer `questionShown` och `fifty`, och öppnar svar med `answerSeconds`. 50/50-felet blir "Ni har redan 50/50 på den här frågan" i `questions`.
- [ ] **Steg 3:** Uppdatera de befintliga tester som skickar flera frågor i samma `submitTexts` eller byter svar i flerval. Varje ändring motiveras med en `Ruling:`.
- [ ] **Steg 4:** `npm test -w shared && npm test -w server`. Förväntat: allt grönt.
- [ ] **Steg 5:** Commit: `feat(shared): one multiple-choice question at a time`.

### Task 2: klient – värd, mobil och TV

**Filer:** `client/src/pages/Host.tsx` (`primaryStep`), `client/src/rounds/choices.tsx`, `client/src/rounds/ScreenRound.tsx`, `client/src/rounds/TeamRound.tsx`, `client/src/rounds/HostRound.tsx`, `client/src/waitText.ts` eller `taskText.ts` vid behov, `client/src/theme.css`. Nytt: `client/src/questionStep.ts` med ett test i `client/test/questionStep.test.ts`.

**Gränssnitt som skapas:** `questionStep(v: HostView): { label: string; action: HostActionIn }` för värdens primärknapp i `questions`:
- Ingen fråga har öppnats: "Öppna fråga N" (`openAnswers`).
- Frågan är öppen eller har stängts utan att svaret visats: "Visa svar (x av y har svarat)" (`showAnswer`).
- Svaret visas och det finns fler frågor: "Nästa fråga (N av M)" (`nextQuestion`).
- Svaret visas på sista frågan: "Visa facit" (`reveal`).

- [ ] **Steg 1:** Testa `questionStep` för de fyra lägena, inklusive en låt med en enda fråga, och se testet misslyckas.
- [ ] **Steg 2:** Implementera `questionStep` och använd den i `primaryStep`.
- [ ] **Steg 3:** Mobil: `ChoiceAnswers` visar en fråga ("Fråga N av M") och fyra knappar som fyller skärmen. Efter tryck visas "Svar låst: ▲ X". Vid `questionReveal` visas "Rätt!" eller "Fel – rätt svar: X".
- [ ] **Steg 4:** TV: aktuell fråga visas stort med `ChoiceBoard`. Vid `questionReveal` framhävs rätt alternativ och lagens namn står på det de valde. Vid låtens facit visas en kompakt lista med frågor och rätt svar. Värdens svarslista visar aktuell fråga.
- [ ] **Steg 5:** Overflow: TV-roten får `height: 100vh; overflow: hidden`, och rubriken på sidan där man går med får en storlek som krymper (`clamp`) och radbryts. Kontrollera i webbläsaren på 375×812 och 1024×768 att `scrollHeight` inte är större än `innerHeight` medan lagen svarar, när svaret visas och vid facit.
- [ ] **Steg 6:** `npx tsc --noEmit -p client`, `npm test` och `npm run build`. Förväntat: allt grönt.
- [ ] **Steg 7:** Commit: `feat(client): one question at a time on TV, phones and host`.

### Task 3: dokumentation

- [ ] **Steg 1:** Uppdatera avsnittet `questions` i `docs/quiz-format.md` med det nya flödet och 50/50 per fråga.
- [ ] **Steg 2:** Commit: `docs: one question at a time`.
