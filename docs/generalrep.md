# Generalrep

Kör minst en vecka före julafton, på den driftsatta appen och med den version som ska användas på julafton.
Efter generalrepet rättas bara fel.

## Förberedelser
- [ ] Quizet för julafton är klart i editorn ("Klart att spela").
- [ ] Spotify är kopplat i editorn och rätt enhet är vald.
  *Vad som ska hända:* "Spela från start" i editorn spelar från rätt ställe på högtalaren.
- [ ] TV:n har en webbläsare med TV-vyn öppen.

## TV-testet (en gång, helst redan före repet, 15 minuter)
Öppna TV-adressen i TV:ns egen webbläsare, med servern igång som på julafton.
- [ ] **Sidan laddar.**
  *Vad som ska hända:* TV-vyn med "Starta TV-vyn" visas. En tom sida betyder att TV:ns webbläsare är för gammal: säg till, så byggs en version för äldre webbläsare.
- [ ] **Startknappen nås med fjärrkontrollen.**
  *Vad som ska hända:* knappen är markerad direkt, och OK startar TV-vyn.
- [ ] **Rubrikerna är feta och runda** (Rammetto), inte tunna med klackar.
  *Vad som ska hända:* om de ser tunna ut når TV:n inte Google Fonts. Det fungerar ändå, men ser plattare ut.
- [ ] **Lagen står på torget** när de har gått med.
  *Vad som ska hända:* varje maskot står i snön med namnet på en skylt med ram i lagets färg, och QR-koden syns hel.
- [ ] **Lagen lyser när de har svarat.** Starta en fråga där alla lag svarar.
  *Vad som ska hända:* lagets namn får färgad bakgrund och glöd. Om det bara har färgad ram saknar webbläsaren `color-mix`. Det fungerar, men "har svarat" syns bara som en bock.
- [ ] **Hela rubrikraden och julslingan syns ända ut i kanterna.**
  *Vad som ska hända:* om kanterna klipps zoomar TV:n in bilden. Leta efter "Just scan", "Skärmanpassning" eller liknande i bildinställningarna.
- [ ] **Snö, släde, ställning och konfetti rör sig mjukt.**
  *Vad som ska hända:* inget hackar. Om det gör det: skriv upp var.
- [ ] **Volymstegen fungerar.** Spela Ljudkoll på volym 1, 2 och 3 i quizmastervyn.
  *Vad som ska hända:* steg 3 är tydligt starkare än steg 1. Om alla låter lika styrs allt med TV:ns egen volym.

## Rumskalibrering (varje gång, 2 minuter)
Gör den med gästerna på plats, eller med lika mycket prat i rummet.
- [ ] **TV:n först.** Volym 2 i quizmastervyn och tryck Ljudkoll. Ställ TV:ns volym så att facit-ljudet (cymbal och ta-da) hörs tydligt på platsen längst bort, ungefär som en höjd röst. Skriv upp TV:ns volymsiffra.
- [ ] **Musiken sedan.** Ljudkollen spelar första låten efter TV:ns ljud. Ställ den bärbara högtalaren så att musiken ligger *under* facit-ljudet, och ställ den nära TV:n så att allt kommer från "scenen".
- [ ] **Det tysta.** Starta en fråga med nedräkning.
  *Vad som ska hända:* ticken de sista fem sekunderna hörs från soffan. Annars: volym 3.
- [ ] **Sänkningen.** Öppna en fråga i en runda med musik under frågorna.
  *Vad som ska hända:* musiken går ner tydligt. Gör den inte det tillåter din Spotify-enhet inte volymstyrning: sänk då för hand i de rundorna.
- [ ] **Klart.** Ändra inte TV:ns volym under kvällen, använd volymstegen i quizmastervyn.

## Lyssningschecklista (på repet, 10 minuter)
Sitt där gästerna sitter. Skriv ned allt som låter fel, med rundans namn. Efter repet ändras bara det som är fel, inte det som är smak.
- [ ] **Ett lag går med:** "plinget" hörs utan att skrämma.
- [ ] **Rundintro:** jingeln är tydlig men inte starkare än facit.
- [ ] **Buzz:** buzzern kommer samtidigt som blixten. Märks en fördröjning: skriv upp hur mycket.
- [ ] **Fel buzz:** bonken är tydlig men snäll mot en tioåring.
- [ ] **Alla svarar:** låsljuden är ett mjukt klick per lag, inte en kulspruta.
- [ ] **Sista fem sekunderna:** ticket hörs över prat.
- [ ] **Facit:** virveln hörs de 1,5 sekunderna, och cymbal och ta-da är trevligt starka, inte skrikiga.
- [ ] **"Ingen kunde den":** trombonen hörs genom TV-högtalarna (den är basig).
- [ ] **Ställningen i pausen:** virveln rullar jämnt fram till ledaren och slår först då.
- [ ] **Grinchens entré:** brummet och hjärtslagen hörs i mörkret, och fnisset kommer när han syns.
- [ ] **Facit med förebud:** förebudet hörs, svagt, när virveln tystnar.
- [ ] **Stöld och hjärta:** tydliga men inte starkare än vinnaren.
- [ ] **Facit med musik:** ta-da drunknar inte i musiken, och musiken inte i ta-da.
- [ ] **Vinnaren:** kvällens starkaste ögonblick, och fanfaren hörs genom applåderna.
- [ ] **TV-sidan laddas om mitt i:** startknappen kommer upp, och ljudet fungerar efter ett klick med fjärrkontrollen.

## Under repet
- [ ] **3–4 riktiga mobiler går med**, minst en på 4G och minst en på wifi.
  *Vad som ska hända:* QR-koden öppnar den publika adressen, och lagen syns hos quizmastern och på TV:n.
- [ ] **Lagen presenteras** ("Presentera lagen").
  *Vad som ska hända:* TV:n visar ett lag i taget med maskot och stridsrop, och ljudet hörs. Varje steg står kvar tills quizmastern trycker "Nästa: lagets namn", "Visa alla lag" eller "Starta runda 1". "Tillbaka" går ett steg bakåt.
- [ ] **Introlåten provas på den riktiga högtalaren** (Sirius med The Alan Parsons Project, startar med "Presentera lagen").
  *Vad som ska hända:* strålkastarna söker medan låten byggs upp, och quizmastern rullar in precis när den smäller på. Sedan sänks den när ett lag visas, höjs igen när alla lag visas och tystnar när runda 1 startar. Kommer quizmastern för tidigt eller för sent: ändra `INTRO_SONG.drop` i `server/src/index.ts` (tid i låten, i millisekunder).
- [ ] **En runda av varje typ spelas** som finns i quizet.
  *Vad som ska hända:* musiken startar på rätt ställe och pausar vid buzz, klipp och "Fortsätt texten".
- [ ] **En mobil tappar anslutningen** (flygplansläge i 30 sekunder och sedan tillbaka).
  *Vad som ska hända:* laget kommer tillbaka av sig själv, med samma lag och poäng.
- [ ] **En mobil laddar om sidan.**
  *Vad som ska hända:* den hamnar i samma lag.
- [ ] **Servern startas om mitt i en låt** (`fly machine restart`).
  *Vad som ska hända:* efter några sekunder fortsätter alla där de var.
- [ ] **Power-ups och finalen provas.**
  *Vad som ska hända:* jokrar, 50/50 och satsning fungerar som i reglerna.
- [ ] **Quizmastern styr från mobilen.**
  *Vad som ska hända:* PIN fungerar, och Spotify spelar på högtalaren.

## Reservläget
- [ ] **Starta `npm run dev` på datorn** och öppna quizet via datorns nätverksadress.
  *Vad som ska hända:* mobilerna på samma wifi kan gå med.
- [ ] **Importera quizet** (exporterad JSON) i den lokala editorn.

## Efteråt
- [ ] Skriv ned allt som krånglade och rätta det före julafton.
- [ ] **Notera rundornas tider** ("Så lång tid tog rundorna" hos quizmastern när quizet är slut) och justera antalet låtar så att quizet håller sig inom 30–60 minuter.
