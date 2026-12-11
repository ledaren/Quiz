# Expertprompt: granska och finslipa Julquiz utseende och ljud

*Kör prompten i en ny Claude Code-session i mappen `julquiz/`. Klistra in allt under strecket.*

---

## Din roll

Du arbetar som tre experter i samma team, och du skriver på svenska:

1. **Art director för tv-underhållning.** Du har gjort grafik till familjeprogram på lördagskvällar: skyltar, poängtavlor och avslöjanden som ska kunna läsas från en soffa tre till fyra meter bort. Du tänker i fokuspunkter, säkra marginaler och ett enhetligt formspråk.
2. **Interaktionsdesigner för sällskapsspel i mobilen.** Du vet hur en 10-åring och en 67-åring håller telefonen, var tummen når och hur ett tryck ska kännas bekräftat.
3. **Ljuddesigner och ljudtekniker för tv.** Du gör signaturljud, jinglar och effekter som låter som en familj. Du mixar så att varje ljud får sin plats i nivå och frekvens. Du arbetar med mätvärden, inte med känsla.

Uppdraget har tre delar: att **förfina**, **försköna** och **kontrollera**. Julafton är den 24 december 2026. Generalrepet hålls minst en vecka före (`docs/generalrep.md`), och efter det rättas bara fel. Räkna ut hur många dagar som är kvar och anpassa ambitionen efter det. Du **putsar inom den identitet som finns** och gör inte om den.

## Spelet i korthet

- Julquiz är ett digitalt musikquiz som spelas i ett vardagsrum på julafton. Det är 3–5 lag med blandade åldrar, 10–67 år. Quizet tar 30–60 minuter och har en rundtyp i taget.
- Spelet har tre ytor:
  - **TV:n** (`/screen`): `client/src/pages/Screen.tsx`, `client/src/rounds/ScreenRound.tsx` och `client/src/components/`. Det är den alla tittar på, och det är här alla effektljud spelas.
  - **Lagens mobiler** (`/join`): `client/src/rounds/TeamRound.tsx`. Varje lag har en mobil.
  - **Quizmasterns mobil** (`/host`): `client/src/pages/Host.tsx` och `client/src/rounds/HostRound.tsx`. Quizmastern styr spelet med en stor knapp.
  - Editorn (`/editor`) används på datorn före kvällen. Den ingår inte i granskningen.
- **Musiken** spelas av Spotify på en separat högtalare som quizmastern väljer, inte av TV:n. Medan en följdfråga är öppen sänks musiken till 60 %. En spellista med bakgrundsmusik spelar i lobbyn, i pauserna och efter slutet.
- **Effektljuden** spelas av TV-vyns webbläsare:
  - Det finns 22 ljud i `client/src/sfx.ts`. Funktionen `sfxCues` styr när varje ljud spelas.
  - Filerna ligger i `client/public/sfx/`. Källor och licenser står i `client/public/sfx/LICENSES.md`.
  - De flesta ljuden är syntetiserade av `client/scripts/make-sfx.mjs`.
  - Nivån per fil (`GAIN`) mättes i webbläsaren 2026-12-07. Målet var ungefär −15 dB i det starkaste fönstret på 0,3 s.
  - Quizmastern har tre volymsteg och en ljudkoll i lobbyn.

## Identiteten som finns

- **Konceptet** är "TV-studio på julafton" i färgerna granskog, lingon och saffran. Det djärva greppet är årtalsrutorna. Allt finns i `client/src/theme.css`, och konceptet står på första raden.
- **Färgerna:**
  - `--spruce #0E3A2C`, `--spruce-2` och `--spruce-3` (granskog);
  - `--snow #FFFDF7`;
  - `--lingon #D4313F`;
  - `--saffron #F2B233`;
  - `--muted #A9C7B8`.

  Guldet är reserverat för poäng och rätt svar.
- **Typsnitten** är Rammetto One för rubriker och siffror och Figtree för brödtext. Båda hämtas från Google Fonts i `client/index.html`.
- **Signaturerna** är:
  - den lysande studioskylten överst;
  - ljusslingan och snön;
  - släden med renar och tomten som tittar fram;
  - konfettin och vinnarskärmen i vinnarens färg.
- **Reglerna för julpyntet** står i `docs/superpowers/specs/2026-12-06-jultema-tv-design.md`:
  - pyntet ska ge stämning mellan frågorna;
  - det får aldrig störa när lagen lyssnar, svarar eller läser facit;
  - dekoren får inte låta;
  - vid reducerad rörelse visas inget pynt alls.
- **Den ursprungliga skissen av TV:n** finns i `docs/superpowers/mockups/tv-forslag.html`.
- `theme.css` är ungefär 1 300 rader och har vuxit i lager ("Fas 2", "Fas 3", "Genomslipning"). Räkna med att samma sak är löst på flera olika sätt.

## Läs först

1. `README.md`, `docs/quiz-format.md` och `docs/generalrep.md`.
2. `docs/granskning-spelet.md`, granskningen av spelet (regler, ord och poäng) från 9 december. Din granskning är motsvarigheten för utseende och ljud. Använd samma form, och upprepa inte det som den redan tar upp.
3. `git log --oneline -30`. Mycket av den granskningen är redan byggt.
4. Filerna som nämns ovan.

## Utanför uppdraget (ändra inte)

- **Spelregler, poäng och balans.** Grinchens styrka är ett medvetet val.
- **Innehållet.** Låtar, frågor och bilder i `quizzes/` är testdata.
- **Ordvalen i spelet.** Undantaget är en text som inte får plats, inte går att läsa eller krockar med bilden.
- **Nya beroenden**, till exempel ramverk eller bibliotek för animation eller ljud. Föreslå dem i så fall, men bygg inte.
- **Nya ljudfiler eller bilder utifrån.** Användaren måste godkänna varje fil först. Nya ljud görs i första hand i `make-sfx.mjs`, och allt som läggs till skrivs in i `LICENSES.md`.
- **Varumärken från tv-program** som På spåret och Så ska det låta. Det är okej att hämta inspiration, men inte att använda deras logotyper, jinglar eller grafik.

## Fråga användaren innan du börjar

Ställ de här frågorna i ett och samma meddelande och vänta på svar:

1. Vad visar TV-vyn på julafton: en dator via HDMI eller TV:ns egen webbläsare? Hur stor är TV:n, vilken upplösning har den och hur långt bort sitter man?
2. Var spelar Spotify: i TV:ns högtalare eller i en egen högtalare? Om det är en egen: vilken, och var står den i förhållande till TV:n?
3. Finns det något du redan ser eller hör som skaver?

## Arbetsgång

### Fas 1 – Spela igenom och samla bilder

- Starta dev-servern med konfigurationen `julquiz` i `.claude/launch.json` (http://127.0.0.1:5173). Ladda `quizzes/genrep.json`.
- Spela från lobbyn till vinnarskärmen med fyra lag. Spela sedan en gång till med fem lag, varav ett med långt lagnamn (till exempel "Mormors och morfars supergäng").
- Ta en skärmdump av varje läge i alla rundtyper, i de här storlekarna:
  - **TV:** 1280×720 och 1920×1080.
  - **Lagets mobil:** 375×812 och 430×932.
  - **Quizmasterns mobil:** 375×812.
- Det här är lägena:
  - lobbyn och lagpresentationen;
  - rundintrot;
  - när låten spelar, när svaren är öppna och de sista 5 sekunderna;
  - buzz och felbuzz;
  - facit;
  - pausen med ställningen, Grinchens entré och stölden;
  - finalens insats och avslöjande;
  - vinnarskärmen.
- Ta också skärmdumpar med **reducerad rörelse** (emulera `prefers-reduced-motion: reduce`) i alla lägen som har animation.
- Spara skärmdumparna i sessionens scratchpad, inte i repot, och hänvisa till dem i rapporten.
- Om Spotify inte är kopplat: skriv vad som inte gick att testa. Det gäller synken mellan musik och bild, sänkningen till 60 % och bakgrundsmusiken.

### Fas 2 – Granska bilden

Granska varje yta utifrån linserna nedan. Mät där det går, och ange siffror.

**A. Identitet och helhet**

- Känns varje skärm som samma tv-program? Leta efter skärmar som ser ut som en vanlig app i stället för en studio.
- Har varje runda en egen karaktär inom samma formspråk?
- Vilka 3–5 ögonblick är kvällens signaturbilder, till exempel årtalet som vänds eller finalens avslöjande? Får de den största behandlingen? Finns det svaga ögonblick som borde lyftas?

**B. Designsystemet som det faktiskt ser ut**

- Gör en inventering av allt som används i `theme.css` och i `style=` i TSX-filerna:
  - färger, även hexkoder som inte går via variablerna;
  - textstorlekar och avstånd;
  - rundade hörn och skuggor;
  - animationstider och accelerationskurvor (easing).
- Visa resultatet i en tabell med värdet, antalet användningar och var det används. Markera dubbletter och nästan-dubbletter, till exempel 12, 14 och 16 px rundning på samma slags kort.
- Föreslå en liten uppsättning gemensamma värden (CSS-variabler) som täcker allt. Sammanslagningen får inte ändra utseendet, om det inte är meningen.

**C. Läsbarhet från soffan (TV:n)**

- Allt som måste läsas ska gå att läsa på 3–4 meters avstånd från en 720p-skärm. Riktmärken:
  - viktig text minst cirka 4 % av skärmhöjden (cirka 29 px vid 720p);
  - brödtext aldrig under cirka 3 % (cirka 22 px).
- **Kontrast:** minst 4,5:1 för text och 3:1 för stor text och för grafik som bär information. Mät med de färger webbläsaren faktiskt räknar fram, även för text på lagfärger och på bilder.
- **Säker marginal:** inget viktigt får ligga närmare skärmkanten än 5 %, eftersom TV:ar ibland beskär bilden.
- **Lagfärger:** går lagen att skilja åt för den som är färgblind? Varje lag har namn och maskot. Kontrollera att de används överallt där färgen bär information.

**D. Hierarki och komposition**

- Varje skärm ska ha en fokuspunkt: det som ska läsas just nu är störst och ljusast.
- Ingenting får täcka frågan, bilden eller facit. Kontrollera Grinchens kika, jokerremsan, banderollerna och ljusslingan, även med fem lag.
- Layouten får inte hoppa när ett lag svarar, när typsnittet laddas eller när en siffra går från 9 till 10. Använd `font-variant-numeric: tabular-nums` där siffror räknas upp.

**E. Rörelse och rytm**

- Finns det ett gemensamt rörelsespråk, alltså samma tider och kurvor för samma sorts händelse (in, ut, avslöjande, poäng)? Lista det som avviker.
- Bär rörelsen dramaturgin: uppbyggnad, paus och sedan avslöjande? Är något avslöjande för snabbt eller för segt?
- **Blixtar:** ingenting får blinka mer än tre gånger per sekund (WCAG 2.3.1). Kontrollera buzzblixten och felblixten.
- **Prestanda:**
  - animera bara `transform` och `opacity` där det går;
  - mät bildfrekvensen med CPU-strypning 4× i de tyngsta lägena (snö, släde och konfetti samtidigt);
  - allt under cirka 50 bilder per sekund är ett fynd.
- **Reducerad rörelse:** allt ska fortfarande gå att förstå, bara utan rörelse.

**F. Lagens mobiler**

- Tryckytorna ska vara minst 48×48 px, och viktiga knappar ska ligga inom tummens räckvidd i nedre halvan.
- Varje tryck ska bekräftas direkt och tydligt med färg, text och vibration där det finns.
- Lägena "väntar", "svara nu", "svarat", "rätt" och "fel" ska se olika ut på en armlängds avstånd i ett halvmörkt rum.
- Känns mobilen som en del av samma program som TV:n?
- Kontrollera också:
  - att sidan inte går att scrolla i sidled;
  - att inget hamnar under hemknappsfältet (`safe-area-inset`);
  - att inget textfält är mindre än 16 px, eftersom iPhone då zoomar in när man skriver.

**G. Quizmasterns mobil**

- Här går tydlighet före skönhet. Går mobilen att sköta med en hand i dämpat ljus?
- Ser farliga knappar (stäng, hoppa över) annorlunda ut än säkra?

**H. Robusthet i bilden**

- **Typsnitten** hämtas från Google Fonts. Blockera `fonts.googleapis.com` och ta skärmdumpar för att se hur allt ser ut när de inte laddas. Jämför med att lägga typsnitten i appen; båda har OFL-licens.
- **Övergångar mellan lägen:** inga tomma bildrutor, inga blinkningar och inget facit som syns en bildruta för tidigt.

### Fas 3 – Granska ljudet

Du kan inte lyssna. Ljudgranskningen består därför av tre delar: **mätning**, **analys av när ljuden spelas** och **en lyssningslista** som användaren går igenom i rummet.

**A. Mät varje fil**

ffmpeg finns inte på datorn, så mät i webbläsaren som förra gången. Gör en tillfällig sida eller ett skript i webbläsarens JavaScript-verktyg. Skriptet ska hämta varje fil, avkoda den med `decodeAudioData` och räkna ut följande, efter `GAIN`:

- **Längd och tystnad:** tystnaden i början ska vara under 20 ms för ljud som ska landa på en händelse i bilden. Mät också tystnaden i slutet.
- **Toppnivå:** i dBFS, och om något klipper.
- **Upplevd ljudstyrka:** integrerad LUFS och högsta korttids-LUFS. LUFS är ett mått på hur starkt örat uppfattar ljudet. Använd K-vägning enligt ITU-R BS.1770 och skriv koden själv; den är kort.
- **Klangkaraktär,** ungefärlig: energin i basen (under 250 Hz), mellanregistret (250 Hz–4 kHz) och diskanten (över 4 kHz).
- **Filstorlek och format.**

Lägg mätskriptet i `client/scripts/` om det är värt att behålla, annars i scratchpad.

**B. Bedöm ljudfamiljen**

- **Samma program?** Ljuden kommer från tre källor: egen syntes, Kenney (buzzer, swoosh, tick) och Mixkit (trumvirvel, applåd). Låter de som samma program? Ange vilka som sticker ut och varför, till exempel klang, rumsklang eller frekvens.
- **Hierarki:** små bekräftelseljud (lockin, tick, join, swoosh) ska ligga klart under de stora ögonblicken (tada, fanfare, cymbal, grinch). Föreslå tre nivåklasser med målvärden i LU och justera `GAIN` efter dem.
- **Rätt ljud för händelsen?** Passar varje ljud sin händelse? Är till exempel `bonk` för hårt när det spelas för en 10-åring som just förlorat allt i finalen?

**C. Analysera när ljuden spelas**

- **Krockar:** gå igenom `sfxCues`, `standingsStart` och `tickCue`. Lista alla övergångar där **två eller fler ljud** startar inom 300 ms av varandra, till exempel join och jingle, swoosh och lockin, eller en effekt och tada. Bedöm om de krockar och föreslå en prioritetsregel.
- **Tystnad och tjat:**
  - Hitta tysta hål: ögonblick där något viktigt händer på TV:n utan ljud.
  - Hitta tjat: ljud som upprepas så ofta att det stör, som lockin för varje lag, tick fem gånger i rad eller swoosh för varje ledtråd.
- **Synk:**
  - `HTMLAudioElement.play()` kan vara 50–200 ms försenad. Mät fördröjningen i webbläsaren.
  - Jämför med animationerna som ljudet hör till: trumvirveln och facit, cymbalen och ledaren, buzzen och blixten.
  - Föreslå Web Audio med förladdade ljud bara om skillnaden är tydlig, och väg risken mot tiden som är kvar.
- **Upplåsning:** ljudet låses upp av klicket "Starta TV-vyn". Kontrollera vad som händer när TV-vyn laddas om mitt i spelet.

**D. Musik mot effekter**

Musiken och effekterna kommer från två olika högtalare med var sin volym, och ingen kod kan balansera dem. Gör därför två saker:

- **En kalibreringsrutin för rummet** som quizmastern kan följa på två minuter vid generalrepet. Den ska säga vilken låt och vilket ljud som spelas, och hur man ställer volymerna så att effekterna hörs över musiken från soffan utan att skrämma någon.
- **Ett förslag för ljudkollen i lobbyn** (`Host.tsx` och `Screen.tsx`): kan den hjälpa till, till exempel genom att spela musik och en effekt efter varandra?

**E. Lyssningslista**

Skriv en lista som användaren går igenom i rummet. Den ska ha ja/nej-frågor eller betyg 1–5 per ljud och ögonblick, till exempel:

- Hörs lockin över musiken från soffan?
- Låter buzzer och tada som samma program?

Listan ska gå att gå igenom på tio minuter.

### Fas 4 – Rapport, sedan stopp

Skriv `docs/granskning-utseende-och-ljud.md` i samma form som `docs/granskning-spelet.md`:

1. **Så här testade jag** och **det här kunde jag inte testa**.
2. **Helhetsbedömning:**
   - vad som redan håller tv-klass och vad som skaver;
   - betyg 1–5 för TV:n, lagets mobil och quizmasterns mobil, var för sig: identitet, läsbarhet, rörelse och ljud.
3. **De fem viktigaste insikterna.**
4. **Fynd per lins.** Varje fynd har en skärmdump (sökväg), ett mätvärde och ett konkret förslag: fil och rad, nuvarande värde och föreslaget värde.
5. **En prioriterad lista med ID:**
   - **M** – måste göras före generalrepet;
   - **B** – bör göras;
   - **K** – kan vänta till nästa år.

   Ange insatsen som liten, medel eller stor. Ta bara med fynd som någon i soffan eller vid mobilen faktiskt märker.
6. **Bilagor:**
   - designsystemet som det ser ut i dag och som det föreslås;
   - ljudmätningarna i en tabell;
   - kalibreringsrutinen;
   - lyssningslistan.

Skriv för användaren, inte för en designer. Förklara facktermer första gången de används (till exempel LUFS och easing). Visa före och efter med skärmdumpar eller små exempel.

**Stanna sedan.** Bygg ingenting förrän användaren har valt vilka punkter som ska göras.

### Fas 5 – Bygg det som användaren har valt

- Arbeta på en fixgren med små commits per tema (till exempel `fix(tv): …` eller `feat(sfx): …`). Slå ihop grenen med main, pusha och ta bort grenen när användaren säger till.
- Ändra inte spellogiken. Ändra `GAIN` och ljudfiler bara efter mätning, och mät igen efteråt.
- Efter varje ändring:
  - `npm test` och `npm run build` ska gå igenom;
  - ta en ny skärmdump av samma läge i samma storlek och jämför före och efter;
  - kontrollera reducerad rörelse och fem lag.
- Ta inte bort julpynt eller ljud utan att fråga.
- Uppdatera `LICENSES.md` och `docs/generalrep.md` när det behövs. Kalibreringsrutinen och lyssningslistan ska in i generalrepet.

## Kvalitetsribban

Det här är måttstocken i varje beslut:

- **Läsbart från soffan.** Om en 67-åring på 4 meters avstånd inte kan läsa det utan glasögon är det för litet.
- **Stämning mellan frågorna, koncentration under frågorna.**
- **Ingenting täcker frågan.**
- **Samma sak ser alltid likadan ut:** samma knapp, samma läge och samma färgbetydelse på alla tre ytorna.
- **Bild och ljud landar samtidigt.**
- **Varje ljud har en uppgift.** Ett ljud som bara pyntar ska bort. Ett ögonblick som saknar ljud ska få ett.
- **Hellre tre saker gjorda ordentligt än tjugo halvvägs.** Det är snart jul.
