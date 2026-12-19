# Lagpresentationen som gala: byggplan

**Mål:** en show på TV:n där varje lag smäller in med en tecknad maskot.
**Spec:** `docs/superpowers/specs/2026-12-19-lagpresentationen-gala-design.md`
**Utförs:** i samma session, uppgift för uppgift. Inget committas utan Johans ord.

## Gäller överallt

- Keyframes ändrar bara `transform` och `opacity`, inga filter (`client/test/tvCss.test.ts`).
- Texter och kommentarer på svenska. TV:n har en gammal webbläsare (chrome80).
- Galan ritas utanför `Stage`: en figur utanför bild får inte krympa scenen.

## Att vakta

1. TV:n laddas om mitt i ett lag: rätt steg, inget gammalt ljud.
2. Showen hoppas över under trumvirveln: virveln tystnar.
3. "Visa presentationen igen" mitt i: börjar om från introt.
4. Långt lagnamn och 60 tecken stridsrop: ryms i 1920×1080 och 1280×600.
5. Lag utan maskot eller stridsrop: inga tomma hål.

## Uppgifter

- [x] **1. Tidsräkningen.** `shared/src/mascots.ts`: `PRESENT_INTRO_MS = 3000`, `PRESENT_TEAM_MS = 8000`,
  `PRESENT_HIT_MS = 2000`, `PRESENT_MOTTO_MS = 3400`,
  `presentationStep(elapsed, teams): { stage: 'intro' | 'dark' | 'hit' | 'motto' | 'lineup'; team: number }`.
  Test i `shared/test/teams.test.ts`.
- [x] **2. Galan.** `client/src/gala.ts`: `usePresentationStep(presentAt, teams, lagMs?)` och `galaSounds(prev, next, late)`.
  `client/src/components/TeamPresentation.tsx` ritar showen, `Screen.tsx` visar den utanför `Stage`.
  Test i `client/test/gala.test.ts`.
- [x] **3. Tre figurer.** `client/src/mascots/{Penguin,Reindeer,Bell}.tsx` bakom `MascotFigure({ id })`, viewBox `0 0 400 400`,
  mark vid y = 380, halsduk eller rosett i lagfärgen. Okänd maskot ger emojin. `tvCss.test.ts` vaktar `mf-` och `gala-`.
- [x] **4. Mobilen.** `Lobby` i `Join.tsx`: "Nu är det er tur – ropa!" från smällen tills nästa lag, strax efter TV:n.
- [x] **5. Kontroll** med egen server och egen `DATA_DIR`. **Johan ser stilen.**
- [x] **6. De nio andra figurerna**, och ett test att alla i `MASCOTS` har en figur.
