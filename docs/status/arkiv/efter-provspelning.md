# Status: efter provspelningen

Beställningen: `docs/prompt-efter-provspelning.md`. Gren: `fix/efter-provspelningen` (från main, 9e70cfa).
Den här filen checkas inte in. Inget pushas eller driftsätts utan Johans ord.

## Mål

Quizmastern styr musiken i alla rundor, svaren går att läsa från soffan, Grinchen syns bara när
något händer, och avslutningen är kvällens höjdpunkt.

## Beslut och varför

- Musiken och Klippt och skuret byggs direkt. Det som gäller utseende visas som skisser först.
- Låten som följde med in i nästa runda: `next` till rundintrot pausade aldrig Spotify.
- Facit av sig självt i Klippt och skuret: `guessClue` visade facit när alla anslutna lag hade gissat.
  Dubbeltryck på huvudknappen kunde ge samma sak. Båda spärras.

## Läge (2026-12-19)

- [x] 1. Musiken: commit 463f755. Bara testad mot låtsas-Spotify, aldrig med riktig musik.
- [x] 2. Klippt och skuret: commit 601fc42.
- [x] 3. Röster: avfärdat. Johan valde 2026-12-19 att ledtrådarna inte ska läsas upp.
- [x] 4. Skisser: `docs/status/skisser.html`. Rekommendation: svaren A, Grinchen A, avslutning A.
- [x] 5. Johans val 2026-12-19: svaren A, Grinchen B (egen helskärm med stölden före svaren), avslutning A. Commits 5825f3f, d3b3823, df81b30.
- [x] 6. Hel genomspelning med bottarna, alla tester, typkontroller och bygget.
- [x] 7. Tomten med tydligt skägg och släden som åker ett varv runt lobbyn: commit f6dc5b8.

Viktigt i bygget: med fem lag i 16:9 måste Grinchens rad vara låg, annars trycks sista laget ut.
Segerlåten ska starta av samma tryck som visar vinnaren, och bakgrundsmusiken (7 s efter slutet i
`server/src/index.ts`) får inte ta över den. Delad seger och spel utan Spotify ska fungera.

## Så kontrolleras det

`npm test`, `npx tsc -p .` i shared, server och client, `npm run build`. Egen server på andra
portar med egen `DATA_DIR`, aldrig `server/data/`.

## Kvar

- Prova med riktig Spotify. Allt är bara kört mot en låtsas-Spotify.
- Väntemusik vald: Spotify-listan 37i9dQZF1DX26MMm9GTjCc. Ligger i testquizet; Johan lägger in den i de riktiga quizen i editorn.
- Sammanslagning till main och push, när Johan säger till.

## TV-provet 2026-12-19, ihopslaget med main och pushat (3ad2278)

- [x] Grön remsa, scroll och hack vid rundstart, Grinchens text: rättade.
- [x] Jokern gäller en enda låt i stället för hela rundan (Johan: "Ja, en låt"). Tas vid rundans intro
  (första låten) eller vid facit (nästa låt). I Tomtesäcken dubblas frågans värde, inte potten.
- [x] Buzz-skenet räknades in i scenens bredd, så facit krymptes till hälften efter en buzz. Målas nu
  med `border-image`. `client/test/tvCss.test.ts` vaktar det.
- Servern omstartad 19:14 med de nya reglerna.
- Väntar på Johan: vilken TV det är (för ett bättre sätt än TV:ns webbläsare).
- [x] Jokerskylten på TV:n har två rader (lagnamn + vad som händer), så att långa lagnamn inte klipper budskapet. Kontrollerad i 1920×1080 och 1280×600. Tester 404 + 125 + 225 gröna.

## Senare (Johan 2026-12-19, byggs inte nu)

- Genomgången av lagen: se över att allt ser bra ut och gör presentationen av varje lag lite extra.

## Grinchens hyss och förebuden 2026-12-19 (gren feat/premiumfigurer, inte committat)

- [x] Stölden sker på resultattavlan: handen tar poängen från offret och lämnar dem hos Grinch-laget.
- [x] Hjärtat på egen helskärm. Mobilerna berättar aldrig före TV:n.
- [x] Förebuden: mörkret med silhuetten, ögonen i hörnet, handen som tar en lampa, snöiga fotspår.
- [x] Tomten och släden täcker inte lagnamnen i lobbyn.
- [x] Filmat med bottar i webbläsare, tester 404 + 125 + 234 gröna. Kvar: se det på den riktiga TV:n.
