# Fas 4 – Quizeditor (design)

Godkänd av användaren 2026-12-05. Bygger på `2026-12-05-julquiz-design.md` (avsnittet Editor) och fas 1–3.

## Varför
Quizmastern bygger i dag quizet för hand i JSON. Editorn ska göra det enkelt att bygga årets quiz från egna Spotify-spellistor: importera låtar, lyssna fram rätt start- och paustid, rätta årtal, skriva frågor och starta quizet direkt. Allt ska vara klart i förväg så att julafton inte kräver något pill.

## Mål / icke-mål / anti-mål
- Mål: sparade quiz på servern, import från spellista eller låtlänk, tider genom att lyssna, alla fält för fas 1–3 (inklusive final, 50/50-alternativ och tråd), validering med begripliga fel, start av rum från ett sparat quiz, export och import av JSON.
- Icke-mål nu: låtsökning på Spotify, dra och släpp, flera samtidiga redigerare, mobiloptimerad editor (den ska fungera men vara gjord för dator).
- Anti-mål: att förlora ett halvfärdigt quiz; att editorn går att nå utan lösenord när appen ligger på nätet; att quizmastern måste koppla Spotify igen på julafton.

## Approaches
- **Editor i samma app, quiz i serverns SQLite (valt).** Den återanvänder Spotify-klienten, databasen och validering. Quizen nås från alla enheter och är redo för Fly.io.
- Lagring i webbläsaren: förkastat av användaren, eftersom quizen då blir bundna till en dator och kan försvinna.
- Separat editorverktyg: förkastat, eftersom det dubblerar Spotify och validering.

## Beslut
Användarens beslut står i fetstil. Resten är mina förslag, som användaren godkänt.

**Åtkomst och lagring**
- **Quiz sparas på servern.**
- Editorn finns på `/editor`. Första besöket sätter ett editorlösenord, som lagras som en scrypt-hash i databasen. Inloggning ger en sessionsnyckel som klienten sparar.
- Inloggningen är begränsad till 10 försök per minut.
- Utkast får vara ogiltiga och sparas automatiskt. Editorn listar alla problem med plats ("Runda 2, låt 3: …").
- "Starta quiz" kräver ett giltigt quiz.
- Två flikar som sparar samma quiz krockar inte tyst: en sparning mot en gammal version nekas och användaren uppmanas ladda om.

**Spotify**
- En gemensam Spotify-koppling, som görs en gång från editorn på datorn.
- Rum utan egen koppling använder den gemensamma. Kopplingen per rum finns kvar som reserv.

**Låtar**
- Import från spellistlänk (alla sidor, även över 100 låtar) eller låtlänk.
- Titel och artist hämtas från Spotify. Året är albumets utgivningsår och kan rättas. Albumnamnet visas som ledtråd för samlingsskivor.
- **Tider sätts genom att lyssna:** "Spela" spelar låten på vald enhet. "Starta här" och "Pausa här" läser av aktuell position, som också kan skrivas som m:ss.
- Ordning ändras med upp/ner-knappar.

**Gränssnitt och export**
- **Editorn är gjord för dator:** rundor och låtar till vänster, detaljer till höger.
- Export laddar ned JSON. Import av JSON skapar ett nytt sparat quiz.

## Lämnat åt byggaren
Layout och detaljutseende inom temat från fas 1–3.
