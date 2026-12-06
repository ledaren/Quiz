# Fas 6 del 5 – Spelprogrammet: TV-studio, ljudeffekter och UX-genomgång

## Varför
Julquizet ska kännas som ett riktigt tv-program hemma på julafton: kul, festligt och med spänning i rätt ögonblick. Familjen tittar på TV:n, svarar i mobilerna och quizmastern leder från sin mobil. I dag fungerar allt, men TV:n är en ganska stillsam grön sida och ljudet är bara musiken. Användaren valde riktning **B, Spelprogrammet** i `docs/superpowers/mockups/tv-forslag.html` och vill ha **riktiga ljudeffekter**. Musiken och effekterna går genom TV:ns högtalare.

## Mål
- **TV:n blir en tv-studio**, enligt mockup B:
  - mörkröd scen med strålkastare;
  - en glödlampsskylt (marquee) för titlar;
  - en nedräkning som lyser;
  - facit där lagen med rätt svar lyser upp;
  - en paus med prispall.
- **Ljudeffekter på TV:n** vid kvällens spänningsögonblick, från riktiga ljudfiler med fri licens.
- **Festliga animationer** som samlas där spänningen finns. Konfetti bara vid vinnaren.
- **Mobilerna** får studions färger och detaljer och förblir lika lätta att svara i.
- **Quizmasterns vy** blir tryggare att leda kvällen i, genom UX-fynden nedan. Den får bara lätt styling.

## Inte mål
- Inga ljudeffekter i mobilerna, bara vibration som i dag. Ljudet kommer från TV:n.
- Ingen ny spelmekanik utöver "Ångra" (H1), som fanns med i den ursprungliga planen men aldrig byggdes.
- Editorn ändras inte.
- Inga nya typsnitt. Rammetto One och Figtree behålls.

## Anti-mål
- **Effekterna får inte dränka musiken eller stöka till spelet.**
  - Inget ljud under en video.
  - Quizmastern kan alltid stänga av effekterna och ändra deras volym.
  - En ljudeffekt som inte laddar får aldrig stoppa något: då blir det tyst.
- **Animationer får inte göra något svårare att läsa.** Rumskod, nedräkning och facit syns tydligt hela tiden. `prefers-reduced-motion` stänger av rörelse men inte ljud.
- **Quizmasterns knappar får inte bli lättare att trycka fel på.** Inget pynt i quizmasterns knapprad.
- Inga brutna rum. All ny spelstatus ska klara `normalizeState` på gamla sparade rum.

## Begränsningar
- **Tid:** generalrepetition runt 17 december och julafton den 24:e.
- **TV-sidan kräver redan ett klick**, "Starta TV-vyn", som låser upp ljudet i webbläsaren. Effekterna använder samma upplåsning.
- **Ljudfilerna laddas ner av Claude först efter användarens ok för varje fil.** Varje fil redovisas med filnamn, källa, storlek och licens.
  - **Licens:** CC0 i första hand. En annan licens som tillåter användning utan krav på attribution, till exempel Mixkit eller Pixabay, används bara om användaren uttryckligen godkänner den.
  - Licens och källa för varje fil skrivs i `client/public/sfx/LICENSES.md`.
- Filerna ska vara korta och små, högst cirka 150 kB styck, och normaliserade till ungefär samma upplevda ljudnivå.

## Tillvägagångssätt (övervägda) – ljud
1. Ljud som skapas i webbläsaren. Inga filer och inga licensfrågor, men det låter som ett retrospel.
2. **Riktiga ljudfiler med fri licens (vald av användaren).** Låter som tv. Kräver nedladdning med ok per fil, licenskoll och nivåjustering.
3. Som 1, med möjlighet att byta mot egna filer. Mer att bygga.

Användaren valde **2**. TV-stilen valdes bland A, B och C i mockups, där B var användarens val.

## Ljudögonblick (TV)
| Ögonblick | Ljud | När |
|---|---|---|
| Ett lag går med i lobbyn | kort "pling" | ett nytt lag dyker upp i `teams` |
| Rundan presenteras | kort jingel, 2–3 s | fasen blir `roundIntro` |
| Någon buzzar | buzzer | `buzzTeamId` sätts |
| Fel svar efter buzz | "bonk" | ett lag läggs till i `lockedOut` |
| Svaren öppnas | kort "swoosh" | fasen blir `answering` |
| Sista 5 sekunderna | tick per sekund | samma sekunder som mobilernas nedräkning |
| Tiden är ute eller svaren stängs | gong eller horn | fasen lämnar `answering` utan facit |
| Facit | trumvirvel, ca 1,5 s, sedan "ta-da" | fasen blir `revealed`; animationen väntar in virveln |
| Power-up används | "zap" eller "whoosh" | `effect` ändras |
| Ställningen i pausen | trumvirvel per lag, applåd vid ledaren | samma takt som avslöjandet från sista plats |
| Vinnaren | fanfar, applåd och konfetti | fasen blir `finished` och ledaren avslöjas |

Det blir ungefär 11 filer.

**Ingen effekt hörs när:**
- en video visas;
- ljudet är avstängt;
- TV-sidan just laddats om mitt i en fas. Ljud spelas bara vid övergångar som TV:n själv ser, aldrig vid första inläsningen.

## TV-vyn (B)
- **Scen:** mörkröd radial bakgrund, svaga strålkastarkäglor som sveper långsamt och en glödlampsram för skylten (se `.b` i mockup-filen).
- **Lobby:**
  - Skylten "JULQUIZ" med lampor som "jagar" runt kanten.
  - Rumskod och QR-kod syns tydligt.
  - Lagen poppar upp som namnskyltar.
- **Rundintro:** skylt med rundans namn, "Runda X av Y" och regeltexten.
- **Spelning:** lysande equalizer, "Låt X av Y".
- **Svar:**
  - Stor lysande nedräkning, som pulserar rött de sista 5 sekunderna.
  - Lagens chips tänds när de svarat.
- **Buzz:** blixt i lagets färg och lagets namn i stort.
- **Facit:**
  - Trumvirveln spelar medan svaret är dolt, sedan vänds svaret fram.
  - Lag med rätt svar lyser i guld och övriga är släckta, som `.rights` i mockupen.
  - Närmast året behåller sin tidslinje, i studiostil.
- **Power-ups:** befintlig `ScreenEffect`, i studiostil.
- **Paus:**
  - Prispall för topp 3, där pallarna växer upp med ledaren sist. Platserna 4 och nedåt visas som en lista under.
  - Pilarna för upp och ner finns kvar.
  - Avslöjandet följer dagens ordning från sista plats.
- **Slut:** prispall, konfetti och "Grattis, …!". Vid delad förstaplats nämns alla vinnarna.
- **Film och video:** filmbilden och videon visas i en "monitorram" på scenen.
- **Fixa:** lagnamnen på tidslinjen i Närmast året ska inte krocka med varandra eller med den gula stapeln. Detta var ett uppskjutet småfel.

## Mobilerna
- Samma scenfärger. Lagets färg syns i sidhuvudet.
- Buzzknappen glöder.
- Vid facit:
  - **rätt:** en kort guldig "Rätt!"-animation och vibration;
  - **fel:** lugn text, ingen negativ effekt.
- Vänteskärmarna visar var man är, till exempel "Låt 3 av 5", och att det snart blir dags att svara, i stället för bara "Lyssna…".

## Quizmastern: UX-fynd att åtgärda
- **H1 Ångra senaste steget.**
  - Ett felaktigt tryck, som "Visa facit" för tidigt, "Nästa låt" eller fel dom, kan inte göras om i dag.
  - Lägg till knappen "Ångra" som återställer spelet till läget före quizmasterns senaste åtgärd. Det gäller ett steg, flera steg är inte ett mål.
  - Lagens egna svar och anslutningar räknas inte som "senaste åtgärd". Bara quizmasterns spelåtgärder och poängjusteringar gör det.
  - Musiken och videon ångras inte: quizmastern trycker "Spela igen" själv.
- **H2** Under pausen visas bara "Fortsätt" och poängjusteringar. Övriga knappar döljs. Detta var ett uppskjutet småfel.
- **H3** "Visa facit direkt" och "Stäng svaren" flyttas bort från huvudknappen, så att de inte kan förväxlas med nästa steg.
- **H4** Spotify-rutan fälls ihop till en rad ("Spelar på: …" och "Byt") när Spotify är kopplat och en enhet är vald.
- **H5** Slutvyn hos quizmastern visar alla vinnare vid delad förstaplats.
- **H6 Ljudreglage:** "Effekter på/av" och en volym med 3–4 steg.
  - Inställningen sparas i spelläget, så att TV:n följer den även efter en omladdning.

## Upp till byggaren
- Exakt hur animationerna ser ut och hur länge de pågår, inom ögonblicken ovan och mockupens stil.
- Vilka konkreta ljudfiler som föreslås, inom licensreglerna ovan. Listan läggs fram för användaren innan något laddas ner.
- Hur "Ångra" lagras. En ögonblicksbild av spelläget före senaste värdåtgärden räcker.
- Hur TV:n upptäcker övergångar, till exempel genom att jämföra föregående och nuvarande `PublicView`.

## Förtydliganden efter granskning (Claudes beslut)
- **Ångra (H1):**
  - Ögonblicksbilden är en hel kopia av spelläget före quizmasterns senaste spelåtgärd: start, spela, öppna, stäng, facit, nästa, dom, poängjustering, paus och power-up-hantering.
  - Vid Ångra behålls lagens anslutningar och nya lag. Allt annat återställs. Svar som kom in efter åtgärden försvinner bara om åtgärden var "Öppna för svar", och då var de ändå svar i ett fönster som ångras.
  - Om det återställda läget är `answering` och svarstiden redan har gått ut, stängs svaren direkt. Quizmastern trycker sedan "Visa facit" igen.
  - Ett steg. Det finns ingen "gör om", och Ångra går inte att ångra.
  - Ljudinställningen (H6) ingår inte i Ångra.
  - Ångra spelar inget ljud.
- **När TV:n spelar ljud:**
  - Bara när spelet går framåt, alltså en övergång till en senare fas eller fler lag, buzzar eller utlåsta lag.
  - Bakåtsteg, till exempel efter Ångra, är tysta.
  - Första vyn efter att sidan laddats eller anslutits igen är alltid tyst.
- **Tidtagning:**
  - Tickandet använder samma `answersClosesAt` och klocka som mobilernas nedräkning. Ingen ny klockjustering behövs.
  - Väntan på trumvirveln vid facit och avslöjandet i pausen sker bara på TV:n.
  - Om TV:n laddas om mitt i ett avslöjande visas slutläget direkt.
  - Under `prefers-reduced-motion` finns ingen väntan, men ljudet spelas ändå.
- **Ljudinställningen:**
  - Lagras i `GameState.sfx = { on: boolean; volume: 1 | 2 | 3 }`. Förval är på, volym 2, och det gäller även gamla rum via `normalizeState`.
  - Ändras med en ny åtgärd, `setSfx`, som bara quizmastern kan göra. Den är tillåten i alla faser, även under pausen.
  - Visas i `PublicView`.
  - Volymen skalar bara effekterna. Musiken sänks inte när effekterna spelar.
- **Video:** så länge `view.video` finns spelas inga effekter, och effekter som missas spelas inte i efterhand. Filmbilden räknas inte som video.
- **Underlag för utseendet:**
  - `docs/superpowers/mockups/tv-forslag.html` gäller. Kopian i repo-roten är skräp.
  - Skärmar som mockupen saknar görs i samma stil: buzz, power-ups, slut, monitorram och mobilerna.
  - Mobilerna stylas om via gemensamma färgvariabler och små ändringar per vy, inte en omgörning per grentyp.
- **H3:** "Visa facit direkt" och "Stäng svaren" flyttas till en egen rad under facit-rutan, åtskild från huvudknappen. Ingen bekräftelsedialog behövs, eftersom Ångra finns.
- **Ljudfilerna:**
  - Ljudhanteringen byggs och testas färdigt innan någon fil finns. En saknad eller trasig fil ger tystnad.
  - Filer återanvänds där det går. Trumvirveln och applåden används både vid facit och i pausen.
  - Upplåsningen sker med samma klick, "Starta TV-vyn".
- **Delad förstaplats:**
  - Lag med samma plats står på samma pallsteg. Nästa steg får nästa platssiffra, till exempel 1, 1, 3.
  - "Grattis" nämner alla vinnarna, och mobilerna och quizmastern visar detsamma.
