# Granskning av utseende och ljud

*Granskad 2026-12-11 med tre par ögon och öron: art director för tv-grafik, interaktionsdesigner för mobila sällskapsspel och ljuddesigner för tv. Det här är en granskning av hur Julquiz ser ut och låter, inom den identitet spelet redan har, inte ett förslag på ny design.*

**Så här testade jag.** Jag spelade `quizzes/genrep.json` från lobby till vinnarskärm två gånger med ett skript. Lagen var robotar, och skärmarna var riktiga webbläsarfönster (Chrome).

- **Omgång A, fyra lag:** Tomtarna, Renarna, Mormors gäng och Kusinerna.
  - TV i 1280×720 och 1920×1080;
  - TV utan webbtypsnitt, alltså som om Google Fonts inte går att nå;
  - lagmobiler i 375×812 (Tomtarna) och 430×932 (Mormors gäng);
  - quizmasterns mobil i 375×812.
- **Omgång B, fem lag**, där ett lag heter *Mormors och morfars gäng* (24 tecken, den längsta tillåtna längden):
  - TV i 720p;
  - TV i 720p med *reducerad rörelse*, som när någon har stängt av animationer i sin enhet;
  - TV i 720p *som en äldre TV-webbläsare*: reglerna som kräver `color-mix()`, `:has()` och `subgrid` togs bort;
  - båda mobilerna, quizmastern och Grinchens egen mobil.

I varje läge tog jag skärmdumpar och mätte:

- textstorleken som den faktiskt blir på skärmen, i procent av höjden;
- kontrasten mot den riktiga bakgrunden, mätt i pixlar;
- avståndet till skärmkanten;
- dekor som täcker text;
- layoutskiften;
- tryckytor;
- textfält;
- sidledsscroll.

Alla 22 ljudfiler mättes i webbläsaren:

- tystnad före och efter;
- toppnivå;
- upplevd ljudstyrka i LUFS (förklaras i avsnitt 3);
- fördelningen bas, mellanregister och diskant;
- samma mätning genom ett filter som liknar tunna TV-högtalare.

Varje ljud som spelades under kvällen loggades med tid: 255 ljud i omgång A och 283 i omgång B. Det gav underlag för krockar, tysta hål och upprepning. Lagfärgerna kördes genom en simulering av färgblindhet.

Skärmdumparna (965 st) och mätfilerna ligger i sessionens tillfälliga mapp, inte i repot:

- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\`
- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\B\`
- översiktsark: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\sheets\`

Mappen kan rensas vid omstart av datorn.

**Det här kunde jag inte testa:**

- *Den riktiga TV:n.* Det gäller webbläsarens version, om typsnitten laddas, hur mjukt animationerna går och om volymstegen fungerar. Det är den största enskilda osäkerheten i hela utseendet, se insikt 1 och M1.
- *Hur ljudet låter i rummet.* Jag har simulerat TV-högtalare (inget under 150 Hz), men inte rummets akustik eller pratnivån.
- *Spotify:*
  - synken mellan musik och effekter;
  - att musiken sänks till 60 % när en fråga öppnas;
  - bakgrundsmusiken;
  - balansen mellan din bärbara högtalare och TV:ns högtalare.
- *Riktiga mobiler.* De var emulerade i Chrome. Iphones notch, Safaris verktygsfält och vibration är otestade.
- *Bildfrekvens på TV:n.* Skrivbords-Chrome håller 120 bilder/s även med processorn strypt sex gånger, eftersom animationerna körs på grafikkortet. Det säger inget om en TV-processor.

Låtar, frågor och bilder är testdata och bedöms inte här. Spelregler, poäng och Grinchens styrka ingår inte heller.

---

## 1. Helhetsbedömning

**Julquiz har redan en egen tv-look, och den håller hela kvällen.**

- Den vinröda scenen, glödlampsskylten och Rammetto-rubrikerna känns som en julshow, inte som en webbsida.
- Grinchen får en egen grön värld som bryter av scenen på rätt sätt.
- Årtalsrutorna och vinnarskärmen är kvällens snyggaste bilder.
- Mobilerna är stora och tydliga. BUZZ-knappen täcker halva skärmen, och varje läge har en egen färg och rubrik.
- Reducerad rörelse fungerar genomgående: entréer blir stillbilder, och väntan före facit hoppas över.
- Utan typsnitt och utan moderna CSS-funktioner faller sidan tillbaka snällt. Inget går sönder, det blir bara lite plattare.

Det som skaver är fem saker, och alla syns eller hörs från soffan:

1. **Facit krymper när det blir trångt.** TV:n krymper hela sidan för att allt ska få plats. I Steg-intro, Tomtesäcken och Vart är vi på väg? blir texten 11–17 px på en 720p-skärm. Med fem lag klipps sista raden i resans facit.
2. **Ljudet är utjämnat i fel mått.** Det vanligaste facit-ljudet (cymbal + ta-da) är kvällens starkaste ljud, starkare än vinnarfanfaren. Trumvirveln under ställningen slår sitt slag 2,6 sekunder innan ledaren visas.
3. **Släden flyger över rubriken** i nio av tio rundintron, precis när rummet läser ”Runda 3 av 10”.
4. **Quizmasterns domarknappar är små** (31 px höga), och den stora knappen längst ner byter betydelse till ”Fel” när ett lag buzzar.
5. **Den riktiga TV:n är otestad.** Webbläsaren kan sakna det som ger lagfärgerna deras glöd, och utan fokus på startknappen kan den vara svår att starta med fjärrkontrollen.

### Betyg i korthet

Skala 1–5. Ljud finns bara på TV:n; mobilerna vibrerar.

| Yta | Identitet | Läsbarhet | Rörelse | Ljud | Kommentar |
|---|---|---|---|---|---|
| TV | **5** | 3 | 4 | 3 | Stark look. Facitlistorna blir för små, och släden kör över rubriken. Ljudnivåerna står i fel ordning. |
| Lagmobil | 4 | 4 | **5** | – | Stora, tydliga lägen. Några tryckytor är för låga (Tidslinjen, finalinsatsen), och valt ”Stanna” blir rött. |
| Quizmastermobil | 4 | 3 | **5** | – | En stor knapp fungerar, men domarknapparna är små och lagnamn bryts mitt i ordet. |

### De fem viktigaste insikterna

1. **Den största risken är TV:ns egen webbläsare, och den går att ta bort på en kvart i helgen.**

   TV-webbläsare ligger ofta flera år efter vanliga Chrome. Utseendet bygger på funktioner som kom i Chrome 105–111: `color-mix()` ger lagfärgernas glöd och tonade chips, och `:has()` styr facitradernas layout. JavaScript-koden kräver ungefär Chrome 85.

   Testet i omgång B visar att sidan klarar sig om CSS-funktionerna saknas:
   - chipsen blir mörka med färgad ram;
   - ”har svarat” syns bara som en bock.

   Om JavaScript-koden däremot är för ny för TV:n blir sidan tom. Det går inte att veta utan att öppna adressen på TV:n (se M1 och checklistan i bilaga C).

2. **Det är layouten som gör facit litet, inte textstorleken.**

   TV-vyn krymper scenen med CSS `zoom` tills allt får plats, ner till hälften. Facitlistorna har en rad per lag och ofta två rader text per lag, så med fem lag krymper scenen till:
   - 0,58 i Steg-intro;
   - 0,64 i Tomtesäcken;
   - 0,5 i Vart är vi på väg?, där den femte raden ändå klipps.

   Två spalter i stället för en halverar höjden och låter texten växa igen (M2, M3).

3. **Ljuden är utjämnade i rå signalnivå, inte i upplevd ljudstyrka.**

   När GAIN sattes den 7 december gjordes alla ljud lika starka mätt som RMS. Örat hör annorlunda (K-vägning), och tunna TV-högtalare tappar basen. Därför:
   - blir de basiga ljuden ”ingen kunde”, Grinchen och förebudet 3–5 LU svagare än tänkt;
   - blir cymbal + ta-da, som går ihop vid varje facit (cirka 20 gånger per kväll), kvällens starkaste ögonblick, starkare än vinnarfanfaren.

   Några GAIN-värden räcker för att vända på det (M5).

4. **Ett ljudslag och en släde kommer på fel ställe.**
   - Trumvirvelfilen har ett eget avslutande slag efter 3 sekunder. Under ställningen loopar virveln, så slaget kommer medan lag tre visas, följt av 2,5 sekunder tyst avklingning precis före ledaren (M4).
   - Släden startar 3 sekunder efter att rundintrot visats och flyger då rakt genom ”Runda N av 10” i samma saffransgula färg som texten (B1).

5. **Quizmasterns mobil behöver större mål där det kostar poäng att missa.**
   - Rätt, Halv och Fel är 43–53 × 31 px.
   - ± poäng är 36 × 36 px och ligger tätt.
   - När ett lag buzzar blir den stora röda knappen längst ner, där tummen tryckt ”Nästa” hela kvällen, plötsligt **Fel** (M6, B3).

---

## 2. Utseende, lins för lins

Siffrorna gäller 1280×720 om inget annat sägs. 3 % av höjden är 22 px och 4 % är 29 px. Det är riktmärkena för brödtext och viktig text på en TV som ses från soffan.

### A. Identitet

**Det som bär:**

- vinröd scen med strålkastarkäglor;
- glödlampsskylten med blinkande ram, ungefär en gång per sekund;
- Rammetto One för rubriker och siffror, Figtree för text;
- saffran som accent, och Grinchen i egen grön värld.

Alla tio rundintron, ställningen och vinnarskärmen talar samma språk. Det är ett tydligt format.

**Det som drar åt olika håll:**

- *Granskogsgröna paneler på den vinröda scenen.* Följande behöll den gröna färgen från tiden innan TV:n blev vinröd:
  - presentationens lagkort (`.present-row li`);
  - Tidslinjens lagkolumner;
  - följdfrågornas sammanfattning (`.mc-summary`);
  - namnskyltarna på pallen.

  Facitlistorna har redan bytt till mörka paneler med lagfärgad kant (`.screen .guesses li`, theme.css:509), och det ser mer ut som en studio. Förslag: samma mörka panel överallt på TV:n (K1).

  Bilder:
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\004-present-done__tv720.png`
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\071-r8-reveal-2__tv720.png`
- *Svarsrutorna i Tomtesäcken och Låt + följdfrågor* (röd triangel, blå romb, gul cirkel, grön kvadrat) är samma kombination som ett känt frågesportspel. Formerna är bra för färgblinda. Det är inget problem för ett familjequiz, bara värt att veta. Den blå (#2F6FB5) är den enda färgen på TV:n som inte finns i paletten.
- *Mobilernas webbläsarfärg* (`theme-color` #0E3A2C, grön) ligger ovanför vinröda lagsidor. Det märks knappt, så jag tar inte upp det i listan.

### B. Designsystemet

Inventeringen av `theme.css` visar:

| Del | Antal i dag | Exempel |
|---|---|---|
| Färger | 59 olika hex och 65 rgb/rgba | fyra nästan lika gröna: #2E8B57, #7FD6A0, #9BE39B, #9FE0B5; fyra rosa: #FFB3AA, #FF9AA2, #FFD7D2, #FF9AAE |
| Mörkt bläck | samma färg rgba(11,2,4,…) med 6 olika genomskinligheter | .45, .5, .55, .6, .75, .85 |
| Hörnradier | 13 olika | 10px (15 st), 12px, 14px, 16px, 1rem, 0,8–1,4vw, 99px (11 st) och 999px (6 st) |
| Textstorlekar | 111 olika värden | – |
| Rörelsekurvor (easing) | 16 olika | ease-out 30 st, ease-in-out 26 st, studs (.2,.8,.3,1.4) 9 st och (.2,1.4,.4,1) 6 st |
| Tider | 37 olika | .5s 23 st, .6s 10 st, .8s 9 st, .35s 8 st |

*Easing* betyder hur en rörelse accelererar och bromsar: mjukt in och ut, eller med en liten studs i slutet. Ingen gäst märker att det finns 16 kurvor, men det gör nästa ändring svårare. Ett föreslaget system med 8 färgvariabler, 3 radier, 3 kurvor och 4 tider finns i bilaga A. Det är städning, inte något som syns, och står därför inte i prioritetslistan.

### C. Läsbarhet

**C1 – Facitlistorna blir för små när scenen krymps** (M2, M3).

| Läge | Zoom 4 lag / 5 lag | Minsta text | Median |
|---|---|---|---|
| Steg-intro, facit | 0,67 / **0,58** | 12,8 / **11,1** px | 16,6 / **14,4** px |
| Tomtesäcken, efter frågan | 0,67 / 0,64 | 12,3 / **11,8** px (”Funderar…”, ”Sprack – 1 p förlorade”) | 20 px |
| Vart är vi på väg?, facit | **0,5 / 0,5, sista raden klipps** | 6,7 px (vägskyltarna) | 15,4 px |
| Närmast året, facit | 0,94 / 0,89 | 14,6 px (årtalen på axeln) | 16–17 px |
| Gissa filmen, facit | 0,85 / 0,78 | 17,6 px | 19 px |
| Låt + följdfrågor, facit | 0,86 / 0,86 | 17,6 px | 19 px |

Lagnamnen i facitraderna blir 15 px (2,1 % av höjden) och ”efter 1 s” 12,8 px (1,8 %). På en 55-tumsskärm från tre meter är det text man kisar på. Det är just de raderna som svarar på ”vad svarade vi?”.

Bilder:
- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\047-r4-reveal__tv720.png`
- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\B\047-r4-reveal__tv720.png`
- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\B\080-r9-reveal__tv720.png`
- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\026-r3-q2-reveal__tv720.png`

**C2 – Mindre texter som är viktiga i stunden** (B5):

- *Grinchens regler* i första pausen är 19 px (2,7 %). Grinchens regelrutor är `font: 1.5vw` (theme.css:996). Quizmastern läser reglerna högt, men 67-åringen vill kunna läsa själv.

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\037-g1-rules__tv720.png`
- *”Grinchen gömmer sig bland Kusi…”* i rubrikraden klipps med tre punkter. `.grinch-peek-text` har `max-width: 26vw; white-space: nowrap; text-overflow: ellipsis` (theme.css:1069–1073). Själva poängen, *vilka* som är misstänkta, försvinner.

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\070-r8-answering__tv720.png`
- *Rundnamnet i rubrikraden* (`.stage-round`, ”RUNDA 2 AV 10”) är 20 px (2,8 %). Det ligger strax under gränsen och räcker för en etikett som man inte behöver läsa varje gång.

**C3 – Kontrast.** Nästan all text ligger över 4,5:1, ofta över 10:1. Saffran mot scenen är 10,4:1 och den gröngrå mot scenen 10,8:1. Två undantag märks:

- *Vit text på den gula svarsrutan* (#C98E12) har **2,8:1**. Kravet för stor fet text är 3:1, och de andra rutorna har 4,2–5,2. Rutan ”Dansare” eller ”Mexiko” är den som är svårast att läsa (B2).

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\024-r3-q1-answering__tv720.png`
- *”Och vinnaren är”* mot den orange glöden har 2,96:1. Det är stor text som ändå syns, så det lämnas som det är.

**C4 – Säkerhetsmarginal.** Rubrikraden ligger 3vw från kanten: 38 px vid 1280, 58 px vid 1920. Tv-riktmärket är 5 % (64/96 px), för att inget ska hamna utanför bild om TV:n zoomar in kanten (overscan). TV-webbläsare brukar inte göra det. Kontrollera att hela rubrikraden syns när du testar TV:n (bilaga C) innan något ändras.

**C5 – Utan webbtypsnitt** faller rubrikerna tillbaka till Georgia, en tunn serif. ”Genrepet”, ”Introtävlingen” och Grinchens namnskylt tappar hela tyngden. Det händer om TV:n inte når Google Fonts eller om nätet är segt. Förslag (B6):

- en tung reserv som liknar Rammetto mer: `--display: 'Rammetto One', 'Arial Black', 'Arial Rounded MT Bold', sans-serif` (theme.css:11);
- eventuellt typsnitten som egna filer i projektet. Båda är OFL-licensierade. Det kräver ditt godkännande och en rad i LICENSES.md.

Bilder:
- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\001-lobby__tvNoFont.png`
- `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\037-g1-rules__tvNoFont.png`

**C6 – Siffror i Rammetto One.**

- *Nollan* är så fet att det lilla hålet försvinner, så den ser ut som en prick (●). Det syns i:
  - fjärdeplatsens ”0” i slutställningen;
  - ”0” på mobilernas joker- och 50/50-kort, hela kvällen efter att de använts.

  Bilder:
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\096-end-after-winner__tv720.png`
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\021-r2-reveal__phone375.png`

  Förslag (B9): små siffror, under cirka 40 px, i Figtree 800. Stora siffror, som pallen och årtalsrutorna, behåller Rammetto.
- *Ojämn siffervidd.* Rammetto saknar siffror med lika bredd: en etta är 56 enheter bred och en åtta 86. `font-variant-numeric: tabular-nums` på `.stage-clock` (theme.css:686) gör därför ingenting, och nedräkningen fladdrar lite i sidled. Figtree har lika breda siffror. Det märks knappt (K5).

**C7 – Färgblindhet** (K3). Vid rödgrön färgblindhet, deuteranopi, som drabbar ungefär var tjugonde man, är *Lingon* och *Pepparkaka* nästan identiska. Färgavståndet är ΔE 3,1, där under cirka 10 räknas som svårt att skilja. Lagen visas nästan alltid med maskot och namn, så det märks bara där färgen står ensam: prickarna på Närmast årets axel. Förslag: maskoten i pricken, eller bara namnetiketterna.

### D. Hierarki och layout

- **Inget täcker frågan.** Banderollerna för joker och 50/50 ligger i en remsa ovanför rubrikraden, och Grinchens skylt ligger i rubrikraden. Det enda överlägg som täcker text är släden (E1).
- **Layoutskiften** är små. För hela kvällen blev summan 0,83 (A) och 0,99 (B), fördelat på cirka 180 små skift. Det största (0,07) kommer när en ny ledtråd i Vart är vi på väg? skjuter upp listan. Det syns som en mjuk förskjutning, inte ett ryck.
- **Facit på mobilen:** fråga och svar flyter ihop till en rad, till exempel ”Hur fortsätter texten? på jordens mörka rund” och ”Var är José Feliciano född? Puerto Rico · Vilket språk …”. Svaret behöver en egen rad i fetstil (K4).

  Bilder:
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\060-r6-reveal__phone375.png`
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\052-r5-reveal__phone375.png`
- **Långt lagnamn:** *Mormors och morfars gäng* får plats överallt på TV:n. Det bryts på två rader på pallen och i finalens tabell, vilket ser prydligt ut. I mobilens rubrik blir det två rader, vilket också går bra.

### E. Rörelse

**E1 – Släden kör över rubriken** (B1). `.sleigh` ligger på `top: 9vh`, är `34vw` bred och startar 3 s efter att intron visas (`sleigh-loop 26s ease-in-out 3s`, theme.css:618–620). Den flyger då genom ”Runda N av 10” och ibland genom rundnamnet, i nio av tio rundintron och i finalens intro. Släden och rubriken har samma saffransfärg, så texten försvinner i några sekunder.

Förslag: `top: 9vh; width: 34vw` → `top: 1vh; width: 26vw`. Släden flyger då över julslingan, där den bara möter annan dekor.

Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\015-r2-intro__tv720.png`

**E2 – Blink och blixtar.** Inget blinkar oftare än tre gånger per sekund:

- glödlampsramen byter ungefär en gång per sekund;
- klockans sista sekunder pulserar en gång per sekund;
- felblixten och buzzblixten kommer en gång.

Trumman som skakar under väntan är rörelse på en liten yta, inte ljusblixtar. Inget att åtgärda.

**E3 – Reducerad rörelse** fungerar:

- snö, släde och tomte döljs;
- väntan före facit hoppas över;
- Grinchens entré blir en stillbild;
- stölden blir ett svart överlägg utan arm.

Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\sheets\B-rm.png`

**E4 – Det som kan få en svag TV-processor att hacka** (B8):

- *Equalizern* (de dansande staplarna under låtarna) animerar `height` (theme.css:182). Det tvingar fram ny layout och ommålning av fem staplar med 2vw glöd varje bildruta. Förslag: `@keyframes eq { from { transform: scaleY(.15) } to { transform: none } }` och `transform-origin: bottom` på `.equalizer span` (theme.css:177). Då sköter grafikkretsen animationen och processorn slipper.
- *Julslingans* 24 lampor har en ljusfilter-skugga (`drop-shadow`) som pulserar. Scenen har 80–200 grafiklager, med en sammanlagd yta på 5–8 gånger skärmen. Det är inget fel i sig, men det är där en TV kan tappa bildrutor. Titta på slingan och konfettin när du testar TV:n (bilaga C). Om det hackar: K7.

### F. Lagmobilen

- **Bra:**
  - inga textfält under 16 px, så Iphone zoomar inte in när man skriver;
  - ingen sidledsscroll i något läge;
  - BUZZ, Lås svaret och svarsrutorna är stora;
  - utelåst, ”X svarar”, låst svar och ”Nära!” har var sin färg och rubrik.
- **F1 – För låga tryckytor där ett feltryck ger fel svar** (B4):
  - Tidslinjens *Före 1957 / Efter 1957* är 36 px höga och ligger direkt under varandra (`.slot-btn`, theme.css:248);
  - finalens *Inget / Hälften / Allt* är 39 px höga (`.wager-quick .verdict`, theme.css:763).

  Förslag: `min-height: 3rem` (48 px) på båda.

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\070-r8-answering__phone375.png`
- **F2 – Tomtesäckens val byter färg åt fel håll** (B7). Före valet är *Stanna* grön och *Fortsätt* röd. Trycker laget *Stanna* blir knappen röd med gul ring, alltså samma färg som det riskabla valet (Sack.tsx:127 ger det valda läget klassen `btn` utan färg).

  Förslag:
  - valt Stanna: `btn-right on` (grön med ring);
  - valt Fortsätt: `btn-wrong on`;
  - det som inte är valt: `btn-quiet`.

  På 375 px bryts dessutom ”Fortsätt – nästa fråga ger +3 p” så att ett ensamt ”p” hamnar på egen rad. Ett hårt mellanslag rättar det: `+{valueNext(view)}\u00a0p`, Sack.tsx:131.

  Bilder:
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\026-r3-q2-reveal__phone375.png`
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\B\027-r3-q2-chosen__phone430.png`
- **F3 – Små etiketter.** Poängen under Steg-intros klippsteg är 12,8 px, och ”4 p” vid frågan i Fortsätt texten är 12,5 px. Det går att läsa på nära håll (K6).
- **Säkra ytor:** `viewport-fit=cover` är satt, och den fasta knappraden längst ner tar hänsyn till hemknappsfältet (`env(safe-area-inset-bottom)`). Ingenting annat ligger i kanterna. Det måste ändå kontrolleras på en riktig Iphone.

### G. Quizmasterns mobil

- **Bra:**
  - en stor röd knapp längst ner, i tummens räckvidd;
  - ”Säg:”-manuset ovanför;
  - Ångra är en dämpad knapp och kan inte förväxlas med huvudknappen;
  - ”Släpp in Grinchen 😈” har en egen grön färg;
  - knappen som väntar på val är grå med namn och sekunder.
- **G1 – Domarknapparna är små** (M6):
  - *Rätt / Halv / Fel* i Fortsätt texten, Steg-intro och finalen är 43–53 × 31 px och sitter ihop (`.verdict`, theme.css:269: `padding: .45rem .7rem; font: 600 .875rem`);
  - *− / +* för poäng är 36 × 36 px, i facitläget 29–30 × 36 px (`.btn-mini`, theme.css:59: `width/height: 2.25rem`).

  Ett feltryck ger fel lag poäng mitt i kvällen. Förslag:
  - `.verdict` får `min-height: 3rem; min-width: 3.5rem; font-size: 1rem`;
  - `.btn-mini` blir `2.75rem` med `gap: .5rem` mellan.

  Bilder:
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\057-r6-closed__host375.png`
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\047-r4-reveal__host375.png`
- **G2 – Den stora knappen byter betydelse till ”Fel”** (B3). Hela kvällen betyder den stora röda knappen längst ner *nästa steg*. När ett lag buzzar visar samma plats **Fel**, med *Rätt titel* och *Titel + artist* som gröna knappar ovanför (Host.tsx cirka 436–442). En tumme på autopilot dömer fel. Ångra finns, men rummet har redan hört bonken.

  Förslag: de tre domarknapparna i en rad med samma storlek, *Fel* till vänster och de gröna till höger, och ingen knapp på den vanliga ”Nästa”-platsen medan laget svarar.

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\009-r1-buzzed__host375.png`
- **G3 – Lagnamn bryts mitt i ordet** (B4). I laglistan blir *Tomtarna* ”Tom / tarn” när BUZZ-märket och poängen tar plats, eftersom `.team-list .team-name` har `overflow-wrap: anywhere` (theme.css:109).

  Förslag:
  - `overflow-wrap: normal`;
  - lagets svar eller status på en egen rad under namnet, i Host.tsx:363–364: namn och svar i ett gemensamt block med `display: grid`.

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\012-r1-right__host375.png`
- **G4 – Pausraden är trång vid 375 px.** Texten, *Ångra* och *Fortsätt utan entré* trängs i en rad, så den sista knappen blir en rund knapp med tre rader text. Den hoppar över Grinchens entré, så den bör vara lätt att läsa och svår att träffa av misstag (K8). Förslag: texten på en egen rad ovanför, knapparna under.

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\029-p1-standings__host375.png`

Rutan *Koppla Spotify*, som ligger högst upp i alla quizmasterbilder, syns bara för att Spotify inte var kopplat i testet.

### H. Robusthet

- **H1 – En äldre TV-webbläsare** är simulerad i omgång B. Lagchipsen tappar sin tonade bakgrund och glöd, men har kvar färgad ram och bock. Facitraderna lägger svar och ”efter 1 s” på samma rad, vilket faktiskt blir kompaktare. Inget går sönder.

  Bilder:
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\sheets\B-old.png`
  - `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\sheets\B-old-2.png`

  JavaScript är däremot inte simulerat. Koden använder bland annat `??=`, som kräver Chrome 85 eller senare.
- **H2 – Omladdning.** Efter en omladdning visar TV:n ”Starta TV-vyn” över ställningen, som den ska. Knappen har inget `autoFocus` (Screen.tsx:199). På en TV som styrs med piltangenter måste man då först leta upp knappen (M1).

  Bild: `C:\Users\Johan\AppData\Local\Temp\claude\s\103097051962\scratchpad\shots\A\zz-reload__tv720.png`
- **H3 – Typsnitt:** se C5.

---

## 3. Ljud

**Ord som behövs här:**

- **LUFS** mäter upplevd ljudstyrka, alltså hur starkt örat uppfattar ljudet, inte hur högt mätaren slår. Bas räknas lite lägre och diskant lite högre, som örat gör.
- **LU** är skillnaden mellan två LUFS-värden. 1 LU märks knappt, 3 LU märks tydligt och 6 LU är mycket.
- **Momentan ljudstyrka** är det starkaste 0,4-sekundersögonblicket i ett ljud. Det är det mått som avgör om ett kort ljud sticker ut.
- Alla värden nedan gäller efter GAIN och genom ett TV-högtalarfilter (inget under cirka 150 Hz), om inget annat sägs.

### 3.1 Mätningen i korthet

Hela tabellen finns i bilaga B.

- **Tystnad i början:** alla ljud startar inom 16 ms (riktmärket är 20 ms) utom *grinch.wav*, som börjar med **500 ms tystnad**. Grinchens ljud kommer alltså en halv sekund efter att han syns (K9).
- **Topp och klippning:**
  - ingen fil går över 0 dBFS efter GAIN;
  - *applause.mp3* har ett enda klippt sampel i själva filen (+0,1 dBFS), men det hörs inte;
  - *trumvirveln* ligger på −0,4 dBFS, alltså nästan full nivå.
- **Basinnehåll:** *bonk*, *ingen kunde*, *grinch* och *grinchLurk* har 70–83 % av energin under 250 Hz. Genom TV-högtalare tappar de 2–4 LU mer än övriga ljud.
- **Fördröjning:** play() till ljud tar 6 ms i median och högst 34 ms i Chrome. På en TV kan det vara mer, se bilaga D.
- **Storlek:** 3,0 MB totalt. Det största ljudet är 213 kB (heart.wav). Det laddas en gång och är inget problem.

### 3.2 Ljudfamiljen och tre nivåklasser

Familjen hänger ihop. De flesta ljuden är egen syntes (bjällror, klockspel, trombon, cymbal), och tre ljud kommer från Kenney: buzzer, svisch och tick. Trumvirveln och applåderna från Mixkit är inspelningar, vilket ger rätt ”tv-studio”-känsla i de stora ögonblicken.

Problemet är nivåerna. När alla ljud gjordes lika starka i rå RMS den 7 december hamnade:

- de vanligaste ljuden för högt: cymbal + ta-da vid varje facit är **−11,5 LUFS**, lås-ljudet som spelas 64–81 gånger per kväll är −16,3 och svischen som spelas cirka 30 gånger är −13,5;
- kvällens höjdpunkt för lågt: vinnarfanfaren är **−13,9**;
- förebudet så lågt att det försvinner i prat: **−27,3**. Det ska enligt koden ”knappt höras” (sfx.ts:32), men i ett rum med prat hörs det inte alls, och då blir det inget att undra över.

Förslag till tre klasser, i LU mot ta-da-nivån:

| Klass | Mål | Ljud | Hur ofta |
|---|---|---|---|
| **Höjdpunkt** | +4 LU (cirka −11) | fanfare, applåder, Grinchens ankomst | 1–3 gånger per kväll |
| **Händelse** | 0 LU (cirka −15) | ta-da, ingen kunde, buzzer, joker, 50/50, stöld, hjärta, gong, broms, jingel, lag går med; *svisch och bonk lite under* | varje facit och händelse |
| **Bakgrund** | −5 till −7 LU (cirka −20 till −22) | lås, tick, förebud, Grinchens smygande, virvelns rullning | hela tiden |

GAIN-ändringar för att komma dit (sfx.ts:28–34). Toppen ligger under −0,8 dBFS för alla.

| Ljud | GAIN i dag → förslag | Ändring | Momentan nivå, TV |
|---|---|---|---|
| fanfare | 0,7 → **1,0** | +3,1 dB | −13,9 → −10,8 |
| applause | 0,67 → **0,9** | +2,6 dB | −13,7 → −11,1 |
| grinch | 0,82 → **1,0** | +1,7 dB | −18,8 → −17,1 *(mer kräver att filen görs om i make-sfx.mjs)* |
| cymbal | 0,78 → **0,5** | −3,9 dB | −14,7 → −18,6 (ligger under ta-da) |
| tada | 0,87 → **0,8** | −0,7 dB | −14,4 → −15,1 |
| nobody | 0,3 → **0,42** | +2,9 dB | −19,3 → −16,4 |
| swoosh | 0,9 → **0,65** | −2,8 dB | −13,5 → −16,3 |
| lockin | 0,35 → **0,23** | −3,6 dB | −16,3 → −19,9 |
| omen | 0,3 → **0,55** | +5,3 dB | −27,3 → −22,0 *(fortfarande svagast av alla; ditt val, eftersom det är tänkt att knappt höras)* |
| join | 1,0 → **0,8** | −1,9 dB | −13,6 → −15,5 |
| bonk | 0,3 (oförändrat) | – | −19,1. Mjuk med flit: den spelas vid fel och barn finns i rummet |

Resultatet:

- facit, cymbal + ta-da, går från −11,5 till **−13,5**;
- ”ingen kunde” + cymbal hamnar på −13,8, nästan lika starkt som en vinst, så rummet hör att låten är slut;
- vinnarögonblicket, cymbal + applåder och sedan fanfaren, går från −11,2 / −13,9 till **−10,4 / −10,8**.

Kvällens starkaste ögonblick blir alltså vinnaren, med ungefär 3 LU marginal. Siffrorna är mätta på filerna. Hur det låter i ditt vardagsrum avgör lyssningen (bilaga D). Ändra en sak i taget, mät igen och lyssna igen.

**Volymstegen** 1, 2 och 3 i quizmastervyn ger −9,1, −3,7 och 0 dB. Det är bra steg. Använd 2 som standard och spara 3 till när rummet blir högljutt.

### 3.3 Tajming: krockar, tysta hål, upprepning och synk

- **Trumvirvelns slag under ställningen** (M4). Filen *drumroll.mp3* består av 3 s rullning på −26 LUFS, ett avslutande slag på **−11,4**, det starkaste i hela ljudbanken, och 2,7 s avklingning.
  - *Vid facit* stoppas virveln efter 1,5 s, alltså före slaget. Det fungerar.
  - *Under ställningen* loopar den tills ledaren visas, vilket tar 5,6 s med fyra lag och 7 s med fem. Slaget kommer därför efter 3 s, medan lag tre visas, sedan blir det nästan tyst till ledaren.

  Det hördes i loggen vid 133,99 s → slag cirka 137 s → ledaren och cymbalen vid 139,60 s.

  Förslag: en loopfil med bara rullningen (0,3–2,7 s) ur samma fil, som används i loopläget. Det är samma källa och licens (Mixkit), och en rad läggs till i LICENSES.md. Gör man den en aning starkare, cirka −20, hörs rullningen över pratet.
- **Sista svaret och första ticket krockar.** När alla lag svarat startar 5-sekundersklockan, och sista låsljudet och första ticket kommer inom 5 ms, 8–9 gånger per kväll. Med lås i bakgrundsklassen (M5) blir det ett mjukt ”klick-tick” i stället för två lika starka ljud. Ingen kodändring behövs.
- **Applåder och fanfare överlappar.** Fanfaren startar 0,9 s in i applåderna, som är som starkast 0,5–1,1 s in. Fanfarens melodi drunknar delvis (K10). Förslag: fanfaren direkt med ledaren och applåderna 1,2 s senare, eller applåderna 3 dB lägre de första två sekunderna.
- **Tysta hål.**
  - Finalens *insatssteg*, ”satsade … 5!”, saknar ljud, medan resultatsteget har ta-da eller bonk. Ett mjukt tick, ett befintligt ljud, skulle bygga spänning (K11).
  - Annars finns inga hål som stör. Grinchens förebud ersätter virveln i facitväntan, men med dagens −27 hörs det inte, så det *upplevs* som ett hål. M5 rättar det.
- **Upprepning:**
  - lås 64 (4 lag) och 81 (5 lag) gånger;
  - tick 40–45;
  - svisch 29–31;
  - cymbal 28–29;
  - virvel 24;
  - ta-da 18–22.

  Det är rimligt för en tv-show, men lås och svisch är för starka för att höras så ofta. Att sänka dem i M5 räcker.
- **Synk:** play() till ljud tar 6 ms i median i Chrome. Buzzblixt och buzzer är i synk. På TV:n: se lyssningschecklistan.
- **Ljudkollen** spelar i dag fanfaren på TV:n *samtidigt* som Spotify startar första låten (Screen.tsx:125, server/src/index.ts:412–417). Då går det inte att höra vilken källa som är för stark. Förslag (B10):
  1. TV:n spelar cymbal + ta-da, kvällens vanligaste starka ljud, som referens.
  2. Efter 2,5 s startar Spotify.
  3. Quizmastervyn frågar ”Hördes TV:n? Hörs musiken?” som två separata svar.

**Spotify på din mobil.** Om din mobil är själva Spotify-enheten, och skickar ljudet vidare till den bärbara högtalaren över Bluetooth, kan Spotify neka appen att styra volymen. Det gäller särskilt Iphone. Då sänks inte musiken till 60 % när en fråga öppnas, och felet syns inte, eftersom servern tyst ignorerar volymfel. Kontrollera det i kalibreringen (bilaga C, steg 4). Om det inte fungerar: sänk musiken för hand i de rundorna.

---

## 4. Prioriterad lista

Bara sådant som gäster eller quizmastern faktiskt märker. Insatsen anges som:

- **liten:** några rader CSS eller kod, eller ett test;
- **medel:** ny layout, en ny fil eller flera ställen;
- **stor:** ingen punkt är stor.

### Måste före genrepet (senast 17 december)

| ID | Problem | Varför det spelar roll | Förslag | Insats |
|---|---|---|---|---|
| **M1** | Den riktiga TV:n är otestad: webbläsarversion, typsnitt, lagfärgernas glöd, bildfrekvens och volym. ”Starta TV-vyn” har inget fokus för fjärrkontrollen. | Blir sidan tom eller hackig på TV:n är det för sent på julafton. | Öppna adressen på TV:n i helgen och gå igenom checklistan i bilaga C (15 min). Lägg till `autoFocus` på knappen (Screen.tsx:199). | liten |
| **M2** | Vart är vi på väg?, facit: scenen krymps till hälften (zoom 0,5), texten blir 15 px (vägskyltar 6,7 px), och med fem lag klipps sista raden. | Hela rummet vill se vem som bromsade var. Med fem lag syns inte ens alla lag. | Ledtrådarna och lagraderna i två spalter bredvid varandra under kartan och resmålet. Klassen `reveal-journey` på facit (ScreenRound.tsx:208) och ett rutnät med två spalter i theme.css. | medel |
| **M3** | Facitlistorna i Steg-intro, Gissa filmen och Tomtesäckens lagrutor krymps till 0,58–0,78. Lagnamn blir 11–15 px och ”efter 1 s” eller ”Funderar…” 12 px. | ”Vad svarade vi?” går inte att läsa från soffan. | `.screen .guesses` (theme.css:512): `minmax(min(40rem, 100%), 1fr)` → `minmax(min(30rem, 100%), 1fr)` ger två spalter. Säckens `.sack-state` .9em → 1em (theme.css:1253). Mät zoomen igen: målet är minst 0,85. | liten–medel |
| **M4** | Trumvirvelns eget slag kommer mitt i ställningen, 2,6 s före ledaren, och följs av tyst avklingning. | Ett falskt klimax tre gånger per kväll: två pauser och slutet. | Loopfil med bara rullningen (0,3–2,7 s) ur drumroll.mp3, som används när `loop: true` (sfx.ts:122–128). En rad i LICENSES.md. | liten–medel |
| **M5** | Ljudnivåerna står i fel ordning: facit (−11,5) är starkare än vinnaren (−13,9), förebudet hörs inte (−27) och lås och svisch är för starka för att höras 30–80 gånger. | Ljudet ska säga vad som är viktigt. I dag skriker det vardagliga och viskar det stora. | GAIN-tabellen i avsnitt 3.2 (sfx.ts:28–34). Mät igen med samma skript och lyssna med bilaga D. | liten |
| **M6** | Quizmasterns domarknappar *Rätt/Halv/Fel* är 43–53 × 31 px, och ± poäng är 29–36 px tätt ihop. | Ett feltryck ger fel lag poäng mitt i kvällen. | `.verdict`: `min-height: 3rem; min-width: 3.5rem; font-size: 1rem` (theme.css:269). `.btn-mini`: `2.25rem` → `2.75rem` med `gap: .5rem` (theme.css:59). | liten |

### Bör

| ID | Problem | Varför det spelar roll | Förslag | Insats |
|---|---|---|---|---|
| **B1** | Släden flyger genom ”Runda N av 10” i nio av tio rundintron, i samma färg som texten. | Rubriken försvinner precis när rummet läser den. | `.sleigh` (theme.css:618): `top: 9vh; width: 34vw` → `top: 1vh; width: 26vw`. | liten |
| **B2** | Vit text på gul svarsruta: 2,8:1. | Den gula rutan är svårast att läsa, för alla och särskilt de äldsta. | `.choice-2 { background: #C98E12; color: #1B0A0D }` (theme.css:796), vilket ger 6,7:1. Ikonen får samma färg. | liten |
| **B3** | När ett lag buzzar blir quizmasterns stora knapp längst ner **Fel**. | Tummen har tryckt där hela kvällen, så det är lätt att döma fel på autopilot. | Fel, Rätt titel och Titel + artist i en rad med samma storlek, och ingen knapp på ”Nästa”-platsen medan laget svarar (Host.tsx cirka 436–442). | liten |
| **B4** | För låga tryckytor där ett feltryck ger fel svar: Tidslinjens Före/Efter (36 px) och finalens Inget/Hälften/Allt (39 px). Quizmasterns laglista bryter namn mitt i ordet (”Tom/tarn”). | Fel plats på tidslinjen och fel insats går inte att ångra för laget. | `min-height: 3rem` på `.slot-btn` (theme.css:248) och `.wager-quick .verdict` (theme.css:763). `.team-list .team-name`: `overflow-wrap: normal` (theme.css:109), med svaret på egen rad (Host.tsx:363–364). | liten |
| **B5** | Grinchens regler är 19 px. Grinchens skylt i rubrikraden klipps (”…bland Kusi…”). | De misstänktas namn är själva poängen med skylten. | `.grinch-rules` `font: 1.5vw/1.3` → `2vw/1.3` (theme.css:996). `.grinch-peek-head .grinch-peek-text`: `white-space: normal; max-width: 34vw`, så att skylten får två rader. | liten |
| **B6** | Utan Google Fonts blir rubrikerna tunn Georgia. | TV:n kan sakna nät eller ladda långsamt, och då ser hela showen ut som en annan. | `--display: 'Rammetto One', 'Arial Black', 'Arial Rounded MT Bold', sans-serif` (theme.css:11). Eventuellt typsnitten som egna filer, vilket kräver ditt godkännande och LICENSES.md. | liten |
| **B7** | Tomtesäcken: valt *Stanna* blir rött som *Fortsätt*, och ”+3 p” bryts så att ”p” hamnar ensamt på 375 px. | Färgen ska säga ”säkert” eller ”risk”. Laget blir osäkert på vad de valt. | Valt läge `btn-right on` eller `btn-wrong on`, och det andra `btn-quiet` (Sack.tsx:127, 130). Hårt mellanslag i `+{valueNext(view)}\u00a0p` (Sack.tsx:131). | liten |
| **B8** | Equalizern animerar `height`, vilket ger ny layout varje bildruta. | Det som oftast gör att en TV hackar under låtarna. | `transform: scaleY()` och `transform-origin: bottom` (theme.css:177, 182). | liten |
| **B9** | Nollan i Rammetto ser ut som en prick (●) i slutställningen och på mobilernas joker- och 50/50-kort. | ”Vad betyder pricken?” | Siffror under cirka 40 px i Figtree 800 med lika breda siffror: `.st-score` (theme.css:412) och korträknarna. Stora siffror behåller Rammetto. | liten |
| **B10** | Ljudkollen spelar fanfaren och Spotify samtidigt. | Det går inte att höra vilken källa som är för stark eller tyst. | Cymbal + ta-da på TV:n, sedan Spotify efter 2,5 s, och två separata frågor i quizmastervyn (Screen.tsx:125, server/src/index.ts:412–417). | liten–medel |

### Kan vänta

| ID | Problem | Förslag | Insats |
|---|---|---|---|
| **K1** | Granskogsgröna paneler på vinröd scen: presentationen, Tidslinjen, följdfrågornas sammanfattning och pallens namnskyltar. | Samma mörka panel med lagfärgad kant som facitlistorna har. | liten |
| **K2** | Designsystemet har 59 färger, 13 radier och 16 kurvor. | Variablerna i bilaga A, införda en del i taget. | medel |
| **K3** | Lingon och Pepparkaka är nästan lika vid rödgrön färgblindhet. Bara Närmast årets prickar står med enbart färg. | Maskoten i pricken. | liten |
| **K4** | Mobilens facit: fråga och svar flyter ihop till en rad. | Svaret på egen rad i fetstil. | liten |
| **K5** | Nedräkningen fladdrar i sidled, eftersom Rammetto saknar lika breda siffror. | `.stage-clock` i Figtree 800, eller en fast bredd per siffra. | liten |
| **K6** | Klippstegens poäng (12,8 px) och ”4 p” (12,5 px) på mobilen. | 14 px. | liten |
| **K7** | Om TV:n hackar på genrepet. | Ett ”lugnt läge” via adressen (`/screen/KOD?lugn`) som slår på samma regler som reducerad rörelse. | medel |
| **K8** | Pausraden på quizmasterns mobil är trång, och ”Fortsätt utan entré” blir tre rader. | Texten på egen rad och knapparna under. | liten |
| **K9** | grinch.wav börjar med 500 ms tystnad, så ljudet kommer efter bilden. | Klipp i make-sfx.mjs och gör om filen. Höj samtidigt basen något i mellanregistret, för TV-högtalarna. | liten |
| **K10** | Fanfaren drunknar i applåderna. | Fanfaren med ledaren och applåderna 1,2 s senare. | liten |
| **K11** | Finalens insatssteg är tyst. | Ett mjukt tick från befintliga ljud. | liten |

---

## 5. Genomfört (fas 5, 11 december)

Användaren valde **alla M och B**. Allt är byggt på grenen `fix/utseende-och-ljud` i små tematiska commits.
Spellogik, poäng och innehållet i `quizzes/` är orörda. Inga nya beroenden och inga filer utifrån: den enda nya
ljudfilen är ett utklipp ur en fil som redan fanns.

### Mätt före och efter

Två hela genomspelningar (A och B, olika testquiz) med fem lag, före och efter, på TV i 720p. ”Minsta text” är den
minsta texten i scenen efter zoom; kartans punktetiketter i Vart är vi på väg (7 px både före och efter) är dekor och
räknas inte.

| Vy | Zoom före | Zoom efter | Minsta text före | Minsta text efter |
|---|---|---|---|---|
| Vart är vi på väg?, facit (M2) | 0,50, femte raden klipps | 0,86–0,96, alla rader syns | 13 px | 17–19 px |
| Steg-intro, facit (M3) | 0,58–0,67 | 0,87–0,91 | 11–13 px | 17 px |
| Steg-intro, facit efter Grinchens hjärta | 0,65–0,76 | 0,94–1,00 | 12–15 px | 18–19 px |
| Gissa filmen, facit (M3) | 0,78–0,85 | 0,85–1,00 | 18–19 px | 19–20 px |
| Tomtesäcken, facit (M3) | 0,64–0,67 | **0,79** | 12 px | 16 px |
| Slutställningen och pallen | 0,81–0,94 | 0,85–0,97 | 14–16 px | 15–17 px |

Med fyra lag: Tomtesäcken 0,85, Steg-intro 0,91, Vart är vi på väg 0,97.

Tomtesäcken når inte målet 0,85 med fem lag. Det är fem rutor med svar, pott, val och status; för att komma högre måste
något tas bort ur rutorna, och det är ett innehållsbeslut. Texten är ändå 16 px i stället för 12.

Ledtrådsvyerna i Vart är vi på väg är oförändrade (0,73–0,85). Där är kartans etiketter den minsta texten.

Under kontrollen hittades och rättades en försämring från B5: skylten i rubrikraden fick två rader men pressade ihop
rundans rubrik och ”Resmål 1 av 2”, som bröts på två rader. Nu behåller de sin bredd och skylten tar det som blir över.

Reducerad rörelse: allt innehåll syns, inget fastnar osynligt. Mobilerna (375 och 430 px) och quizmastern (375 px):
alla tryckytor där ett feltryck ger fel poäng eller fel svar är minst 44 px, domarknapparna 48 px. Ingen sida rullar i
sidled. Quizmasterns övriga knappar (Spela, Tysta, Ångra) är 42 px som förut.

Ljudet: samma ljud vid samma tillfällen som före, 283 ljud i körning B före och 284 efter. Skillnaden är ljudkollen, som
spelar cymbal och ta-da i stället för fanfaren. Under ställningen spelas loopfilen i stället för drumroll.mp3.

### Punkt för punkt

| ID | Gjort | Kvar |
|---|---|---|
| M1 | ”Starta TV-vyn” har `autoFocus`. TV-testet står i [generalrep.md](generalrep.md). | **TV-testet på den riktiga TV:n.** Det kan bara göras i rummet. |
| M2 | Ledtrådar och lag i två spalter under kartan. | Ledtrådsvyerna (0,73–0,85) är inte ändrade. |
| M3 | Två spalter i facitlistorna från 720p, flervalsbrickornas lag på samma rad som svaret, och scenens zoom provas uppåt (krympt text bryts på färre rader). | Tomtesäcken 0,79 med fem lag (0,85 med fyra), se ovan. |
| M4 | `drumroll-loop.wav`: bara rullningen, 2,25 s, utan klick i skarven. Används under ställningen. | – |
| M5 | GAIN i tre nivåklasser, mätt igen (bilaga B gäller före). Vinnaren −10,8, facit −13,5, lås −19,9, förebud −22,1. | Lyssna på repet med checklistan. |
| M6 | Rätt/Halv/Fel 48 px, ± 44 px. | – |
| B1 | Släden flyger över julslingan, fri från rubrikerna. | – |
| B2 | Mörk text på den gula rutan, 6,7:1. | – |
| B3 | Fel, Rätt titel och Titel + artist i en rad, Fel till vänster. | – |
| B4 | Före/Efter och insatsknapparna 48 px. Lagets svar på egen rad, namnet bryts inte mitt i ordet. | – |
| B5 | Grinchens regler 2vw. Skylten får två rader, och rundans rubrik och räknaren bryts inte. | – |
| B6 | Arial Black som reserv för rubrikerna. | Typsnitten som egna filer, om du vill: kräver ditt godkännande och en rad i LICENSES.md. |
| B7 | Stanna grönt, Fortsätt rött, ovalt dämpat, ”+3 p” hålls ihop. | – |
| B8 | Equalizern animerar `transform`. | – |
| B9 | Små siffror i Figtree med lika breda siffror. | – |
| B10 | Ljudkollen: cymbal och ta-da på TV:n, låten på högtalaren 2,5 s senare. Nytt servertest för ordningen. | – |

`npm test` (382 + 105 + 178 tester) och `npm run build` går igenom.

---

## Bilaga A – Designsystemet i dag och föreslaget

**I dag** (`theme.css`):

| Variabel | Värde | Används till |
|---|---|---|
| `--spruce` | #0E3A2C | quizmasterns bakgrund, mörk text på saffran |
| `--spruce-2` | #17503D | paneler (quizmaster, vissa TV-paneler) |
| `--spruce-3` | #22654E | dämpade knappar, kanter |
| `--snow` | #FFFDF7 | text |
| `--lingon` | #D4313F | huvudknapp, fel, skylten |
| `--lingon-dark` | #A81F2C | knappskugga |
| `--saffron` | #F2B233 | accent, siffror, klocka |
| `--muted` | #A9C7B8 | sekundär text |
| `--stage` | #1a0609 | TV-scen |
| `--stage-2` | #3a0f16 | scenens ljus mitt |
| `--stage-3` | #0b0204 | scenens kant, bläck |
| `--bulb` | #fff6c9 | glödlampor |
| `--gold-glow` | rgba(242,178,51,.55) | glöd |
| `--display` | Rammetto One, Cooper Black, Georgia | rubriker, siffror |
| `--body` | Figtree, system-ui | text |

Utanför variablerna finns 59 hex- och 65 rgb-värden, 13 radier, 111 textstorlekar, 16 kurvor och 37 tider.

**Föreslaget, utan ny look, bara namn på det som redan används:**

| Ny variabel | Värde | Ersätter |
|---|---|---|
| `--ink-55` | rgba(11,2,4,.55) | .5, .55 och .6, för paneler på scenen |
| `--ink-85` | rgba(11,2,4,.85) | .75 och .85, för etiketter över bild |
| `--right` och `--right-dark` | #2E8B57 och #1D5E3A | rätt-grönt (knappar, verdict) |
| `--mint` | #9FE0B5 | #7FD6A0, #9BE39B och #9FE0B5 (ljusgrön text) |
| `--rose` | #FFB3AA | #FF9AA2, #FFD7D2 och #FF9AAE (ljusröd text) |
| `--grinch` och `--grinch-dark` | finns i Grinch-delen | samla där |
| `--r-s`, `--r-m`, `--r-pill` | 10px, 14px, 999px | 12px och 16px → `--r-m`; 99px → `--r-pill` |
| `--ease-out` | cubic-bezier(.2,.8,.3,1) | mjuk inbromsning |
| `--ease-pop` | cubic-bezier(.2,.8,.3,1.4) | båda studskurvorna |
| `--ease-inout` | ease-in-out | pulser och loopar |
| `--t-fast`, `--t-med`, `--t-slow`, `--t-show` | .35s, .5s, .8s, 1.2s | 37 tider → 4 (scenens längre entréer behåller egna tider) |
| `--tv-min` | 1em (cirka 20 px vid 720p) | ingen TV-text under detta efter zoom |

**Regel för TV-text:** ingen text under `--tv-min` efter scenens zoom, och scenen ska helst inte krympas under 0,85. Klarar en vy inte det är det layouten som ska ändras, inte texten.

## Bilaga B – Ljudmätningar

Uppmätt 2026-12-11 i Chrome. Filerna avkodades i 48 kHz och mättes efter GAIN.

Kolumnerna:

- **Före / efter:** tystnad under −50 dBFS i början och slutet.
- **Topp:** högsta sampel efter GAIN.
- **I:** integrerad ljudstyrka.
- **M:** starkaste 0,4 s.
- **M (TV):** samma som M, efter ett högpassfilter på 150 Hz.
- **Bas / mitt / diskant:** energi under 250 Hz, 250 Hz–4 kHz och över 4 kHz.

| Ljud | Fil | kB | Längd ms | Före ms | Efter ms | GAIN | Topp dBFS | I LUFS | M LUFS | M (TV) | Bas/mitt/diskant % |
|---|---|---|---|---|---|---|---|---|---|---|---|
| join | join.wav | 56 | 900 | 2 | 80 | 1 | −1,0 | −18,4 | −13,6 | −13,6 | 0/81/19 |
| jingle | jingle.wav | 150 | 2400 | 12 | 2 | 0,58 | −5,8 | −18,0 | −14,9 | −15,0 | 0/96/4 |
| buzzer | buzzer.ogg | 18 | 959 | 16 | 19 | 0,95 | −4,4 | −13,3 | −12,9 | −15,5 | 70/29/1 |
| bonk | bonk.wav | 69 | 1100 | 0 | 81 | 0,3 | −11,5 | −17,3 | −15,9 | −19,1 | 79/21/0 |
| swoosh | swoosh.ogg | 20 | 526 | 10 | 0 | 0,9 | −1,7 | −16,0 | −13,5 | −13,5 | 0/16/84 |
| tick | tick.ogg | 5 | 52 | 0 | 0 | 1 | −0,8 | −21,4 | −21,4 | −21,5 | 5/68/27 |
| gong | gong.wav | 188 | 3000 | 0 | 2 | 0,51 | −6,9 | −21,6 | −15,9 | −16,2 | 5/95/0 |
| drumroll | drumroll.mp3 | 183 | 5942 | 2 | **803** | 1 | −0,4 | −19,8 | −11,4 (slaget) | −11,8 | 35/25/40 |
| cymbal | cymbal.wav | 163 | 2600 | 0 | 5 | 0,78 | −3,1 | −20,0 | −14,2 | −14,7 | 30/4/65 |
| tada | tada.wav | 125 | 2000 | 0 | 120 | 0,87 | −2,1 | −18,5 | −14,4 | −14,4 | 0/96/3 |
| nobody | nobody.wav | 163 | 2600 | 0 | 41 | 0,3 | −11,5 | −17,2 | −15,9 | −19,3 | 83/17/0 |
| lockin | lockin.wav | 50 | 800 | 0 | 100 | 0,35 | −10,1 | −18,9 | −16,3 | −16,3 | 0/95/5 |
| joker | joker.wav | 125 | 2000 | 0 | 150 | 0,69 | −4,2 | −16,9 | −14,1 | −14,1 | 0/95/5 |
| fifty | fifty.wav | 88 | 1400 | 0 | 20 | 0,48 | −7,4 | −18,8 | −15,4 | −15,4 | 0/100/0 |
| applause | applause.mp3 | 211 | 6399 | 0 | 66 | 0,67 | −3,3 | −18,0 | −13,7 | −13,7 | 0/100/0 |
| fanfare | fanfare.wav | 206 | 3300 | 1 | 2 | 0,7 | −4,0 | −16,4 | −13,6 | −13,9 | 25/74/1 |
| grinch | grinch.wav | 188 | 6000 | **500** | 474 | 0,82 | −2,7 | −20,2 | −17,1 | −18,8 | 70/30/0 |
| grinchLurk | grinch-lurk.wav | 172 | 5500 | 10 | 252 | 0,7 | −9,1 | −26,6 | −22,3 | −22,9 | 82/16/2 |
| steal | steal.wav | 94 | 1500 | 1 | 100 | 0,83 | −2,6 | −17,8 | −15,6 | −15,7 | 26/73/1 |
| heart | heart.wav | 213 | 3400 | 0 | 1 | 0,69 | −4,1 | −18,9 | −14,0 | −14,0 | 10/87/2 |
| omen | omen.wav | 113 | 1800 | 2 | 430 | 0,3 | −11,5 | −29,2 | −26,9 | −27,3 | 44/54/2 |
| brake | brake.wav | 94 | 1500 | 0 | 100 | 0,6 | −5,5 | −19,0 | −15,9 | −16,4 | 29/36/34 |

**Trumvirveln över tid**, momentan ljudstyrka per 0,2 s:

```
0,0 s  −18  ← anslag
0,2 s  −24 −26 −26 −26 −26 −26 −26 −26 −26 −26 −26 −26   rullning
2,8 s  −12 −11  ← slaget
3,2 s  −16 −20 −24 −28 −32 −36 −40 −45 −50 −54 −61 −69   avklingning
```

Antal gånger varje ljud spelades under en hel genomspelning, A med fyra lag och B med fem:

- lås 64 och 81;
- tick 40 och 45;
- svisch 29 och 31;
- cymbal 28 och 29;
- virvel 24 och 24;
- ta-da 18 och 22;
- jingel 11 och 11;
- gong 7 och 8;
- förebud 5 och 5;
- applåder 4 och 4;
- fanfare 2 och 2.

Mätskriptet (`measure-sfx.js`) ligger i den tillfälliga mappen. När ljuden ändras bör det flyttas till `client/scripts/`, så att samma mätning kan köras igen efteråt.

## Bilaga C – Rumskalibrering på 2 minuter, och TV-testet

**TV-testet, en gång före genrepet, cirka 15 minuter (M1):**

1. Starta servern som på julafton och öppna TV-adressen i TV:ns webbläsare.
2. *Laddar sidan?* Om den är tom har TV:n för gammal webbläsare. Säg till, så tar vi fram en byggd version för äldre webbläsare.
3. *Kommer startknappen åt med fjärrkontrollen?* Kontrollera också att ljudet fungerar efter klicket.
4. *Rubrikerna är feta och runda* (Rammetto), inte tunna med klackar. Annars når TV:n inte Google Fonts.
5. *Lagchipsen i lobbyn har färgad bakgrund och glöd.* Om de bara har färgad ram saknar TV:n `color-mix`. Det fungerar ändå, men ”har svarat” syns bara som en bock.
6. *Ser du hela rubrikraden och julslingan ända ut i kanterna?* Om inte zoomar TV:n in bilden. Leta efter ”Just scan”, ”Skärmanpassning” eller liknande i bildinställningarna.
7. *Går ställningen, snön, släden och konfettin mjukt?* Om det hackar: K7.
8. *Ljudkoll i tre steg.* Spela ett ljud på volymsteg 1, 2 och 3. Om alla låter lika ignorerar TV:n volymen. Då styrs allt med TV:ns egen volym, och GAIN-skillnaderna mellan ljuden finns kvar ändå.

**Rumskalibreringen, varje gång, cirka 2 minuter, med gästerna på plats eller lika mycket prat i rummet:**

1. **TV:n först.** Volymsteg 2 i quizmastervyn och Ljudkoll. Ställ TV:ns volym så att facit-ljudet, cymbal + ta-da, hörs tydligt från platsen längst bort, ungefär som en höjd röst. Skriv upp TV:ns volymsiffra.
2. **Musiken sedan.** Starta första låten och ställ den bärbara högtalaren så att musiken ligger *under* facit-ljudet: ta-da ska skära igenom musiken. Ställ högtalaren nära TV:n, så att allt kommer från ”scenen”.
3. **Det tysta.** Starta en fråga med nedräkning. Ticken de sista fem sekunderna ska höras från soffan. Om inte: volymsteg 3.
4. **Sänkningen.** Öppna en fråga i Låt + följdfrågor. Musiken ska gå ner tydligt. Om den inte gör det tillåter din Spotify-enhet inte volymstyrning, och då sänker du för hand i de rundorna.
5. **Klart.** Ändra inte TV:ns volym under kvällen. Använd volymstegen i quizmastervyn.

## Bilaga D – Lyssningschecklista, 10 minuter

Gör den på genrepet, med kalibreringen klar. Sitt där gästerna sitter. Bocka av eller skriv en rad.

| # | Var i spelet | Lyssna efter |
|---|---|---|
| 1 | Lobby: ett lag går med | Hörs ”pling” utan att skrämma? |
| 2 | Rundintro | Jingeln: tydlig men inte högre än facit? |
| 3 | Introtävling: buzz | Kommer buzzern *samtidigt* som blixten? Märks en fördröjning är TV:n långsam: skriv upp hur mycket. |
| 4 | Introtävling: fel buzz | Bonken: tydlig men snäll mot en tioåring? |
| 5 | Närmast året: alla svarar | Låsljuden: ett mjukt ”klick” per lag, inte en kulspruta? |
| 6 | Närmast året: sista 5 s | Hörs ticket över prat? |
| 7 | Facit | Hörs virveln de 1,5 sekunderna? Är cymbal + ta-da *trevligt* starkt, inte skrikigt? |
| 8 | ”Ingen kunde den” | Hörs trombonen genom TV-högtalarna? Den är basig. |
| 9 | Paus: ställningen | Rullar virveln jämnt fram till ledaren och slår sedan, inte före (efter M4)? |
| 10 | Grinchens entré | Hörs brummet och hjärtslagen i mörkret? Kommer Grinchens fniss när han syns? |
| 11 | Facit med förebud | Hörs förebudet när virveln tystnar? |
| 12 | Stöld och hjärta | Tydliga men inte starkare än vinnaren? |
| 13 | Steg-intro eller Fortsätt texten, facit med musik | Drunknar ta-da i musiken, eller musiken i ta-da? |
| 14 | Finalen och vinnaren | Är det här kvällens *starkaste* ögonblick? Hörs fanfaren genom applåderna? |
| 15 | Ladda om TV-sidan mitt i | Kommer startknappen upp? Fungerar ljudet efter ett klick med fjärrkontrollen? |

Skriv ner allt som låter fel med rundnamn. Efter genrepet ändras bara det som är fel, inte det som är smak.
