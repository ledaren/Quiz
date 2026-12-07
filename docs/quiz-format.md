# Quizformat (JSON)

Ett quiz är en JSON-fil som laddas in på startsidan. Exempel med en runda av varje typ: [`quizzes/exempel.json`](../quizzes/exempel.json). Låtadresserna och frågorna i exemplet är platshållare: byt dem mot låtar från din egen spellista och kontrollera fakta.

```json
{
  "id": "julquiz-2026",
  "title": "Julquiz 2026",
  "powerups": { "joker": 1, "blocker": 1, "fifty": 1 },
  "rounds": [ { "id": "r1", "type": "nearYear", "title": "Närmast året", "items": [ … ] } ]
}
```

## Gemensamt för alla låtar (`items[]`)

| Fält | Krävs | Betydelse |
|------|-------|-----------|
| `id` | ja | Unikt inom rundan. |
| `spotifyUri` | ja (frivillig i finalen; i Vart är vi på väg ligger den per steg) | `spotify:track:…`. Från länken `https://open.spotify.com/track/ABC?si=…` blir det `spotify:track:ABC`. |
| `title`, `artist` | ja | Visas som facit. Vart är vi på väg behöver bara `title`; i finalen är båda frivilliga. |
| `year` | ja (inte i Vart är vi på väg och finalen) | Originalåret (Spotify visar ofta samlingsskivans år). |
| `startMs` | nej | Var låten börjar spela, i millisekunder (standard 0). |
| `clipMs` | nej | Pausa automatiskt efter så många millisekunder. |

## Rundtyper

### `nearYear` – Närmast året
Alla lag gissar årtal med en slider och får poäng efter hur nära de själva kommer, enligt `nearScale`. Förval: exakt 5 p, inom 2 år 3 p, inom 5 år 1 p. 50/50 låser slidern till rätt decennium. TV:n visar lagens gissningar på en tidslinje vid facit.

### `intro` – Introtävling
Lagen buzzar. Första buzz pausar musiken. Du dömer det muntliga svaret: **Rätt** ger `correctPoints` (2), **Fel** låser ute laget för låten och musiken fortsätter.

### `questions` – Låt + följdfrågor (flerval)
Varje låt har `questions` med rätt svar och exakt tre felaktiga alternativ:

```json
"questions": [{ "id": "film", "text": "Vilken film?", "answer": "Love Actually", "wrongs": ["Titanic", "Grease", "Notting Hill"], "points": 1 }]
```

`id` och `points` är frivilliga. De fyra alternativen måste vara olika. De blandas i en fast ordning (samma i mobilen, på TV:n och hos dig, även efter omladdning) och visas som fyra färgknappar med ▲ ◆ ● ■. Svaren rättas automatiskt: rätt alternativ ger frågans poäng, inget dömande behövs.

Frågorna visas en i taget medan låten spelar vidare:
1. **Öppna fråga 1.** Frågan visas på TV:n och i mobilerna. Svarstid 30 s.
2. Lagets svar låses vid första trycket. När alla anslutna lag som inte är blockerade har svarat stängs frågan direkt.
3. **Visa svar.** TV:n visar rätt alternativ och vilka lag som valde vad. Mobilen visar Rätt eller Fel.
4. **Nästa fråga** öppnar nästa fråga direkt. Efter sista frågan visar **Visa facit** låtens titel, en sammanfattning av frågorna och poängen.

Poängen räknas vid låtens facit.

### `lyrics` – Fortsätt texten
En fråga med fritt svar: `"questions": [{ "answer": "på jordens mörka rund", "wrong": "i stugan varm och god" }]` (frågetexten blir "Hur fortsätter texten?" om du inte anger `text`; `wrong` är alternativet som visas vid 50/50). `pauseMs` krävs: positionen i låten där musiken stannar, efter `startMs`. Lagen skriver svar, du dömer Rätt / Halv / Fel. Efter facit spelar "Spela igen" låten vidare utan paus, så alla hör fortsättningen. Svarstid 60 s.

### `film` – Gissa julfilmen
Varje film har en bild (`image`, uppladdad i editorn) och en fråga med fritt svar och valfritt `wrong` för 50/50. Du dömer Rätt / Halv / Fel. Svarstid 30 s.

### `timeline` – Tidslinje
Minst 2 låtar. Den första är startkortet och dess år visas för alla. Varje följande låt placerar alla lag samtidigt på sin tidslinje. Rätt placering ger kortet och `cardPoints` (1).

### `journey` – Vart är vi på väg?
1–8 resmål. Varje resmål har `title` (svaret) och `steps`: 2–5 steg, det svåraste först. Varje steg har en ledtråd `clue` (högst 160 tecken) och kan ha en egen låt (`spotifyUri`, `startMs`) som spelas när steget visas. `song` är låtens namn och visas först vid facit, eftersom låtarna själva är ledtrådar.

```json
{ "id": "new-york", "title": "New York", "steps": [
  { "clue": "En kopparkvinna med fackla hälsar alla båtar välkomna.", "spotifyUri": "spotify:track:…", "startMs": 30000, "song": "Eartha Kitt – Santa Baby" },
  { "clue": "Gula taxibilar och Times Square.", "spotifyUri": "spotify:track:…", "startMs": 30000, "song": "The Pogues – Fairytale of New York" }
] }
```

Stegen kommer ett i taget när du trycker Nästa ledtråd. Varje lag har **en** gissning per resmål, och den låses vid stegets poäng: `cluePoints` (standard `[10, 8, 6, 4, 2]`), där steg bortom listan får det sista värdet. Du dömer Rätt eller Fel, före eller efter facit. TV:n visar vilka lag som gissat men inte vad, förrän vid facit. En video kan bara visas efter facit. 50/50 går inte att använda.

### `final` – Finalen
Sista rundan, och högst en. Den har `category` (krävs, högst 80 tecken) och exakt ett item med en fråga. Låten är valfri:

```json
{ "id": "final", "type": "final", "title": "Finalen", "category": "Julfilmer",
  "items": [{ "id": "f1", "questions": [{ "text": "Vilken film …?", "answer": "Ensam hemma" }] }] }
```

Som finalfrågan i Jeopardy:
1. Rundintrot visar kategorin och ställningen. Varje lag satsar 0 till sin poäng. Insatsen kan ändras tills du visar frågan.
2. Frågan visas och lagen skriver ett svar (svarstid 45 s).
3. Du dömer varje svar Rätt eller Fel. Avslöjandet går inte att starta förrän allt är dömt.
4. Lagen avslöjas ett i taget, från lägst poäng (vid lika poäng i bokstavsordning). TV:n visar lagets svar, Rätt eller Fel, insatsen och den nya poängen. Rätt ger insatsen, fel eller inget svar tar den.
5. När alla lag är avslöjade visas rätt svar och sedan slutställningen.

Inga power-ups i finalen.

## Borttagna rundtyper
`year` (Vilket år), `thread` (Röda tråden), `clues` (Ledtrådar) och flaggan `"final": true` finns inte längre. Ett quiz som använder dem laddas inte; felet säger vad du ska använda i stället: Närmast året eller Tidslinjen för `year`, Vart är vi på väg för `thread` och `clues`, och en runda av typen `final` sist i stället för flaggan.

Tips: flaggemoji (🇸🇪) visas som bokstäver i Windows, så undvik dem om TV-vyn körs på en Windows-dator.

## Power-ups (`powerups`, frivilligt)
Antal av varje per lag, standard 1: `"powerups": { "joker": 1, "blocker": 1, "fifty": 1 }`. Sätt 0 för att stänga av en.

- **Joker** – används när rundans intro visas, före första låten. Dubbla poäng för laget hela rundan, även poäng du delar ut direkt och dömning efter facit. Inte i finalen.
- **Blockera** – används medan låten spelas eller svaren är öppna, men inte när någon har buzzat. Laget väljer ett annat lag: det lagets svar på låten tas bort, och laget kan inte svara, buzza eller gissa förrän nästa låt. I Vart är vi på väg gäller spärren bara den aktuella ledtråden: blockeraren går inte att använda på sista ledtråden eller mot ett lag som redan gissat, och en lämnad gissning påverkas aldrig.
- **50/50** – används medan låten spelas eller svaren är öppna. Bara laget självt ser ledtråden: flerval döljer två av de felaktiga alternativen på frågan som visas (50/50 kan tas igen på nästa fråga); fortsätt texten och Gissa julfilmen visar rätt svar och `wrong` (utan `wrong` går 50/50 inte att använda); årtal och tidslinje visar rätt decennium; intro visar första bokstaven i artist och titel. Går inte i Vart är vi på väg.

## Inställningar (`settings`, alla frivilliga)

| Fält | Standard | Gäller |
|------|----------|--------|
| `answerSeconds` | 30 (60 för lyrics, 45 för final) | nearYear, questions, lyrics, film, timeline, final |
| `correctPoints` | 2 | intro |
| `cardPoints` | 1 | timeline |
| `cluePoints` | `[10, 8, 6, 4, 2]` | journey: 1–6 positiva heltal, poäng per ledtrådssteg |
| `nearScale` | `[{"within":0,"points":5},{"within":2,"points":3},{"within":5,"points":1}]` | nearYear: 1–5 rader, första raden vars `within` ≥ avståndet ger `points` |
| `sliderMin`, `sliderMax` | 1950, 2025 (vidgas automatiskt så att rundans låtar ryms) | nearYear: sliderns intervall, inom 1900–2030; anger du egna måste låtarnas år rymmas |

Du kan alltid justera poäng med + och − i quizmastervyn.
