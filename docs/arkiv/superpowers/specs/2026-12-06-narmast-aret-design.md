# Närmast året – kort design

## Varför
Familjen vill ha en Hitster-liknande gren där alla gissar årtalet så nära som möjligt. I "Vilket år?" får bara laget som kommer närmast poäng. Här får varje lag poäng efter hur nära det självt kommer. Svaret ges med en slider i mobilen, och det ska kännas kul och festligt.

## Mål
- Ny grentyp `nearYear`, "Närmast året", med en egen post i editorns rundlista.
- Poängskala per runda. Förval: **5 p** för exakt rätt, **3 p** inom 2 år, **1 p** inom 5 år, annars 0.
- Slider i mobilen, i både "Närmast året" och "Vilket år?". Den ersätter `YearKeypad`.
- Facit på TV:n är en tidslinje. Lagens gissningar ligger som prickar i lagets färg, det rätta året faller ner, och prickarna som fick poäng lyser upp med sina poäng.

## Inte mål
- Ingen final eller satsning med `nearYear`. Validering stoppar `final: true`.
- Ingen ändring av poängräkningen i "Vilket år?". Den får bara slidern.
- Övriga festliga animationer och UX-genomgången hör till fas 6 del 5, när TV-riktningen är vald.

## Anti-mål
- Slidern får inte vara pillig på en liten mobil. Exakt år måste gå att nå utan att dra pixelnoggrant.
- Totalställningen får inte läcka till TV:n före pausen. Facit visar "+N" för den aktuella låten. Det är ett medvetet undantag från dagens regel att TV:n inte visar poängsummor per låt. Skalan är offentlig, så poängen går ändå att räkna ut från prickarna. En envis tittare kan summera en hel runda, men inte hela kvällen.

## Tillvägagångssätt (övervägda)
1. **Egen grentyp (vald).** Namnet på rundan talar om reglerna, och facit-tidslinjen blir grenens eget ögonblick. Kostar en ny typ i typer, validering, editor och vyer.
2. Ett läge inuti "Vilket år?". Mindre kod, men reglerna syns inte i rundlistan, och regeltexten måste ändå växla.
3. Byta poängräkningen i "Vilket år?". Då försvinner grenen där bara det bästa laget vinner, och befintliga quiz ändrar beteende.

Användaren valde 1.

## Beslutat
- **Items** som i "Vilket år?": spotifyUri, titel, artist, år, start. Svaren använder samma action, `submitYear`.
- **RoundSettings** får två nya fält:
  - `nearScale: { within: number; points: number }[]`, med förvalet `[{0,5},{2,3},{5,1}]`. Den första raden vars `within` ≥ avståndet ger poängen.
  - `sliderMin`/`sliderMax`, med förvalet 1950/2025. Båda gäller både `year` och `nearYear`.
  - Ett rätt år utanför intervallet ger ett valideringsproblem i editorn.
- **Joker** dubblar poängen som vanligt. **50/50** visar rätt decennium som i "Vilket år?", och slidern låses då till det decenniet. **Blockerare** fungerar som vanligt.
- **Mobil:**
  - Ett stort årtal ovanför slidern och knapparna −1 och +1 bredvid.
  - Slidern startar i mitten av intervallet.
  - En lätt vibration vid varje nytt decennium, där det stöds.
  - Knappen "Lås svaret" skickar svaret. Laget kan ändra sig och skicka igen tills svarstiden går ut, som i dag.
- **TV vid facit:** en tidslinje över intervallet med en prick per lag. Det rätta året faller ner med en animation, och prickar med poäng lyser upp med "+N". `prefers-reduced-motion` visar slutläget direkt.
- **Regeltext:**
  - Mobil och TV: "Gissa året – ju närmare, desto fler poäng".
  - Skalan visas under: "Exakt 5 p · ±2 år 3 p · ±5 år 1 p".

## Upp till byggaren
- Hur skalan redigeras i editorn. Tre rader med "inom N år ger P poäng" räcker.
- Exakt hur tidslinjen animeras, inom det som står ovan.
- Om lagnamnen syns vid prickarna eller bara färgerna. Det beror på hur många lag som får plats.
