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
4. Varje lag väljer namn, färg och en maskot (🎅 🦌 ⛄ …; två lag kan inte ha samma). Laget kan också skriva ett stridsrop på högst 60 tecken.
5. När alla är med trycker quizmastern **Presentera lagen**. En introlåt från Spotify laddar upp i en halvminut: julbyn släcks, stora ord slår in, mobilerna blinkar i lagens färger till "Vem vinner ikväll?" och "Nu kööör vi!", och TV:n räknar ned. När låten smäller på rullar quizmastern in på skateboard. **Hoppa till smällen** kortar uppladdningen, och utan Spotify körs en kort version till TV:ns egna ljud. Sedan visar quizmastern ett lag i taget med maskot och stridsrop: **Nästa: lagets namn**, **Visa alla lag** och till sist **Starta runda 1**. **Tillbaka** går ett steg bakåt, och **Hoppa över** startar runda 1 utan presentation (saknas en godkänd ljudkoll frågar stora knappen först).

Quizformatet finns beskrivet i [docs/quiz-format.md](docs/quiz-format.md).

## Rundorna på TV:n

Varje runda har en egen plats, och lagens maskoter är med hela vägen. Quizmastern rullar in på skateboard och berättar
reglerna före varje runda.

- **Introtävlingen:** en scen med ljusramp. Laget som buzzar kliver fram till Quizmasterns mick.
- **Närmast året:** lagen står på isen. I facit glider de till sina år på en tidslinje.
- **Film:** en biosalong med stillbilden på duken.
- **Fortsätt texten:** en luciakör.
- **Låt + följdfrågor:** paket under granen, ett per lag.
- **Steg-intro:** en snötrappa med ett steg per klipp. Laget som gissar stannar på sitt steg, de andra går vidare ned.
- **Tidslinjen:** låtarna hänger på en ljusslinga och lagen går till den lucka de tror på.
- **Röda tråden:** en stickstuga där låtarna sitter på samma röda garn.
- **Vart är vi på väg:** en by om natten med ett hus per ledtråd. Quizmastern kör släden, och ett lag som gissar kliver av
  på husets tak och står kvar där till facit.
- **Tomtens säck:** lagen står i varsin säck som växer för varje rätt svar.

Precis före finalen delar quizmastern ut kvällens priser: ett pris per lag, för något laget faktiskt gjort under kvällen.
De delas ut ett i taget från telefonen, eller hoppas över.

När svaren rättas för hand står Quizmastern med penna och papper på TV:n, och lagens svar är dolda tills facit visas.
Har TV:n minskad rörelse påslagen hamnar allt direkt på sin plats, utan animationer.

## Quizeditorn

Bygg quizet på datorn i **/editor** (länk längst ned på startsidan).

- Första gången väljer du ett lösenord för editorn (minst 6 tecken). Det skyddar dina quiz när appen ligger på nätet.
  Efter 10 felaktiga försök på en minut får man vänta en minut.
- Quizen sparas på servern automatiskt medan du skriver. Ett halvfärdigt quiz går att spara; editorn listar allt som
  måste rättas ("Runda 2, låt 3: …") och du kan klicka på ett problem för att hoppa dit.
- Koppla Spotify en gång i editorn. Kopplingen och den valda enheten gäller sedan alla quiz du startar, så du behöver
  inte koppla igen på julafton. Quizmastern kan fortfarande koppla ett eget konto i quizmastervyn.
- Importera låtar till en runda genom att klistra in en länk till en spellista eller en låt. Året är albumets år,
  så kontrollera samlingsskivor (albumnamnet visas som ledtråd).
- Sätt tider genom att lyssna: **Spela från start**, och tryck **Starta här**, **Pausa här** (fortsätt texten) eller
  **Klipp här** när låten är där du vill. Tider kan också skrivas som m:ss.
- **Balans:** varje runda visar ungefär hur lång tid den tar och hur många poäng den kan ge (≈ 6 min · max 36 p).
  Quizinställningarna har en tabell med alla rundor. Den visar också ungefär hur många poäng per minut ett ganska bra
  lag får. Sikta på ungefär lika många poäng per minut i alla rundor (1,2–3 p). Rundor utanför det markeras med ↑ eller ↓.
  Hela quizets tid visas med pauserna inräknade, och en varning syns om den hamnar utanför 30–60 minuter.
  Tiderna är uppskattningar. När ett quiz är slut ser quizmastern hur lång tid varje runda faktiskt tog, utan pauser,
  bredvid uppskattningen. Använd det efter genrepet för att justera antalet låtar.
- **Exportera JSON** laddar ned quizet. **Importera JSON** på quizlistan skapar ett nytt sparat quiz från en fil.
- **Starta quiz** (kräver att quizet är klart att spela) skapar ett rum med din PIN och öppnar quizmastervyn.
- Är samma quiz öppet i två flikar sparas bara den ena; den andra ombeds ladda om.

## Spotify

Kräver Spotify Premium. Skapa en app på developer.spotify.com/dashboard med **Web API** och lägg till redirect-URI:n
`http://127.0.0.1:5173/callback` (i dev) och sedan den publika adressen + `/callback` när appen är driftsatt.
Klistra in appens Client ID i editorn (eller i quizmastervyn) och tryck **Koppla Spotify**. Gör det på datorn
(`http://127.0.0.1:5173`): Spotify tillåter inte inloggning via nätverksadressen. Efteråt kan du öppna
quizmastervyn på mobilen via datorns nätverksadress (den som QR-koden visar) och logga in med din PIN.
Spotify-kopplingen sparas på servern. Öppna Spotify på den högtalare eller
telefon som ska spela, tryck **Uppdatera** och välj enheten.

Sedan februari 2026 kan appar i utvecklingsläge bara läsa spellistor som du äger eller samarbetar på. Vill du
importera någon annans spellista: spara låtarna i en egen spellista i Spotify först.

## Driftsättning (Fly.io)

Appen körs på en maskin i Stockholm som alltid är igång. Databasen ligger på en volym, så quiz, rum och Spotify-kopplingen finns kvar mellan versioner.

Första gången:
1. Skapa ett konto på fly.io. Flys verktyg körs via Docker (Docker Desktop måste vara igång), eftersom Smart App Control i Windows blockerar `flyctl.exe`. Gör ett kortkommando i PowerShell, i mappen `julquiz`:
   `function fly { docker run --rm -it -e HOME=/root -v flyhome:/root/.fly -v "${PWD}:/app" -w /app flyio/flyctl @args }`
   (Inloggningen sparas i Docker-volymen `flyhome`.)
2. Logga in: `fly auth login` och öppna länken som skrivs ut.
3. Välj ett appnamn och skriv in det i `fly.toml`. Skapa sedan appen och volymen:
   - `fly apps create <namn>`
   - `fly volumes create julquiz_data --region arn --size 1`
4. Sätt editorlösenordet (minst 6 tecken): `fly secrets set EDITOR_PASSWORD=<lösenord>`.
   Det används bara om inget lösenord redan är sparat.
5. `fly deploy`.
6. Lägg till `https://<namn>.fly.dev/callback` som redirect-URI i Spotifys dashboard.
   Koppla sedan Spotify i editorn på den nya adressen.
7. Flytta quiz från datorn: **Exportera JSON** i den lokala editorn och **Importera JSON** i den på nätet.

Därefter:
- `fly deploy` skickar ut en ny version.
- `fly logs` visar serverns logg.
- `fly machine restart` startar om servern.

## Reservläge

Om nätet eller Fly krånglar: kör `npm run dev` på datorn och öppna `http://127.0.0.1:5173`. QR-koden pekar då på datorns adress i hemnätverket, och mobilerna måste vara på samma wifi. Importera quizet (exporterad JSON) i den lokala editorn.

Checklistan för generalrepet finns i [docs/generalrep.md](docs/generalrep.md).

## Utveckling

- `npm test` – tester för spellogik (`shared/`), server (`server/`) och editorns hjälpfunktioner (`client/`).
- `npm run build` – bygger klienten till `client/dist`; `npm start` serverar allt från port 3000.
- Data sparas i `data/julquiz.db` (ändra med `DATA_DIR`).
