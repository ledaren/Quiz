# Quizformat (JSON)

Ett quiz är en JSON-fil som laddas in på startsidan. Exempel: [`quizzes/exempel.json`](../quizzes/exempel.json).

```json
{
  "id": "julquiz-2026",
  "title": "Julquiz 2026",
  "rounds": [
    {
      "id": "artal-1",
      "type": "year",
      "title": "Vilket år?",
      "settings": { "closestPoints": 1, "exactBonus": 2, "answerSeconds": 30 },
      "items": [
        {
          "id": "last-christmas",
          "spotifyUri": "spotify:track:2FRnf9qhLbvw8fu4IBXx78",
          "title": "Last Christmas",
          "artist": "Wham!",
          "year": 1984,
          "startMs": 0,
          "clipMs": 20000
        }
      ]
    }
  ]
}
```

## Fält

| Fält | Krävs | Betydelse |
|------|-------|-----------|
| `id`, `title` | ja | Quizets id och namn (namnet visas på TV:n). |
| `rounds[]` | ja | Minst en runda. |
| `rounds[].type` | ja | Rundtyp. Fas 1 har bara `year` (årtalsgissning). |
| `rounds[].settings` | nej | `closestPoints` (standard 1) till lag som är närmast; `exactBonus` (standard 2) extra vid exakt rätt; `answerSeconds` (standard 30) svarstid. |
| `items[].spotifyUri` | ja | Måste börja med `spotify:track:`. Från en Spotify-länk `https://open.spotify.com/track/ABC?si=…` blir det `spotify:track:ABC`. |
| `items[].title`, `artist` | ja | Visas som facit. |
| `items[].year` | ja | Rätt år. Kontrollera originalåret: Spotify visar ofta samlingsskivans år. |
| `items[].startMs` | nej | Var låten börjar spela, i millisekunder (standard 0). |
| `items[].clipMs` | nej | Pausa automatiskt efter så här många millisekunder. Utelämna för att spela tills du pausar. |

## Poäng i årtalsrundan

Alla lag som är närmast rätt år får `closestPoints` (lika nära ger delad seger). Exakt rätt år ger dessutom `exactBonus`. Du kan alltid justera poäng med + och − i quizmastervyn.
