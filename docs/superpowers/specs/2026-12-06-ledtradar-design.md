# Ledtrådar – emoji-rebus i På spåret-stil

## Varför
Familjen vill ha en rebusgren på julafton. Förebilden är På spåret: ledtrådarna kommer en i taget, poängen sjunker för varje ledtråd (10, 8, 6, 4, 2), och spänningen ligger i att våga gissa tidigt. Det ska vara roligt och nervigt, men grenen får inte svälla: den ska återanvända det som redan finns (Röda tråden har redan gissningar, dömning och sjunkande poäng).

## Mål
- En ny rundtyp, **Ledtrådar** (`clues`), där svaret är en julsång, julfilm eller annat julord.
- Ledtrådarna är **text och emoji** (inga bilder att rita), en rad per steg.
- **En gissning per lag och rebus**. Gissningen låses vid stegets poäng och kan inte ändras.
- Quizmastern dömer Rätt/Fel som i Röda tråden.
- Vid facit kan en låt spela (valfritt per rebus).
- Rebusarna går att skriva i editorn och i quiz-JSON (så att vi kan skriva dem tillsammans i chatten).

## Icke-mål
- Bilder som ledtrådar eller bilder som avtäcks bit för bit (idé 3, valdes bort).
- Automatisk rättning av gissningarna (stavning och synonymer gör det osäkert; quizmastern dömer).
- Flera gissningar per rebus (valdes bort: rörigt när ett lag har rätt på steg 2 och fel på steg 3).
- Ledtrådar som final (finalen har egen satsning).

## Anti-mål
- Att TV:n avslöjar gissningarna innan facit, så att andra lag kan ta efter.
- Att ett lag förlorar sin enda gissning på grund av en blockerare.
- En helt ny uppsättning UI-delar när befintliga från Röda tråden och Gissa filmen räcker.

## Tillvägagångssätt (övervägda)
1. **Bildrebus i Gissa filmen** – ingen ny kod, men ingen musik och ingen stegring. Valdes bort.
2. **Emoji-rebus i På spåret-stil (valt av användaren)** – ny rundtyp som lånar Röda trådens gissningar och dömning, med ledtrådsrader i stället för låtar.
3. **Bild som avtäcks bit för bit** – mest spänning men mest arbete (bilder ska göras, ny avtäckningskod). Valdes bort.

## Hur det fungerar

### Quizformat
```json
{
  "id": "r6", "type": "clues", "title": "Ledtrådar",
  "settings": { "cluePoints": [10, 8, 6, 4, 2] },
  "items": [
    {
      "id": "tomten",
      "title": "Tomten är far till alla barnen",
      "clues": ["🎅 ❤️ 👨‍👧‍👦", "🇸🇪 🎬", "1999", "👩‍❤️‍👨 💔 🏠", "Tomten är …"],
      "spotifyUri": "spotify:track:…", "artist": "", "year": 1999
    }
  ]
}
```
- `title` är svaret (visas vid facit och för quizmastern hela tiden).
- `clues`: 2–6 rader, var och en 1–120 tecken.
- `spotifyUri` är valfri. Finns den spelas låten från `startMs` vid facit. `artist` och `year` är valfria och visas bara om de finns.
- `cluePoints` (rundinställning): 1–6 positiva heltal, standard `[10, 8, 6, 4, 2]`. Steg `n` (0-baserat) ger `cluePoints[min(n, längd-1)]`.
- En runda har 1–8 rebusar.

### Flödet
1. **Rundans intro** visas som för andra rundor (joker kan spelas här).
2. **Spela** visar första ledtråden (fas `playing`, steg 0). Ingen musik.
3. **Nästa ledtråd** (ny host-action `nextClue`) visar en rad till. Knappen finns inte på sista steget.
4. Lagen kan när som helst under `playing` skicka **en** gissning (ny lag-action `guessClue {text}`). Gissningen sparas med aktuellt steg. Ett lag som redan gissat på rebusen får felet "Ni har redan gissat".
5. Quizmastern dömer varje gissning **Rätt** eller **Fel** (ny host-action `judgeClue {teamId, correct}`), när som helst före eller efter facit. Rätt ger stegets poäng (med joker) direkt, precis som Röda tråden.
6. **Facit** (`reveal`) visar svaret, alla gissningar med steg, poäng och dom, och startar låten om rebusen har en.
7. **Nästa** går till nästa rebus, som börjar på steg 0.

### Power-ups
- **Joker**: dubblar poängen i rundan (befintlig `award`).
- **Blockera**: målet kan inte gissa under det aktuella ledtrådssteget. Spärren släpps vid Nästa ledtråd. En gissning som målet redan lämnat påverkas inte (anti-mål: ingen ska förlora sin enda gissning).
  *Byggarens fråga, mitt beslut:* blockeraren **nekas på sista ledtråden** ("Går inte på sista ledtråden") och **nekas mot ett lag som redan gissat** ("Laget har redan gissat"), så att ingen förlorar sin enda gissning och ingen blockerare slösas bort. Mobilens lagväljare visar bara lag som går att blockera.
- **50/50**: går inte i den här rundan (samma regel som Röda tråden).

### Poäng och dom
- Rätt ger poäng direkt när quizmastern dömer, som i Röda tråden. *Byggarens fråga:* det avslöjar inget på TV:n, eftersom ställningen bara syns i pausen och vid slutet (`scoresVisible`).
- En dom är slutgiltig (som Röda tråden); fel dom rättas med Ångra eller +/−.

### Video och musik
- *Byggarens fråga, mitt beslut:* i Ledtrådar går **Visa video bara efter facit**, eftersom en video innan nästan alltid avslöjar svaret. Quizmasterns knapp visas bara då.
- *Byggarens fråga, mitt beslut:* **facit startar låten automatiskt** om rebusen har en (servern spelar vid `reveal` i den här rundtypen), från `startMs` och **utan** klipp, som "Spela igen" efter facit i andra grenar. `Spela` och `Nästa` startar ingen musik i Ledtrådar.

### Vad var och en ser
**TV:n** (stor, läsbar på avstånd):
```
Rebus 2 av 4                  ★ 6 p
🎅 ❤️ 👨‍👧‍👦
🇸🇪 🎬
1999
Tomtarna ✓   Renarna ✓
```
- Raderna kommer en i taget; den nyaste med en kort inflygning (ingen vid reducerad rörelse).
- Poängen för aktuellt steg syns stort. Lag som gissat visas med ✓, inte vad de gissat.
- Vid facit: svaret stort, sedan varje lags gissning med "steg 2 · 8 p" och ✓ på rätt svar.
- Ljud: befintligt "swoosh" vid ny ledtråd, trumvirvel + tada vid facit som i andra rundor.

**Mobilen**:
- Ledtrådsraderna hittills och "Gissa nu för 6 p".
- Ett textfält och knappen **Lås in gissning (6 p)**.
- Efter gissning: "Ni gissade *X* för 6 p. Vänta på facit."
- Blockerad: befintlig blockerad-vy.

**Quizmastern**:
- Svaret, alla ledtrådsrader med markering av aktuellt steg.
- Knapparna Nästa ledtråd och Facit.
- Gissningslistan med lag, text, steg/poäng och Rätt/Fel-knappar (som Röda trådens lista).

**Editorn**:
- Ny rundtyp "Ledtrådar" i listan.
- Per rebus: svar, ledtrådar (en rad per steg i ett textfält), valfri låt (samma låtimport som övriga rundor) och valfri video.
- Rundinställning: poängstegen som en kommaseparerad rad, standard "10, 8, 6, 4, 2".
- Valideringsfel visas i editorns befintliga problemlista.

### Ångra
- `nextClue` och `judgeClue` går att ångra (läggs i `UNDOABLE`).
- Lagens gissningar följer med vid Ångra på samma rebus, som övriga lagfält (team-fältslistan i `undoLast`).
- *Byggarens fråga, mitt beslut:* en gissning som gjordes efter den ångrade Nästa ledtråd **behåller sitt steg och sina poäng** (laget gissade ju med den ledtråden synlig). Ångra av Nästa ledtråd **tar tillbaka blockeringen** som Nästa ledtråd släppte, eftersom blockeringen hör till steget.

### Tillstånd
- `GameState.clueStep: number` (steget i aktuell rebus, nollställs per rebus).
- `GameState.clueGuesses: Record<teamId, { text, step, verdict?, points? }>` (nollställs per rebus).
- Vyer: `PublicView` får `clues` (raderna hittills), `clueStep`, `cluePoints` (aktuellt stegs poäng), och vid facit gissningarna. `TeamView` får lagets egen gissning. `HostView` får alla rader, svaret och alla gissningar.
- `normalizeState` ger gamla sparade rum tomma värden.

## Upp till byggaren
- Exakt layout och animation för raderna på TV:n och i mobilen, inom studiostilen som finns.
- Hur gissningslistan för ledtrådar delar kod med Röda trådens lista.
- Om `startMs`/`clipMs` ska kunna ställas för rebusens låt i editorn (ja om det är billigt via befintliga fält).

## Klart när
- En runda Ledtrådar går att spela från intro till facit med flera lag, joker och blockerare.
- Det går att skapa och redigera rebusar i editorn och importera dem som JSON.
- `docs/quiz-format.md` beskriver typen, och `quizzes/exempel.json` har en exempelrunda.
- Tester för reglerna (en gissning, poäng per steg, blockering per steg, Ångra) och för validering av quizformatet.
