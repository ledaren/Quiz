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
| `spotifyUri` | ja | `spotify:track:…`. Från länken `https://open.spotify.com/track/ABC?si=…` blir det `spotify:track:ABC`. |
| `title`, `artist` | ja | Visas som facit. |
| `year` | ja | Originalåret (Spotify visar ofta samlingsskivans år). |
| `startMs` | nej | Var låten börjar spela, i millisekunder (standard 0). |
| `clipMs` | nej | Pausa automatiskt efter så många millisekunder. |

## Rundtyper

### `year` – Gissa året (final)
Används som final: lagen gissar årtalet med slidern, och svar inom `yearTolerance` år räknas som rätt (se Final). Som vanlig runda är den ersatt av `nearYear`: editorn erbjuder den bara för sista rundan. Äldre quiz med en vanlig `year`-runda går fortfarande att spela; där får närmast `closestPoints` (1) och exakt rätt dessutom `exactBonus` (2).

### `nearYear` – Närmast året
Alla lag gissar årtal med en slider och får poäng efter hur nära de själva kommer, enligt `nearScale`. Förval: exakt 5 p, inom 2 år 3 p, inom 5 år 1 p. Kan inte vara final. 50/50 låser slidern till rätt decennium. TV:n visar lagens gissningar på en tidslinje vid facit.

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

### `clues` – Ledtrådar (rebus)
1–8 rebusar. Varje rebus har `title` (svaret) och `clues`: 2–6 rader text eller emoji, högst 120 tecken var, den lättaste sist. `spotifyUri` är valfri: finns den spelas låten från `startMs` när du visar facit (inget klipp). `artist` och `year` är valfria och visas bara vid facit. Ingen musik spelas medan ledtrådarna visas.

```json
{ "id": "tomten", "title": "Tomten är far till alla barnen", "clues": ["🎅 ❤️ 👨‍👧‍👦", "🎬 1999", "Tomten är …"] }
```

Ledtrådarna kommer en i taget när du trycker Nästa ledtråd. Varje lag har **en** gissning per rebus, och den låses vid stegets poäng: `cluePoints` (standard `[10, 8, 6, 4, 2]`), där steg bortom listan får det sista värdet. Du dömer Rätt eller Fel, före eller efter facit. TV:n visar vilka lag som gissat men inte vad, förrän vid facit. En video kan bara visas efter facit. Kan inte vara final.

Tips: flaggemoji (🇸🇪) visas som bokstäver i Windows, så undvik dem om TV-vyn körs på en Windows-dator.

## Power-ups (`powerups`, frivilligt)
Antal av varje per lag, standard 1: `"powerups": { "joker": 1, "blocker": 1, "fifty": 1 }`. Sätt 0 för att stänga av en.

- **Joker** – används när rundans intro visas, före första låten. Dubbla poäng för laget hela rundan, även poäng du delar ut direkt och dömning efter facit. Inte i finalen.
- **Blockera** – används medan låten spelas eller svaren är öppna, men inte när någon har buzzat. Laget väljer ett annat lag: det lagets svar på låten tas bort (en redan dömd trådgissning blir Fel och poängen dras av), och laget kan inte svara, buzza eller gissa förrän nästa låt. I Ledtrådar gäller spärren bara den aktuella ledtråden: blockeraren går inte att använda på sista ledtråden eller mot ett lag som redan gissat, och en lämnad gissning påverkas aldrig.
- **50/50** – används medan låten spelas eller svaren är öppna. Bara laget självt ser ledtråden: följdfrågor och fortsätt texten visar rätt svar och `wrong` (frågor utan `wrong` får ingen ledtråd, och utan någon `wrong` på låten går 50/50 inte att använda); årtal och tidslinje visar rätt decennium; intro visar första bokstaven i artist och titel. Går inte i röda tråden eller Ledtrådar.

## Final (`"final": true`)
Sista rundan kan vara en final av typen `year`, `questions`, `lyrics` eller `timeline`. Före varje låt satsar lagen 0 till sin poäng (insatsen kan ändras tills du öppnar svaren). Insatsen ersätter rundans vanliga poäng: rätt ger insatsen, fel eller inget svar tar den. Följdfrågor ger en andel av insatsen efter hur många frågepoäng som dömts rätt (halv dom ger halva). För `year` räknas svar inom `yearTolerance` år som rätt. TV:n visar vilka lag som har satsat men inte hur mycket (beloppen skulle avslöja poängen); insatserna visas i slutställningen.

## Inställningar (`settings`, alla frivilliga)

| Fält | Standard | Gäller |
|------|----------|--------|
| `answerSeconds` | 30 (60 för questions/lyrics) | year, questions, lyrics, timeline |
| `closestPoints`, `exactBonus` | 1, 2 | year |
| `correctPoints` | 2 | intro |
| `maxPoints` | antal låtar | thread |
| `cardPoints` | 1 | timeline |
| `cluePoints` | `[10, 8, 6, 4, 2]` | clues: 1–6 positiva heltal, poäng per ledtrådssteg |
| `yearTolerance` | 0 | final av typen year |
| `nearScale` | `[{"within":0,"points":5},{"within":2,"points":3},{"within":5,"points":1}]` | nearYear: 1–5 rader, första raden vars `within` ≥ avståndet ger `points` |
| `sliderMin`, `sliderMax` | 1950, 2025 (vidgas automatiskt så att rundans låtar ryms) | year, nearYear: sliderns intervall, inom 1900–2030; anger du egna måste låtarnas år rymmas |

Du kan alltid justera poäng med + och − i quizmastervyn.
