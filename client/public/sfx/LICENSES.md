# Ljudeffekter – källor och licenser

TV:ns ljudeffekter. Kopplingen mellan ljud och fil står i `client/src/sfx.ts` (`FILES`), och nivåjusteringen per fil i `GAIN`.

## Egna, syntetiserade (2026-12-07)

Räknas fram av [`client/scripts/make-sfx.mjs`](../../scripts/make-sfx.mjs) (`node client/scripts/make-sfx.mjs`). Inga samplingar eller externa källor: bjällror, klockspel, celesta, rörklocka, cymbal, trombon och is är additiv syntes och brus. Fria att använda som projektets egen kod.

| Ljud | Fil | Vad det är |
|---|---|---|
| join | join.wav | bjällerskakning och klockton |
| jingle | jingle.wav | bjällror i takt och celesta uppåt (ny runda) |
| tada | tada.wav | klockspel uppåt och bjällror (rätt svar) |
| bonk | bonk.wav | två fallande trombonstötar (fel / utelåst) |
| nobody | nobody.wav | sorgsen trombon, fyra steg ned (ingen fick poäng) |
| gong | gong.wav | rörklocka (svaren stängs) |
| cymbal | cymbal.wav | cymbal och basslag (efter trumvirveln) |
| lockin | lockin.wav | ljus klockton (ett lag har svarat) |
| joker | joker.wav | glitter uppåt och bjällror |
| grinch | grinch.wav | Grinchen smyger in på tå: knäpp och pizzicato i moll på varje steg, en smygande trombon när han stannar och spanar, sedan ett hest fniss (16 kHz) |
| grinchLurk | grinch-lurk.wav | uppbyggnaden före Grinchens första entré: julslingan surrar och slocknar, mörker med brum, hjärtslag och viskat fniss (16 kHz; grinch.wav följer när Grinchen kommer) |
| steal | steal.wav | stölden: svep, smygtoner och en duns |
| heart | heart.wav | hjärtat växer: tre hjärtslag, ackord uppåt och klockor |
| omen | omen.wav | förebud före Grinchens första entré: julslingan surrar med glappkontakt, och ett kort, tyst fniss |
| fifty | fifty.wav | två mjuka celestatoner |
| fanfare | fanfare.wav | mässingsfanfar med rörklocka och bjällror (quizet slut) |
| brake | brake.wav | nödbromsen: gnissel, tryckluft och en duns (ett lag gissar i Vart är vi på väg) |
| omenDark | omen-dark.wav | det allra första förebudet: lamporna slocknar en efter en, två dova slag i mörkret, ett svagt fniss och så tänds allt |

## Hämtade 2026-12-06, efter användarens godkännande av varje fil

| Ljud | Fil | Källa | Originalfil | Skapare | Licens |
|---|---|---|---|---|---|
| buzzer | buzzer.ogg | [Kenney Music Jingles](https://kenney.nl/assets/music-jingles) | jingles_HIT11.ogg | Kenney Vleugels (kenney.nl) | CC0 1.0 |
| swoosh | swoosh.ogg | [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) | maximize_005.ogg | Kenney (kenney.nl) | CC0 1.0 |
| tick | tick.ogg | [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) | tick_004.ogg | Kenney (kenney.nl) | CC0 1.0 |
| drumroll | drumroll.mp3 | [Mixkit: Drum Roll](https://mixkit.co/free-sound-effects/drum-roll/) | 566-preview.mp3 | Mixkit | Mixkit Sound Effects Free License (fri användning, ingen attribution krävs; inte CC0) |
| applause | applause.mp3 | [Mixkit: Small crowd ovation](https://mixkit.co/free-sound-effects/applause/) | 437-preview.mp3 | Mixkit | Mixkit Sound Effects Free License (fri användning, ingen attribution krävs; inte CC0) |
| drumrollLoop | drumroll-loop.wav | utklipp ur drumroll.mp3 ovan (2026-12-11) | 566-preview.mp3 | Mixkit | Mixkit Sound Effects Free License, som originalet |

CC0: https://creativecommons.org/publicdomain/zero/1.0/ · Mixkit: https://mixkit.co/license/

Mixkit-filerna godkändes uttryckligen av användaren trots att de inte är CC0 och är något större än riktmärket på 150 kB.
Trumvirveln (5,9 s) spelas vid facit och stoppas efter 1,5 s, före sitt eget avslutande slag.

drumroll-loop.wav loopas under ställningen och stoppas med ett cymbalslag när ledaren visas. Den är bara rullningen ur
drumroll.mp3, utan anslaget i början och slaget efter 2,8 s (som annars kom mitt i ställningen, före ledaren):
0,30–2,70 s blir en loop på 2,25 s där de sista 150 ms överblendas in i början (lika effekt), mono, 32 kHz, 16 bitar, +10 dB (topp −4,9 dBFS, cirka −20 LUFS
genom TV-högtalarfiltret). Avkodad med Web Audio i Chrome. Samma källa som drumroll.mp3; utklippet var punkt M4 i
docs/arkiv/granskning-utseende-och-ljud.md och valdes av användaren 2026-12-11.
