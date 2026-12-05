# Quizformat (JSON)

Ett quiz är en JSON-fil som laddas in på startsidan. Exempel med en runda av varje typ: [`quizzes/exempel.json`](../quizzes/exempel.json). Låtadresserna och frågorna i exemplet är platshållare: byt dem mot låtar från din egen spellista och kontrollera fakta.

```json
{
  "id": "julquiz-2026",
  "title": "Julquiz 2026",
  "rounds": [ { "id": "r1", "type": "year", "title": "Vilket år?", "items": [ … ] } ]
}
```

## Gemensamt för alla låtar (`items[]`)

| Fält | Krävs | Betydelse |
|------|-------|-----------|
| `id` | ja | Unikt inom rundan. |
| `spotifyUri` | ja | `spotify:track:…`. Från länken `https://open.spotify.com/track/ABC?si=…` blir det `spotify:track:ABC`. |
| `title`, `artist` | ja | Visas som facit. |
| `year` | ja | Originalåret (Spotify visar ofta samlingsskivans år). |
| `startMs` | nej | Var låten börjar spela, i millisekunder (standard 0). |
| `clipMs` | nej | Pausa automatiskt efter så många millisekunder. |

## Rundtyper

### `year` – Vilket år?
Alla lag gissar årtal. Närmast får `closestPoints` (1), exakt rätt ger dessutom `exactBonus` (2). Svarstid `answerSeconds` (30).

### `intro` – Introtävling
Lagen buzzar. Första buzz pausar musiken. Du dömer det muntliga svaret: **Rätt** ger `correctPoints` (2), **Fel** låser ute laget för låten och musiken fortsätter.

### `questions` – Låt + följdfrågor
Varje låt har `questions`: `[{ "id": "film", "text": "Vilken film?", "answer": "Love Actually", "points": 1 }]` (`id` och `points` är frivilliga). Lagen skriver svar, du dömer Rätt / Halv / Fel. Svarstid 60 s.

### `lyrics` – Fortsätt texten
Som `questions` med exakt en fråga: `"questions": [{ "answer": "på jordens mörka rund" }]` (frågetexten blir "Hur fortsätter texten?" om du inte anger `text`). `pauseMs` krävs: positionen i låten där musiken stannar, efter `startMs`. Efter facit spelar "Spela igen" låten vidare utan paus, så alla hör fortsättningen.

### `thread` – Röda tråden
`"thread": "Snö"` är svaret, och rundan har 2–8 låtar. Varje lag gissar en gång per låt. Rätt under låt 1 ger `maxPoints` (standard = antal låtar), sedan en poäng mindre per låt, minst 1. Tråden visas vid sista låtens facit.

### `timeline` – Tidslinje
Minst 2 låtar. Den första är startkortet och dess år visas för alla. Varje följande låt placerar alla lag samtidigt på sin tidslinje. Rätt placering ger kortet och `cardPoints` (1).

## Inställningar (`settings`, alla frivilliga)

| Fält | Standard | Gäller |
|------|----------|--------|
| `answerSeconds` | 30 (60 för questions/lyrics) | year, questions, lyrics, timeline |
| `closestPoints`, `exactBonus` | 1, 2 | year |
| `correctPoints` | 2 | intro |
| `maxPoints` | antal låtar | thread |
| `cardPoints` | 1 | timeline |

Du kan alltid justera poäng med + och − i quizmastervyn.
