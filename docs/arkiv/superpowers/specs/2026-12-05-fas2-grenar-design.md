# Julquiz fas 2 – övriga grenar (design)

Bygger på fas 1 (`2026-12-05-julquiz-design.md`, kärnan på `main`). Fas 2 lägger till de fem grenar som återstår, så att ett helt julafton-quiz kan köras. Power-ups/final (fas 3), editor (fas 4) och driftsättning (fas 5) ingår inte.

## Varför
Fas 1 har bara årtalsgissning. Familjens tradition bygger på introtävling, röda tråden och låtar med följdfrågor. Utan dem ersätter appen inte pappret.

## Regler (godkända av användaren)
Poängen nedan är standardvärden och kan ändras per runda i quizfilen (`settings`).

1. **Intro (`intro`)**: låten spelas från `startMs`. Lagen har en stor BUZZ-knapp. Första buzz pausar Spotify, låser de andra lagens buzz och visar laget på TV:n. Quizmastern dömer muntligt svar: **Rätt** ger `correctPoints` (2) och visar facit. **Fel** låser ute laget för låten, återupptar musiken och öppnar buzzern för övriga. Ingen rätt: quizmastern visar facit.
2. **Låt + följdfrågor (`questions`)**: varje låt har `questions[]` (`text`, `answer`, `points` standard 1). Quizmastern öppnar för svar och lagen skriver svar per fråga. Quizmastern sätter Rätt / Halvrätt / Fel per lag och fråga, vilket ger full, halv (avrundat nedåt till 0,5) eller ingen poäng. Facit visar rätt svar och lagens svar.
3. **Fortsätt texten (`lyrics`)**: som `questions` med exakt en fråga ("Hur fortsätter texten?"). Låten pausas automatiskt vid `pauseMs` (absolut position i låten).
4. **Röda tråden (`thread`)**: rundan har `thread` (svaret) och 4–6 låtar. Varje lag får gissa en gång per låt medan rundan pågår. Quizmastern dömer gissningar när de kommer in. Rätt under låt *n* (1-baserat) ger `max(maxPoints − (n−1), 1)` poäng, där `maxPoints` som standard är antalet låtar. Ett lag som gissat rätt kan inte gissa mer. Tråden visas på TV:n vid facit för sista låten.
5. **Tidslinje (`timeline`)**: rundans första låt är startkort med årtalet synligt för alla. För varje följande låt placerar alla lag samtidigt låten på sin tidslinje (välj lucka) i mobilen. Vid facit får lag med rätt placering kortet och `cardPoints` (1) poäng. Placering räknas rätt om årtalet ryms i luckan; lika år räknas som rätt på båda sidor.

## Mål
- Alla sex grentyper går att blanda i ett quiz.
- Facit, andra lags textsvar och röda tråd-gissningar syns aldrig för lag eller TV före facit.
- Samma tålighet som fas 1: återanslutning och serveromstart under alla grenar.

## Icke-mål
Power-ups, final, editor, spellisteimport, att ta bort lag, ångra. Inga turordningar.

## Arkitektur
- Spellogiken delas per grentyp i `shared/src/rounds/<typ>.ts`. Varje modul hanterar sina actions, sin poängsättning vid `reveal` och sina vy-fält. `game.ts` behåller fasflödet och delegerar.
- `GameState` får ett fält per mekanik: `yearAnswers`, `texts`/`judgments`, `buzz`, `threadGuesses`, `timelines`, `placements`. Allt nollställs per låt utom `timelines` och `threadGuesses`, som lever genom rundan.
- Socket: lag-actions går via **ett** event `team:action {code, token, action}`. Servern lägger till `teamId`/`now` och tillåter bara lag-actions. `team:answer` ersätts av det.
- Spotify-effekter i servern: buzz pausar; fel-dom återupptar (`PUT /me/player/play` utan body); `lyrics` pausar efter `pauseMs − startMs`.

## Kvar åt byggaren
UI-detaljer per gren, inom fas 1:s visuella system (granskog, lingon, saffran, Rammetto One + Figtree).
