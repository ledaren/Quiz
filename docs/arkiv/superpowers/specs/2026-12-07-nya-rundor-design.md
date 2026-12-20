# Nya rundor: Vart är vi på väg, flervalsfrågor och Jeopardy-final

## Varför

Johan tycker att några rundtyper drar ner kvällen:

- **Vilket år** är tråkig. Tidslinjen gör redan Hitster-delen, och Närmast året täcker årtalsgissningen.
- **Röda tråden** och **Ledtrådar (rebus)** är för lika varandra och ska ersättas av en På spåret-runda.

Kvällen ska få färre men tydligare rundtyper, mer spänning och en final med riktig dramatik.

## Mål

1. **Ta bort** rundtyperna `year` (Vilket år), `thread` (Röda tråden) och `clues` (Ledtrådar), samt finalflaggan `final: true`.
2. **Ny runda `journey` – Vart är vi på väg?** Som i På spåret. Varje steg spelar en låt som anknyter till resmålet och visar en textledtråd. Poängen sjunker för varje steg, och varje lag har en låst gissning.
3. **Låt + följdfrågor blir flerval** som i Kahoot: fyra alternativ, och spelet rättar själv.
4. **Ny runda `final` – Finalen**, som finalfrågan i Jeopardy: kategori, satsning, en fråga, fritt svar och avslöjande lag för lag.
5. Närmast året, Introtävlingen, Fortsätt texten, Gissa julfilmen och Tidslinjen finns kvar som i dag.

**Inte mål:** tidsbonus för snabba svar (det gynnar den som håller i mobilen, inte den som kan svaret). Inte heller att konvertera gamla quiz automatiskt.

**Anti-mål:** finalen får inte avslöja lagens insatser eller svar i förväg, eftersom spänningen är hela poängen. Ingen runda får kräva att quizmastern dömer något som spelet själv kan rätta.

## Vägval

| Del | Alternativ | Valt | Varför |
|---|---|---|---|
| Vart är vi på väg | (a) bygg om Ledtrådar, (b) bygg om Röda tråden | **a** | Ledtrådar har redan stegen, 10/8/6/4/2, den låsta gissningen och dömningen. Röda tråden saknar båda de sista. |
| Finalen | (a) egen rundtyp, (b) bygg om finalflaggan | **a** | Jeopardy-finalen har ett eget förlopp. En flagga skulle trassla in finalregler i fyra andra typer. |
| Flerval | (a) svaret skickas som text och rättas automatiskt, (b) ett nytt valindex-protokoll | **a** | Svaren, rescore, andel och vyer finns redan för text. Ett val är bara en text som ska stämma exakt. |

Johan valde B för stegen: låt och text per steg. Han valde A för rebusen: den tas bort.

## Design

### Vart är vi på väg (`journey`)

Formatet ersätter `clues`:

```json
{ "type": "journey", "title": "Vart är vi på väg?", "items": [
  { "id": "rovaniemi", "title": "Rovaniemi",
    "steps": [
      { "clue": "Vi reser norrut, förbi polcirkeln.", "spotifyUri": "spotify:track:…", "startMs": 30000, "song": "Let It Snow – Dean Martin" },
      { "clue": "Här bor en känd man med skägg.", "spotifyUri": "spotify:track:…" }
    ] } ] }
```

- 1–8 resmål per runda. Varje resmål har 2–5 steg. `clue` krävs och är högst 160 tecken. `spotifyUri`, `startMs` (standard 0) och `song` (visas vid facit) är valfria.
- **Poäng:** `cluePoints`, standard `[10, 8, 6, 4, 2]`. Stegen och poängen kommer från dagens `clues`-logik, som döps om.
- **Förlopp:**
  1. "Spela" visar steg 1 och spelar dess låt.
  2. "Nästa ledtråd (N p)" visar nästa steg och byter låt. Utan `spotifyUri` pausas musiken.
  3. Varje lag har en gissning per resmål, låst vid stegets poäng.
  4. Quizmastern dömer Rätt eller Fel, före eller efter facit.
  5. Facit visar resmålet och listar stegens låtar.
- **TV:n** visar aktuell ledtråd stort, tidigare ledtrådar mindre, "Ledtråd 2 av 4 · 8 poäng", och vilka lag som har gissat (inte vad).
- **Mobilen** visar ledtråden, poängen just nu och ett gissningsfält. Efter gissningen står "Låst på 8 poäng".
- **Power-ups:** joker och blockera fungerar som i dag i Ledtrådar (blockeringen gäller ett steg). 50/50 går inte.

### Flervalsfrågor (`questions`)

- Varje fråga får `wrongs`: exakt tre felaktiga alternativ. De ska skilja sig från varandra och från `answer` (jämförelsen ignorerar skiftläge och mellanslag i kanterna). Fältet `wrong` används inte i `questions`.
- **Ordning:** de fyra alternativen blandas i en fast ordning som räknas ut från item-id och fråge-id (`choicesFor(item, q)` i shared). Mobil, TV och quizmaster ser samma ordning, och den är densamma vid omladdning.
- **Svar:** laget trycker på ett alternativ, och mobilen skickar `submitTexts` med alternativets text. Laget kan byta svar tills tiden är ute. Servern sätter domen direkt: exakt lika med `answer` ger `right`, annars `wrong`. `judgeText` avvisas i `questions`. Halva poäng finns inte.
- **Poäng:** frågans `points`, med joker, som i dag.
- **Svarstid:** standard 30 s för `questions` (i dag 60 s).
- **50/50:** döljer två av de felaktiga alternativen, deterministiskt: de två första felaktiga i den blandade ordningen.
- **Mobilen:** fyra stora knappar, Kahoot-färger med en symbol var (▲ ◆ ● ■) så att färgblinda också hänger med. Valt alternativ markeras.
- **TV:n:** medan laget svarar visas frågan och de fyra alternativen med samma färger och symboler, plus antal lag som har svarat. Vid facit lyser det rätta alternativet och övriga tonas ned. Vid varje alternativ visas lagbrickor för de lag som valde det.
- **Quizmastern:** ser fråga, rätt svar och hur många som har svarat. Inget att döma. "Visa facit" kräver ingen dom.
- Fortsätt texten och Gissa julfilmen är oförändrade: fritt svar, quizmastern dömer, `wrong` för 50/50.

### Finalen (`final`)

```json
{ "type": "final", "title": "Finalen", "category": "Julfilmer på 90-talet",
  "items": [{ "id": "f", "spotifyUri": "spotify:track:…", "startMs": 0, "title": "…", "artist": "…", "year": 1990,
              "questions": [{ "id": "q", "text": "Vilken film kommer låten från?", "answer": "Ensam hemma" }] }] }
```

- **Regler i editorn och validatorn:** högst en final, och den måste vara sista rundan. Den har exakt ett item och en fråga. `category` krävs och är högst 80 tecken. `spotifyUri` är valfri.
- **Förlopp:**
  1. **Rundintro:** TV:n visar kategorin och ställningen (poängen visas här, eftersom lagen behöver dem för att satsa). Mobilen visar kategorin och sin egen poäng. Lagen satsar 0 till sin poäng med samma `WagerForm` som i dag. Insatsen kan ändras.
  2. **"Visa frågan"** (`play`) låser insatserna. Lag utan insats står på 0. Frågan visas på TV och mobil, och låten spelas.
  3. **"Öppna för svar"** startar svarstiden (standard 45 s). Lagen skriver fritt svar, som i dag.
  4. Quizmastern dömer varje svar **Rätt** eller **Fel**, utan Halv. Lag utan svar är automatiskt Fel.
  5. **"Avslöja"** (`reveal`) går bara när alla svar är dömda, annars kommer felet "Döm alla svar först". Poängen räknas ut för alla direkt i state: rätt ger +insats, fel −insats.
  6. **Avslöjandet lag för lag:** ny host-action `revealFinalTeam`. Ordningen är stigande poäng före finalen, och vid lika poäng går namnet i bokstavsordning. Varje tryck avslöjar nästa lag. TV:n visar lagets svar, Rätt eller Fel, insatsen och den nya poängen, med trumvirvel och en tada- eller fel-cue. Ställningen på TV:n visar poäng före finalen för lag som inte avslöjats än.
  7. När alla lag är avslöjade visas det rätta svaret, och "Nästa" leder till slutställningen.
- **Sekretess:** insatser, svar och domar når inte TV:n eller andra lag förrän laget avslöjats. Lagets egen mobil ser sin insats och sitt svar. Testerna ska kontrollera detta, på samma sätt som dagens läck-test.
- **Power-ups:** inga i finalen.
- Ångra fungerar som för andra actions, även `revealFinalTeam`.
- `finalWagers` och slutställningens insatsvisning finns kvar och fylls från finalen.

### Borttagning och gamla quiz

- `year`, `thread`, `clues` och `final: true` tas bort ur typer, regler, vyer, editor, ljud-cues, dokumentation och tester. `MIN_YEAR` och `MAX_YEAR` flyttas till `nearYear` eller en gemensam modul.
- `settings` som bara gällde de borttagna typerna tas bort: `closestPoints`, `exactBonus`, `maxPoints`, `yearTolerance`.
- **Validatorn** ger tydliga fel:
  - "Rundtypen Vilket år finns inte längre – använd Närmast året eller Tidslinjen."
  - "Röda tråden finns inte längre – använd Vart är vi på väg."
  - "Ledtrådar finns inte längre – använd Vart är vi på väg."
  - "final: true finns inte längre – lägg till en runda av typen Finalen sist."
  - "Följdfrågor behöver tre felaktiga alternativ (wrongs)."
  Editorn visar dem i sin vanliga problemlista.
- **Sparade spel** i databasen vars quiz inte längre validerar: `rooms.get` ger felet "Det här quizet använder rundtyper som inte finns längre" i stället för att krascha.
- `exempel.json` och `testkvall.json` skrivs om: ingen `year`, `thread` eller `clues`, en `journey`-runda, flervalsfrågor och en `final` sist.

### Editorn

- Rundtyperna i listan:
  - Introtävling
  - Närmast året
  - Låt + följdfrågor
  - Fortsätt texten
  - Gissa julfilmen
  - Tidslinjen
  - Vart är vi på väg?
  - Finalen (bara för sista rundan)
- **Följdfrågor:** fält för rätt svar och tre felaktiga alternativ.
- **Vart är vi på väg:** resmål, och steg med ledtråd, låtsökning och starttid. Låtsökningen återanvänds från dagens itemformulär.
- **Finalen:** kategori, en låt och en fråga med svar.

## Begränsningar

- Monorepo med workspaces för shared, server och client. Spelets regler är rena funktioner i `shared` (`applyAction`). Vyerna `publicView`, `teamView` och `hostView` styr vad varje skärm får se.
- Poängen är dolda tills paus eller slut. Finalens rundintro är ett medvetet undantag.
- `.gitattributes` kräver LF.
- Alla tre workspaces har vitest. Klienten byggs med Vite.

## Upp till byggaren

- Exakt CSS och animationer, med jultemat och dagens TV-stil som grund.
- Blandningsfunktionen, så länge den är deterministisk och sprider ut rätt svar.
- Exakta ljud-cues för avslöjandet i finalen, baserade på befintliga cues (drumroll, tada, fel).
- Hur editorns stegformulär för resmål ritas upp.
