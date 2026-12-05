# Quizformat (JSON)

Ett quiz är en JSON-fil som laddas in på startsidan. Exempel med en runda av varje typ: [`quizzes/exempel.json`](../quizzes/exempel.json). Låtadresserna och frågorna i exemplet är platshållare: byt dem mot låtar från din egen spellista och kontrollera fakta.

```json
{
  "id": "julquiz-2026",
  "title": "Julquiz 2026",
  "powerups": { "joker": 1, "blocker": 1, "fifty": 1 },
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
Varje låt har `questions`: `[{ "id": "film", "text": "Vilken film?", "answer": "Love Actually", "wrong": "Titanic", "points": 1 }]` (`id`, `wrong` och `points` är frivilliga; `wrong` är det felaktiga alternativet som visas vid 50/50). Lagen skriver svar, du dömer Rätt / Halv / Fel. Svarstid 60 s.

### `lyrics` – Fortsätt texten
Som `questions` med exakt en fråga: `"questions": [{ "answer": "på jordens mörka rund" }]` (frågetexten blir "Hur fortsätter texten?" om du inte anger `text`). `pauseMs` krävs: positionen i låten där musiken stannar, efter `startMs`. Efter facit spelar "Spela igen" låten vidare utan paus, så alla hör fortsättningen.

### `thread` – Röda tråden
`"thread": "Snö"` är svaret, och rundan har 2–8 låtar. Varje lag gissar en gång per låt. Rätt under låt 1 ger `maxPoints` (standard = antal låtar), sedan en poäng mindre per låt, minst 1. Tråden visas vid sista låtens facit.

### `timeline` – Tidslinje
Minst 2 låtar. Den första är startkortet och dess år visas för alla. Varje följande låt placerar alla lag samtidigt på sin tidslinje. Rätt placering ger kortet och `cardPoints` (1).

## Power-ups (`powerups`, frivilligt)
Antal av varje per lag, standard 1: `"powerups": { "joker": 1, "blocker": 1, "fifty": 1 }`. Sätt 0 för att stänga av en.

- **Joker** – används när rundans intro visas, före första låten. Dubbla poäng för laget hela rundan, även poäng du delar ut direkt och dömning efter facit. Inte i finalen.
- **Blockera** – används medan låten spelas eller svaren är öppna, men inte när någon har buzzat. Laget väljer ett annat lag: det lagets svar på låten tas bort (en redan dömd trådgissning blir Fel och poängen dras av), och laget kan inte svara, buzza eller gissa förrän nästa låt.
- **50/50** – används medan låten spelas eller svaren är öppna. Bara laget självt ser ledtråden: följdfrågor och fortsätt texten visar rätt svar och `wrong` (frågor utan `wrong` får ingen ledtråd, och utan någon `wrong` på låten går 50/50 inte att använda); årtal och tidslinje visar rätt decennium; intro visar första bokstaven i artist och titel. Går inte i röda tråden.

## Final (`"final": true`)
Sista rundan kan vara en final av typen `year`, `questions`, `lyrics` eller `timeline`. Före varje låt satsar lagen 0 till sin poäng (insatsen kan ändras tills du öppnar svaren). Insatsen ersätter rundans vanliga poäng: rätt ger insatsen, fel eller inget svar tar den. Följdfrågor ger en andel av insatsen efter hur många frågepoäng som dömts rätt (halv dom ger halva). För `year` räknas svar inom `yearTolerance` år som rätt. Insatserna visas på TV:n vid facit.

## Inställningar (`settings`, alla frivilliga)

| Fält | Standard | Gäller |
|------|----------|--------|
| `answerSeconds` | 30 (60 för questions/lyrics) | year, questions, lyrics, timeline |
| `closestPoints`, `exactBonus` | 1, 2 | year |
| `correctPoints` | 2 | intro |
| `maxPoints` | antal låtar | thread |
| `cardPoints` | 1 | timeline |
| `yearTolerance` | 0 | final av typen year |

Du kan alltid justera poäng med + och − i quizmastervyn.
