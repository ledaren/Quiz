# Närmast året Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lägg till grentypen `nearYear` ("Närmast året"):
- poäng efter avstånd enligt en skala per runda;
- en slider i mobilen som ersätter knappsatsen i både `year` och `nearYear`;
- en tidslinje med lagens prickar på TV:n vid facit.

**Architecture:**
- Ny `RoundRules` i `shared/src/rounds/nearYear.ts`. Den återanvänder `submitYear` och poängsätts med `scoreNearYear` i `score.ts`.
- `RoundSettings` får `nearScale`, `sliderMin` och `sliderMax`. `publicView` exponerar `yearRange`, `nearScale` och `reveal.points`.
- Klienten får ren logik i `client/src/yearSlider.ts`, som testas med Vitest, samt komponenterna `YearSlider` (mobil) och `YearLine` (TV).

**Tech Stack:** TypeScript, React 19, Vitest, befintlig shared/server/client-monorepo.

**Spec:** `docs/superpowers/specs/2026-12-06-narmast-aret-design.md`

## Global Constraints

- Grentyp `nearYear`. Namnet i editorn är "Närmast året".
- Förvald skala `[{ within: 0, points: 5 }, { within: 2, points: 3 }, { within: 5, points: 1 }]`. Den första raden vars `within` ≥ avståndet ger poängen, annars 0.
- Förvalt sliderintervall 1950–2025. Intervallet ligger alltid inom `MIN_YEAR`–`MAX_YEAR` (1900–2030).
- `nearYear` får inte vara final.
- 50/50 i `nearYear` ger rätt decennium, och slidern låses till decenniet.
- Regeltext för `nearYear`: "Gissa året – ju närmare, desto fler poäng". Skalraden: "Exakt 5 p · ±2 år 3 p · ±5 år 1 p", genererad ur skalan.
- Knappen i mobilen heter "Lås svaret". Laget kan skicka om tills tiden går ut.
- Totalpoäng syns fortfarande bara i pausen och i slutet. `reveal.points` (låtens poäng) finns bara för `nearYear`.
- `prefers-reduced-motion` visar tidslinjens slutläge direkt.
- UI-text på svenska. Commits slutar med `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Befintliga quiz med år utanför 1950–2025** (t.ex. en julsång från 1942).
   - Förvalt intervall vidgas så att det täcker rundans låtar. Inget quiz blir ogiltigt utan att användaren själv har satt intervallet.
   - Testas i Task 1: `default slider range widens to cover the round's songs`.
2. **50/50-decenniet utanför sliderns intervall** (t.ex. decenniet 1940 när min är 1945). Slidern låses till snittet av decenniet och intervallet. Testas i Task 3: `rangeFor clamps the fifty decade to the round range`.
3. **Lag som inte svarar.** Laget får ingen prick på TV:n och inget "+N", och TV:n kraschar inte. Testas i Task 2: `points only for teams that answered`.
4. **Joker i `nearYear`.** "+N" på TV:n och `myAward` visar dubblerade poäng, eftersom de kommer från `lastAwards`. Testas i Task 2: `joker doubles near-year points`.
5. **Skala i fel ordning eller med negativa värden från JSON-import.**
   - Skalan sorteras på `within`.
   - Negativa värden, `within` som inte är heltal, tom skala och fler än 5 rader ger fel.
   - Testas i Task 1: `nearScale is validated and sorted`.

---

### Task 1: Typer, validering och standardvärden

**Files:**
- Modify: `shared/src/types.ts` (RoundType, RoundSettings, PublicView)
- Modify: `shared/src/quiz.ts` (ROUND_TYPES, validateRound settings, item-range check)
- Test: `shared/test/quiz.test.ts`

**Interfaces:**
- Produces:
  - `RoundType` innehåller `'nearYear'`.
  - `export interface NearStep { within: number; points: number }`.
  - `RoundSettings.nearScale: NearStep[]`, `RoundSettings.sliderMin: number`, `RoundSettings.sliderMax: number`.
  - `export const DEFAULT_NEAR_SCALE: NearStep[]` från `shared/src/quiz.ts`.
  - `PublicView` får de valfria fälten `yearRange?: { min: number; max: number }` och `nearScale?: NearStep[]`.
  - `reveal.points?: Record<string, number>`.

- [ ] **Step 1: Skriv de fallerande testerna** i `shared/test/quiz.test.ts`. Använd filens befintliga hjälpare för att bygga ett giltigt quiz. Följande ska gälla:
  - `nearYear round validates with default scale and range`:
    - en `nearYear`-runda med låtar från 1984 och 1999 validerar;
    - `settings.nearScale` är `[{within:0,points:5},{within:2,points:3},{within:5,points:1}]`;
    - `sliderMin` är 1950 och `sliderMax` är 2025.
  - `default slider range widens to cover the round's songs`:
    - en `year`-runda med 1942 och 2028 ger `sliderMin` 1940 och `sliderMax` 2030;
    - nedåt avrundas till decennium (floor), uppåt till decennium (ceil), men aldrig utanför 1900–2030.
  - `explicit slider range must cover the songs`: `settings: { sliderMin: 1960 }` med en låt från 1955 kastar ett fel som matchar `/utanför/`.
  - `slider range must be ordered and within 1900–2030`: `{ sliderMin: 2000, sliderMax: 1990 }` kastar, och `{ sliderMin: 1800 }` kastar.
  - `nearScale is validated and sorted`:
    - `[{within:5,points:1},{within:0,points:5}]` sorteras till ordningen 0, 5;
    - `[]`, `[{within:-1,points:2}]`, `[{within:1.5,points:2}]`, `[{within:1,points:-2}]` och sex rader kastar alla.
  - `nearYear cannot be final`: en sista runda med `final: true` och typen `nearYear` kastar ett fel som matchar `/finalen/`.

- [ ] **Step 2: Kör testerna.** Run: `npm test -w shared -- quiz`. Expected: FAIL, bland annat okänd rundtyp "nearYear".

- [ ] **Step 3: Implementera.**
  - Lägg till `'nearYear'` i `RoundType` och i `ROUND_TYPES`. Den hamnar **inte** i `FINAL_TYPES`.
  - Lägg till `validateNearScale(v: unknown, where: string): NearStep[]`.
  - Lägg till `sliderRange(s, items, where): { sliderMin; sliderMax }`. Standard: `min(1950, floor10(minYear))` och `max(2025, ceil10(maxYear))`, klämt till 1900–2030. Ett uttryckligt värde vinner och kontrolleras mot låtarna med felet `${where}: låt "${title}" (${year}) ligger utanför sliderns ${min}–${max}`.
  - Kör intervallkontrollen efter att items har validerats. Den gäller bara `year` och `nearYear`. För andra typer sätts standardvärdena 1950/2025 utan kontroll.
  - `validateSong` används för `nearYear` precis som för `year`.

- [ ] **Step 4: Kör testerna.** Run: `npm test -w shared`. Expected: PASS. Hela shared-sviten ska vara grön.

- [ ] **Step 5: Commit** med `feat: nearYear round type with scale and slider range validation`.

### Task 2: Regler, poäng och vyer

**Files:**
- Create: `shared/src/rounds/nearYear.ts`
- Modify: `shared/src/score.ts`, `shared/src/rounds/index.ts`, `shared/src/rounds/year.ts` (dela submit-hanteringen), `shared/src/views.ts`
- Test: `shared/test/nearYear.test.ts` (ny), `shared/test/score.test.ts`

**Interfaces:**
- Consumes: `NearStep`, `RoundSettings.nearScale/sliderMin/sliderMax` från Task 1.
- Produces:
  - `scoreNearYear(answers: Record<string, number>, correct: number, scale: NearStep[]): Record<string, number>`. Returnerar bara lag med poäng större än 0.
  - `nearYearRules: RoundRules`, registrerad som `RULES.nearYear`.
  - `publicView`:
    - `yearRange` är `{min: sliderMin, max: sliderMax}` för `year` och `nearYear`;
    - `nearScale` finns för `nearYear`;
    - vid facit i `nearYear` är `reveal.points` en kopia av `lastAwards` (med joker) och innehåller bara lag med poäng större än 0.
  - `fiftyHint` ger `{ decade }` för `nearYear`.

- [ ] **Step 1: Skriv de fallerande testerna.**
  - I `score.test.ts`, testet `scoreNearYear uses the first matching step`: med svaren `{a:1990,b:1992,c:1995,d:1996,e:1984}`, rätt år 1990 och standardskalan blir resultatet `{a:5,b:3,c:1}`.
  - I `nearYear.test.ts`, med `gameWith({ type: 'nearYear', items: [item('x', 1990)] })` och flödet play → openAnswers → submitYear → reveal:
    - `points only for teams that answered`: a svarar 1991 och b svarar inte. Då är `publicView(s).reveal!.points` `{a:3}`, `winners` är `['a']` och lag b saknas i `reveal.answers`.
    - `joker doubles near-year points`: a aktiverar jokern före rundan (se `powerups.test.ts` för hur) och svarar 1990. Då är `reveal.points.a` 10 och `teamView(s,'a').myAward` 10.
    - `public view exposes range and scale`: `publicView(s).yearRange` är `{min:1950,max:2025}` och `nearScale` har längd 3. En `year`-runda har `yearRange` men inte `nearScale`. Inga `points` finns i `year`-facit.
    - `fifty gives the decade`: när a har använt 50/50 är `teamView(s,'a').myFifty` `{decade:1990}`.
    - `scores stay hidden before intermission`: efter facit är alla `publicView(s).teams[].score` 0.

- [ ] **Step 2: Kör testerna.** Run: `npm test -w shared -- nearYear score`. Expected: FAIL, eftersom `scoreNearYear` inte finns.

- [ ] **Step 3: Implementera.**
  - Bryt ut `handleSubmitYear(s, a): boolean` i `year.ts` och återanvänd den.
  - I `nearYearRules`:
    - `usesAnswerWindow: true`;
    - `fraction` returnerar 1 om laget får poäng, annars 0;
    - `score` anropar `scoreNearYear` med `currentRound(s)!.settings.nearScale`.
  - Lägg till fälten i `publicView` och utöka `fiftyHint`.

- [ ] **Step 4: Kör testerna.** Run: `npm test -w shared && npm test -w server`. Expected: PASS i båda.

- [ ] **Step 5: Commit** med `feat: near-year scoring, rules and view fields`.

### Task 3: Sliderlogik och mobilens slider

**Files:**
- Create: `client/src/yearSlider.ts`, `client/src/components/YearSlider.tsx`
- Delete: `client/src/components/YearKeypad.tsx` (och dess CSS-regler i `theme.css`)
- Modify: `client/src/rounds/TeamRound.tsx`, `client/src/pages/Join.tsx`, `client/src/theme.css`
- Test: `client/test/yearSlider.test.ts`

**Interfaces:**
- Consumes: `view.yearRange`, `view.nearScale`, `view.myFifty?.decade` och `view.myAnswer` från Task 2.
- Produces från `client/src/yearSlider.ts`:
  - `rangeFor(range: {min:number;max:number} | undefined, decade?: number): {min:number;max:number}`. Om `range` saknas blir det 1950–2025. Med `decade` blir det snittet av `[decade, decade+9]` och intervallet. Om snittet är tomt blir det hela intervallet.
  - `startYear(r: {min;max}, previous?: number): number`. Returnerar ett tidigare svar inom intervallet, annars `Math.round((min+max)/2)`.
  - `clampYear(y: number, r: {min;max}): number`.
  - `crossedDecade(prev: number, next: number): boolean`, som är true när `Math.floor(prev/10) !== Math.floor(next/10)`.
  - `scaleText(scale: NearStep[]): string`. Den första raden med `within` 0 skrivs "Exakt N p", övriga "±W år N p", och raderna fogas ihop med `' · '`.

- [ ] **Step 1: Skriv de fallerande testerna** i `client/test/yearSlider.test.ts`:
  - `rangeFor defaults to 1950–2025`.
  - `rangeFor locks to the fifty decade`: `rangeFor({min:1950,max:2025}, 1980)` ger `{min:1980,max:1989}`.
  - `rangeFor clamps the fifty decade to the round range`:
    - `rangeFor({min:1945,max:2025}, 1940)` ger `{min:1945,max:1949}`;
    - `rangeFor({min:1950,max:2025}, 1930)` ger `{min:1950,max:2025}`.
  - `startYear uses the middle or the earlier answer`:
    - `startYear({min:1950,max:2025})` ger 1988;
    - med tidigare svaret 1999 blir det 1999;
    - med tidigare svaret 1900 blir det 1988.
  - `clampYear and crossedDecade`:
    - `clampYear(2030,{min:1950,max:2025})` ger 2025;
    - `crossedDecade(1989,1990)` är true och `crossedDecade(1990,1999)` är false.
  - `scaleText formats the default scale`: ger `'Exakt 5 p · ±2 år 3 p · ±5 år 1 p'`.

- [ ] **Step 2: Kör testerna.** Run: `npm test -w client -- yearSlider`. Expected: FAIL, eftersom modulen saknas.

- [ ] **Step 3: Implementera `yearSlider.ts`**, och sedan `YearSlider({ range, initial, disabled, onSubmit }: { range:{min;max}; initial?: number; disabled?: boolean; onSubmit: (year:number)=>Promise<void> })`.
  - Komponentens delar:
    - ett stort årtal med `aria-live="polite"`;
    - `<input type="range" step=1>` med `aria-label="Årtal"`;
    - knapparna −1 och +1 med `aria-label` "Ett år tidigare" och "Ett år senare";
    - knappen "Lås svaret";
    - ett felmeddelande med `role="alert"`.
  - Mobilen vibrerar med `navigator.vibrate?.(10)` när ett decennium passeras.
  - Piltangenter fungerar via range-inputen.
  - Tummen på slidern är minst 44 px.
  - I `TeamRound` ersätter slidern `YearKeypad` för `year` och `nearYear`, med `range={rangeFor(view.yearRange, view.myFifty?.decade)}`. Rubriken är "Vilket år?" för `year` och "Gissa året" för `nearYear`.
  - Kvittotexten blir "Låst: {år}. Ni kan ändra tills tiden är ute."
  - I `RULE_TEXT` får `nearYear` texten "Gissa året – ju närmare, desto fler poäng."
  - `ruleText` lägger till `scaleText(view.nearScale)` på en egen rad för `nearYear`. Det finns ett `<br/>` eller en sammanfogning: välj det som passar Wait/screen-sub.
  - `TeamReveal` för `nearYear` skriver "Ni gissade {år}." eller "Ni hann inte svara.", plus den befintliga `myAward`-visningen.
  - I `Join.tsx` läggs `nearYear` till i vänta-listan.

- [ ] **Step 4: Kör tester och typkontroll.** Run: `npm test -w client && npm run build -w client`. Expected: PASS och en build utan TS-fel.

- [ ] **Step 5: Commit** med `feat: year slider on phones replaces keypad`.

### Task 4: TV-tidslinjen vid facit

**Files:**
- Create: `client/src/components/YearLine.tsx`
- Modify: `client/src/yearSlider.ts` (lägg till `linePos`), `client/src/pages/Screen.tsx`, `client/src/theme.css`
- Test: `client/test/yearSlider.test.ts`

**Interfaces:**
- Consumes: `view.reveal.answers`, `view.reveal.points`, `view.reveal.year`, `view.yearRange` och `view.teams`.
- Produces: `linePos(year: number, r: {min;max}): number`. Ger procent 0–100, klämt.

- [ ] **Step 1: Skriv det fallerande testet** `linePos maps and clamps`:
  - `linePos(1950,{min:1950,max:2025})` ger 0;
  - `linePos(2025, …)` ger 100;
  - `linePos(1900, …)` ger 0;
  - `linePos(1987.5, …)` ger 50.

- [ ] **Step 2: Kör testet.** Run: `npm test -w client -- yearSlider`. Expected: FAIL.

- [ ] **Step 3: Implementera `linePos` och `YearLine({ view }: { view: PublicView })`.**
  - En horisontell linje med decennieetiketter.
  - En prick per lag med svar, i lagets färg, placerad med `left: linePos%`. Lagnamnet står ovanför eller under och växlar för att undvika krockar.
  - Det rätta året faller ner med en markör och en `year-flip`-siffra efter ca 600 ms, och därefter visas markeringen.
  - Prickar med `points[team] > 0` får klassen `yl-hit` och en etikett "+N".
  - Under linjen står "Artist – Titel".
  - Under `prefers-reduced-motion` gäller ingen fördröjning eller animation.
  - I `Screen.tsx`: när `view.roundType === 'nearYear' && view.phase === 'revealed' && view.reveal` visas `<YearLine view={view} />` i stället för den generiska facit-listan. Spelande och svar använder den generiska vyen, precis som `year`.

- [ ] **Step 4: Kör tester och build.** Run: `npm test -w client && npm run build -w client`. Expected: PASS.

- [ ] **Step 5: Commit** med `feat: near-year reveal timeline on tv`.

### Task 5: Editor och quizmaster

**Files:**
- Modify: `client/src/editor/RoundForm.tsx`, `client/src/editor/RoundList.tsx`, `client/src/editor/quizDraft.ts` (typen för `settings`), `client/src/rounds/HostRound.tsx`
- Modify: `docs/` quiz-schemadokumentationen, där `year`-inställningarna beskrivs (hitta den med `grep -rl closestPoints docs README*`)
- Test: `client/test/quizDraft.test.ts`

**Interfaces:**
- Consumes: `NearStep` och `DEFAULT_NEAR_SCALE` från `@julquiz/shared`.
- Produces: `DraftRound.settings?: Record<string, number | NearStep[]>`.

- [ ] **Step 1: Skriv det fallerande testet** `nearYear draft round validates`: en draft-runda av typen `nearYear` med en importerad låt och `settings: { nearScale: [{within:0,points:4}], sliderMin: 1960 }` ger inga problem genom samma validering som editorn använder (se befintliga test i filen för vilken funktion det är).

- [ ] **Step 2: Kör testet.** Run: `npm test -w client -- quizDraft`. Expected: FAIL, ett TS- eller typfel för `nearScale` i settings, eller ett valideringsfel.

- [ ] **Step 3: Implementera.**
  - `TYPE_NAMES.nearYear = 'Närmast året'`.
  - I `SETTINGS`:
    - `nearYear` får fälten `answerSeconds` (förval 30), `sliderMin` ("Slidern från år", tomt betyder automatiskt) och `sliderMax` ("Slidern till år");
    - `year` får samma två sliderfält.
  - Komponenten `ScaleFields` visas bara för `nearYear`:
    - tre rader med "Inom [N] år ger [P] poäng" och förvalen från `DEFAULT_NEAR_SCALE`;
    - om en rad töms tas den bort ur skalan;
    - knappen "Återställ" tar bort `nearScale`, så att förvalet gäller.
  - `FINAL_TYPES` i `RoundForm` ändras inte.
  - I `HostRound` visas svaren för `nearYear` som för `year`, plus poängen från `view.awards` när de finns.
  - Lägg till `nearYear` och fälten i schemadokumentationen.

- [ ] **Step 4: Kör hela sviten och build.** Run: `npm test && npm run build -w client`. Expected: PASS i alla tre workspaces.

- [ ] **Step 5: Verifiera i webbläsaren.**
  - Starta ett rum med ett JSON-quiz som har en `nearYear`-runda (startsidan, utan bilder).
  - Två lagflikar svarar med slidern, och 50/50 låser slidern till decenniet.
  - Facit på TV:n visar prickarna, det rätta året och "+N".
  - Kontrollera också att "Vilket år?" fungerar med slidern.

- [ ] **Step 6: Commit** med `feat: närmast året in editor and host view`.
