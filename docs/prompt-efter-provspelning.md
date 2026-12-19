# Prompt: förbättringar efter provspelningen 19 december 2026

Jag har spelat igenom hela Julquiz (10 rundor, fyra lag) som quizmaster och ett av lagen. Det här ska bli bättre inför julafton. Läs `CLAUDE.md` först.

**Mål:** quizmastern styr musiken i alla rundor, svar och resultat går att läsa från soffan, Grinchen syns när något händer i stället för hela tiden, och avslutningen blir kvällens höjdpunkt.

Skärmbilderna ligger i `C:\Users\Johan\Claude\files\julquiz\data\testspel\skarmbilder\`. Titta på dem innan du börjar. Mappen följer inte med i git, så använd hela sökvägen om du arbetar i ett worktree.

Punkterna under "Sett i koden" kommer från en snabb genomläsning. Kontrollera dem innan du bygger på dem.

## 1. Musiken

### Vad jag vill ha
- **Pausa och fortsätt i samma knapp.** Pausar jag en låt ska jag kunna fortsätta där den stannade. Ibland kan ingen låten, jag pausar, och sedan bestämmer vi att spela lite till. "Spela igen" från början ska finnas kvar.
- **Väntemusik i alla rundor där lagen pratar ihop sig.** Jag ska kunna starta och stoppa den när jag vill. Den dränker pratet så att lagen inte hör varandra. Jag saknade den i runda 3 (Gissa filmen), 8 (Vart är vi på väg?), 9 (Tomtesäcken) och 10 (finalen). Finalen får gärna ha skön musik.
- **Musiken ska inte följa med in i nästa runda av misstag.** Från runda 7 (Fortsätt texten) till 8 fortsatte låten, och quizmastervyn hade ingen pausknapp.
- **Musikkontrollen ska alltid finnas på samma ställe** i quizmastervyn, oavsett runda och fas, så länge något kan spelas.

### Sett i koden
- Väntemusik finns redan delvis: `quiz.backgroundMusic` är en Spotify-spellista som startar själv i film, resan och finalen (`onPlay` i `server/src/index.ts`) och har knapparna Spela och Tysta i `client/src/pages/Host.tsx`. Panelen visas bara när `view.hasMusic` är sant, och **testquizet saknar spellista**. Det förklarar troligen varför jag inte hade någon musik i film, resan och finalen. Tomtesäcken startar ingen musik själv.
- Utan spellista försvinner panelen utan förklaring. Quizmastern bör få veta varför och kunna lösa det.
- `host:pause` finns, men ingen motsvarighet för att fortsätta. `SpotifyClient.resume()` finns redan och används efter fel buzz. Klipp med stopptid behöver spela bara det som är kvar (se `clips` och `startClip`).
- När `next` leder till ett nytt rundintro pausas inget, så förra rundans låt spelar vidare.

## 2. Svaren på TV:n

### Vad jag vill ha
Ett nytt sätt att visa rätt svar och lagens svar efter varje fråga, i alla rundor. Min skärm är 27 tum. Vyn ser okej ut i ett smalare fönster men dåligt i fullbredd.

- `2.webp` (Gissa filmen): svaren bryts på tre rader och lagnamnet Glöggpingvinerna ligger ovanpå svaret.
- `4.webp` (Klippt och skuret, fullbredd): "Rock" bryts mitt i ordet. `5.webp` är samma vy i ett smalare fönster, där den fungerar.
- `8.webp` och `9.webp` (finalen): svaren bryts bokstav för bokstav, värst i det smalare fönstret.

### Krav
- Text får aldrig överlappa eller brytas mitt i ett vanligt ord.
- Det ska fungera med 2–5 lag, långa lagnamn och långa svar, på 1280×720, 1920×1080 och 2560×1440 och i ett fönster på ungefär 1350×1240.
- Lag, svar, rätt eller fel och poäng ska gå att uppfatta snabbt från soffan.

### Sett i koden
`ScreenReveal` i `client/src/rounds/ScreenRound.tsx`, `SnippetReveal` i `client/src/rounds/Snippet.tsx` och reglerna för `.guesses`, `.guesses-film`, `.clue-step` och `.final-reveal` i `client/src/theme.css`. Raderna läggs i flera kolumner på breda skärmar, så varje kort blir för smalt för namn, svar och poäng bredvid varandra. Gör gärna en gemensam lösning i stället för en lagning per runda.

## 3. Grinchen

### Vad jag vill ha
- **Ingen skylt som står kvar hela tiden.** "Rudolfs Rebeller har stulit" låg kvar i flera rundor (`3.webp`, `4.webp`, `6.webp`).
- **Två ögonblick ska vara tydliga:** när någon har blivit Grinchen, och när Grinchen stjäl.
- **Skylten i hörnet ska bort eller göras om.** I `7.webp` står det "Grinchen gömmer sig bland Glö…". Texten är avklippt och det ser ut som att Glögglaget är Grinchen. Det förstör hemligheten.

### Behåll
Spelreglerna och balansen. Den starka upphämtningen är avsiktlig. Den hemliga Grinchen väljs bland de sämsta lagen, minst tre och aldrig ledaren. TV:n och de andra lagen får inte få veta vem det är eller vem som är offret förrän spelet avslöjar det.

### Sett i koden
`GrinchPeek` i `client/src/rounds/Grinch.tsx` är skylten. `GrinchSteal` är den korta scenen vid en stöld.

## 4. Klippt och skuret (runda 5)

### Vad jag vill ha
- **Quizmastern visar alltid facit.** Efter det sista klippet (12 sekunder) kom facit direkt. Lag som inte har svarat måste hinna lyssna klart och skriva.
- **Ta bort nedräkningen "Nästa klipp om 2 s"** (`6.webp`). Den är missvisande: det är quizmastern som startar nästa klipp, och ibland spelar jag samma klipp flera gånger.

### Sett i koden
- `guessClue` i `shared/src/game.ts` visar facit automatiskt när alla **anslutna** lag har gissat (`everyoneGuessed` i `shared/src/rounds/snippet.ts`). Ett lag vars mobil har somnat räknas alltså inte. En annan möjlig orsak är att huvudknappen byter från "Nästa klipp" till "Visa facit" på samma plats, så att ett dubbeltryck räcker. Ta reda på vilket det var och skydda mot båda.
- Servern startar hela låten vid facit även när `guessClue` utlöste det. Den kopplingen behöver följa med i ändringen.
- Nedräkningen är `useNextClipIn` och `NextClip` i `client/src/rounds/Snippet.tsx`.

## 5. Upplästa ledtrådar (Vart är vi på väg?)

Det här är en fråga först, inte en beställning. Går det att få ledtrådarna upplästa, och vilka svenska röster finns?

Undersök och jämför minst: röster som finns i webbläsaren, och ljudfiler som skapas i förväg med en rösttjänst. Ta upp kvalitet, kostnad, om det fungerar utan nät på julafton och om det fungerar i webbläsaren på TV:n. Låt mig lyssna på några exempel om det går, och rekommendera ett alternativ. Skaffa inga konton eller nycklar och skicka inte quizets innehåll till någon tjänst utan att fråga mig. Bygg först när jag har valt.

Tänk på att väntemusiken behöver sänkas under uppläsningen, och att quizmastern ska kunna läsa upp ledtråden igen.

## 6. Finalen och avslutningen

### Vad jag vill ha
- **Finalens rättning** ska vara lätt att följa och spännande (layouten hör till del 2).
- **Slutställningen** ska bli mer spännande än i dag.
- **Vinnarna får en egen stund i strålkastarljuset**, och då börjar "We Are the Champions" med Queen spelas.

### Sett i koden
- `Standings` och `WinnerScreen` i `client/src/components/Standings.tsx`. Vinnarskärmen visas redan i 11 sekunder och går sedan tillbaka till pallen av sig själv.
- Efter slutet startar servern bakgrundsmusiken efter 7 sekunder. Den får inte krocka med vinnarlåten.
- Låten ska starta när vinnaren visas, inte på en gissad tid. Det ska fungera även vid delad seger och utan Spotify.

## Arbetssätt

1. Läs koden och titta på bilderna. Ställ bara frågor som ändrar vad som byggs.
2. Visa skisser för det som handlar om utseende innan du bygger: svaren på TV:n, Grinchens två ögonblick och avslutningen. Ge en rekommendation. Jag väljer.
3. Ordning: musiken, Klippt och skuret, svaren på TV:n, Grinchen, avslutningen. Undersök rösterna parallellt med skisserna, så att jag kan välja i lugn och ro.
4. Arbeta på en egen gren, med en commit per del. För en kort statusfil i `docs/status/`, som inte ska committas.
5. Skriv tester bredvid de befintliga för ny spellogik och serverns musikstyrning. Kontrollera att vyerna i `shared/src/views.ts` inte läcker svar eller vem Grinchen är.
6. Kontrollera i webbläsaren: TV:n i storlekarna ovan, quizmastervyn och lagvyn i mobilstorlek.

### Gränser
- Rör aldrig `server/data/` i huvudcheckouten. Där ligger de riktiga quizen och Spotify-kopplingen.
- Pusha eller driftsätt inget utan att jag säger till.
- `docs/innehall.md` är ocommittad och hör inte hit. Låt den vara.

### Testa med botar
Allt ligger i `C:\Users\Johan\Claude\files\julquiz\data\testspel\`, som inte följer med i git:
- `starta.cmd` startar en testserver med egen databas (sida på port 5173, API på 3100). Den kör koden i huvudcheckouten, så anpassa den om du arbetar i ett worktree. Den kan redan vara igång. Editorns lösenord är `test-lokalt-123`.
- `node data/testspel/bottar.mjs <RUMSKOD>` låter tre lag gå med och spela. De trycker aldrig på quizmasterns knappar.
- Lägg en spellista som bakgrundsmusik på testquizet i editorn innan musiken testas, och skapa sedan ett nytt rum. Rum som redan finns får inte med ändringen. Fråga mig vilken spellista jag vill ha.
- Riktig musik kräver att jag är inloggad på Spotify. Säg till när du behöver mig, och säg tydligt vad som bara är testat utan musik.

## Klart när
- Musiken går att starta, pausa, fortsätta och stoppa i alla tio rundor, och ingen låt följer med in i nästa runda.
- Inga svar eller lagnamn bryts mitt i ord eller överlappar i storlekarna ovan.
- Ingen Grinch-skylt står kvar, och ingen text pekar ut ett lag av misstag.
- Facit i Klippt och skuret kommer bara när quizmastern trycker.
- Vinnarna får sin stund med "We Are the Champions".
- Jag har fått ett underlag om rösterna.
- Alla tester, typkontroller och bygget går igenom, och ett helt spel är genomkört med botarna.
