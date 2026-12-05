# Julquiz – digitalt musik-/julquiz för familjen

## Context
Varje julafton kör användaren ett musik-/julquiz med familjen (6–10 pers, 3–5 lag), som quizmaster med Spotify-spellistor och papper. Grenar hittills: introtävling, röda tråden, låtar med följdfrågor. Målet är att slippa papper: en mobilanpassad webbapp där **varje lag svarar i sin mobil**, quizmastern styr spelet (och Spotify) från sin mobil, och en **storskärmsvy** på TV:n visar poäng och spelprogramskänsla. Quizmastern fortsätter läsa upp och leda – appen håller ordning. Deadline: julafton 2026-12-24 (≈19 dagar), med generalrep innan.

**Anti-mål:** strul på julafton (inloggning som krånglar, tappad anslutning som förstör ställningen, buzzer som laggar). Hellre färre funktioner som är stabila än allt halvfärdigt.

## Beslut (användarens)
- Lagen svarar i egen mobil; quizmaster ser allt live och dömer.
- Appen styr Spotify (Premium) – pausar vid buzz, spelar intro från valt ställe.
- Grenar: Introtävling (buzzer), Låt + följdfrågor, Röda tråden, Tidslinje à la Hitster, Fortsätt texten, Årtalsgissning.
- Power-ups: Joker (dubbla poäng en runda), Blockerare (sabotera annat lag), 50/50, samt Finalsatsning.
- Förberedelse: editor i appen (klistra in Spotify-spellista) **och** JSON-import av quiz vi skriver tillsammans i chatten.
- Upplägg A: webbapp på nätet (kan även köras lokalt som reserv).
- Storskärmsvy: ja.

## Approaches (övervägda)
- **A. Hostad webbapp (vald)** – funkar på 4G/var som helst, QR-kod för att gå med. Kräver driftsättning.
- B. Lokal server på laptop – inget att driftsätta men alla måste på samma wifi; skört hos släkt. (Samma kod, blir reserv.)
- C. Claude-artefakt med databas – ej realtid nog för buzzer. Förkastad.

## Teknik (mina val)
- **TypeScript-monorepo**: `server/` (Node + Fastify + Socket.IO), `client/` (Vite + React, mobil-först), `shared/` (typer, spel-logik).
- **Serverauktoritativt spelläge**: en state machine per rum; klienter skickar intents, servern sänder ut state. Snapshot sparas till SQLite efter varje händelse → server-omstart/tappad mobil återupptar exakt där man var.
- **Återanslutning**: lag-token i localStorage; quizmaster skyddad med PIN.
- **Hosting**: Fly.io, en maskin + volym för SQLite (alltid igång under kvällen, ingen "sleep"). `npm run dev` lokalt = reserv-läge.
- **Spotify**: Authorization Code + PKCE i quizmasterns webbläsare, token hos servern. Web API: läsa spellista (titel, artist, albumets år, längd), `play` med `uris` + `position_ms`, `pause`, lista/välja enhet (Spotify Connect – högtalaren/telefonen som spelar). Utvecklingsläge räcker (bara ägarens konto).
  - Risk: albumets år kan vara samlingsskivans år → året är redigerbart i editorn (viktigt för Hitster/årtal).
  - Risk: Spotify-API-begränsningar för nya appar → verifieras i steg 1 (spike) innan resten byggs.
- **UI på svenska**, juligt tema (frontend-design-skill vid UI-bygge).
- **Projektmapp**: `C:\Users\Johan\Claude\files\julquiz` (ny), git-repo. Designdoc sparas i `docs/superpowers/specs/2026-12-05-julquiz-design.md`.

## Vyer
- `/host` – quizmaster: nästa steg, spela/pausa, se inkomna svar, döm rätt/fel/halvrätt med ett tryck, justera poäng, ångra senaste, aktiva power-ups.
- `/join/<kod>` (QR) – lag: välj lagnamn/färg, buzzer, svarsfält, power-up-knappar, egen tidslinje.
- `/screen/<kod>` – TV: poängtavla, nedräkning, "Lag Tomtarna buzzade!", tidslinjer, facit-avslöjanden.
- `/editor` – bygga quiz.

## Datamodell
Quiz → Rundor (typ + inställningar: poäng, tid, klipplängd) → Items (spotify-uri, titel, artist, år, start_ms, paus_ms, frågor[] med facit, ev. tema för röda tråden). Export/import som JSON med dokumenterat schema (så Claude kan generera quiz).

## Grenar
1. **Intro (buzzer)**: spela från start_ms i N sek. Första buzz pausar musiken, lagets namn på TV. Quizmaster dömer; fel → laget låst, musiken fortsätter.
2. **Låt + följdfrågor**: låten spelas, alla lag skriver svar (artist/titel/fritextfrågor), quizmaster rättar per svar.
3. **Röda tråden**: serie låtar med gemensamt tema; lag kan gissa tråden när som helst (en gissning per låt), poäng sjunker per spelad låt.
4. **Tidslinje (Hitster-stil)**: varje lag har en tidslinje med startkort. Lagen turas om att placera låten (före/mellan/efter); rätt → kortet läggs till. Bonus för exakt år. Automatisk rättning.
5. **Fortsätt texten**: spelas till paus_ms och pausas automatiskt; lagen skriver fortsättningen; quizmaster dömer.
6. **Årtalsgissning**: alla gissar år; närmast får poäng, exakt ger bonus. Automatisk rättning.
7. **Final med satsning**: lagen satsar del av sina poäng innan sista frågan.

## Power-ups (antal per lag konfigurerbart, standard 1 st var)
- **Joker**: aktiveras innan en runda → dubbla poäng i den rundan.
- **Blockerare**: välj ett lag → det laget kan inte buzza/svara på nästa fråga (visas med effekt på TV:n).
- **50/50**: på fritextfrågor visas två alternativ (ett rätt, ett fel, angivna i editorn eller genererade); i intro: första bokstaven i artist/titel; i tidslinje/årtal: rätt decennium.

## Editor
Skapa quiz → lägg till runda (välj typ) → klistra in spellistlänk → spåren importeras med metadata → per spår: förhandslyssna och sätt start-/paustid, redigera år, lägg till frågor/facit/50-50-alternativ → sortera. Spara, exportera/importera JSON.

## Byggordning
1. **Spike (throwaway-verifiering)**: Spotify-inloggning, lista enheter, spela uri från position, pausa, läsa spellista. Bekräfta att API:t fungerar med nya app-begränsningar.
2. **Kärna**: rum + QR, lag går med, host/screen/team-vyer, socket-state, poäng, återanslutning, SQLite-snapshot. Första gren: Årtalsgissning (enklast end-to-end).
3. **Övriga grenar** i ordning: Intro-buzzer → Låt + följdfrågor → Fortsätt texten → Röda tråden → Tidslinje.
4. **Power-ups + final**.
5. **Editor + JSON-import/export** (+ dokumenterat schema).
6. **Driftsättning på Fly.io** och generalrep.

## Verifiering
- Vitest: enhetstester för spel-logiken i `shared/` (poängräkning, tidslinjeplacering, årtal-närmast, power-up-effekter, satsning, ångra).
- Playwright: e2e med host + 3 lagflikar + screen – gå med via kod, buzz-race, svar, rättning, återanslutning efter omladdning, server-omstart mitt i spelet.
- Manuellt med riktig Spotify: paus vid buzz, start från position, enhetsval.
- **Generalrep** med några riktiga mobiler (4G + wifi) på den driftsatta appen minst en vecka före julafton.
