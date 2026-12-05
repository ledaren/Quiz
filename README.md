# Julquiz

Digitalt musikquiz för julafton. Lagen svarar i mobilen, quizmastern styr spelet och Spotify från sin mobil, och TV:n visar ställningen.

## Kom igång

```
npm install
npm run dev
```

Öppna **http://127.0.0.1:5173** (använd `127.0.0.1`, inte `localhost`, annars nekar Spotify inloggningen).

1. Ladda in en quizfil (t.ex. `quizzes/exempel.json`) och välj en PIN. Du hamnar i quizmastervyn.
2. Öppna TV-vyn via länken längst upp och visa den på TV:n.
3. Lagen scannar QR-koden eller går till `/join` och skriver rumskoden.

Quizformatet finns beskrivet i [docs/quiz-format.md](docs/quiz-format.md).

## Spotify

Kräver Spotify Premium. Skapa en app på developer.spotify.com/dashboard med **Web API** och lägg till redirect-URI:n
`http://127.0.0.1:5173/callback` (i dev) och sedan den publika adressen + `/callback` när appen är driftsatt.
Klistra in appens Client ID i quizmastervyn och tryck **Koppla Spotify**. Gör det på datorn
(`http://127.0.0.1:5173`): Spotify tillåter inte inloggning via nätverksadressen. Efteråt kan du öppna
quizmastervyn på mobilen via datorns nätverksadress (den som QR-koden visar) och logga in med din PIN.
Spotify-kopplingen sparas på servern. Öppna Spotify på den högtalare eller
telefon som ska spela, tryck **Uppdatera** och välj enheten.

Sedan februari 2026 kan appar i utvecklingsläge bara läsa spellistor som du äger eller samarbetar på.

## Utveckling

- `npm test` – tester för spellogik (`shared/`) och server (`server/`).
- `npm run build` – bygger klienten till `client/dist`; `npm start` serverar allt från port 3000.
- Data sparas i `data/julquiz.db` (ändra med `DATA_DIR`).
