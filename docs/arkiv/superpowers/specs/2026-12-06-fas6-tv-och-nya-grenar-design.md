# Fas 6 – Paus med ställning, Gissa filmen, video och nedräkning (design)

Användarens beslut 2026-12-06. Bygger på fas 1–4 och kommer efter fas 5 (driftsättning). Allt ska vara klart före frysningen runt 17 december, då generalrepet körs. Efter frysningen rättas bara fel.

## Varför
Quizet ska bli roligare och mer dramatiskt att titta på för familjen i soffan. Användarens egna ord:
- "vissa scener lite snyggare / roligare på TV-vyn";
- "Nuvarande poängställning efter olika kapitel i quizzet, för att skapa lite drama och tävlingslust".

Nya inslag:
- en grentyp med filmbilder;
- egna inspelade hälsningar eller ledtrådar på TV:n;
- att mobilen märks när tiden rinner ut.

## Mål / icke-mål / anti-mål
- Mål: de fem delarna nedan, i ordningen 1 → 5.
- Icke-mål:
  - videofiler på servern;
  - Gissa filmen som finalrunda;
  - ljud från TV:n utan ett första klick;
  - vibration på iPhone (Safari stödjer det inte).
- Anti-mål:
  - att poängen läcker på TV:n eller i mobilerna utanför pauserna (det förstör avslöjandet);
  - att en video eller bild låser quizet så att quizmastern inte kommer vidare;
  - att TV-vyn blir svårläst från soffan.

## Approaches
- **Video via YouTube-länk (valt av användaren, "A").** Videon laddas upp som olistad på användarens YouTube, och länken klistras in på frågan. TV:n spelar den inbäddad. Inga stora filer på servern.
- Video som uppladdad fil: förkastat. Det kräver större lagring och längre uppladdning, och filerna måste följa med vid omstarter.
- **Filmbilder uppladdade i editorn (valt).** En skärmdump är liten och ska kunna klistras in direkt. YouTube är inget alternativ för bilder.
- **Poäng gömda utom i pauser, och gömda på servern (valt).** Servern tar bort poängen ur TV:ns och lagens vyer, i stället för att bara dölja dem i gränssnittet. Det följer principen från fas 3 att inget ska läcka i förtid.

## Delar och beslut
Användarens beslut står i fetstil, resten är mina förslag som användaren godkänt eller mina egna val (markerade *mitt val*).

### 1. Nedräkning som märks i mobilen
- När svarsfönstret har 10 sekunder kvar vibrerar mobilen kort, och sedan vid 5, 3, 2 och 1 sekund. Det fungerar på Android.
- **På iPhone (ingen vibration) pulserar och blinkar skärmen i stället de sista sekunderna.** Samma puls visas även på Android.
- *Mitt val:* bara i svarsfönstret (fas `answering`), och bara för lag som inte redan har svarat.

### 2. Gissa filmen
- **En ny grentyp:** TV:n visar en bild från en film, och lagen skriver filmens namn. Den fungerar som "Låt + frågor" med textsvar och dömning, men utan musik.
  - Typ: `film`.
  - Varje item har en bild (`image`) och en eller flera frågor (standard "Vilken film?"), med `answer`, `wrong` och `points`.
  - Items i den här typen saknar `spotifyUri`, så validering, start och "play" ska klara det. "Spela" visar bilden på TV:n i stället för att starta Spotify.
  - Filmens namn står i `title` och syns i facit. `artist` och `year` behövs inte för den här typen. *Mitt val.*
- **Power-ups:** 50/50 använder `wrong` och visar två filmtitlar. Joker och Blockerare fungerar som vanligt. *Mitt val:* inte tillåten som final.
- **Bilder i editorn:**
  - De laddas upp med filväljare eller genom att klistra in från urklipp.
  - Servern sparar dem i `DATA_DIR/media/` (på Fly-volymen) under ett namn byggt från innehållet, och visar dem på `/media/<fil>`.
  - Bara bilder (jpeg/png/webp/gif) upp till 5 MB, och bara för inloggade i editorn. *Mitt val.*
- **Export och reservläget:** exporterad JSON tar med bilderna inbäddade, och import sparar dem på servern igen. Då fungerar filmrundorna även på reservservern på datorn och efter en flytt. *Mitt val.*
- **Före facit visar TV:n bara bilden, aldrig svaret.** Mobilerna visar inte bilden (alla tittar på TV:n). *Mitt val.*

### 3. Video på TV:n
- **En valfri YouTube-länk (`video`) på vilken fråga eller låt som helst, i vilken grentyp som helst.** Den används till en hälsning eller ledtråd. *Mitt val:* högst en video per låt eller bild (fältet ligger på itemet, inte på varje fråga), eftersom alla frågor på en låt visas samtidigt.
- **När quizmastern trycker "Visa video"** visar TV:n videon i helskärm och Spotify pausas. När videon är slut återgår TV:n av sig själv till quizet, och quizmastern kan också trycka "Stäng video".
- Knappen finns i quizmastervyn när den aktuella låten eller frågan har en video.
- Mobilerna visar "Titta på TV:n" medan videon spelas.
- Videon påverkar inte spelets fas eller poäng. Den är ett lager ovanpå. *Mitt val.*
- "Visa video" går inte medan svarsfönstret är öppet eller någon har buzzat, så att ingen nedräkning tickar under videon. När videon är slut startar musiken inte av sig själv; quizmastern trycker Spela eller går vidare. *Mitt val.*
- **Första klicket:** TV-vyn får en "Starta TV-vyn"-knapp som trycks en gång när sidan öppnas, eftersom webbläsare kräver ett klick innan ljud får spelas.
- Editorn har ett fält för YouTube-länken och kontrollerar att det är en YouTube-adress.

### 4. Paus med ställning
- **Spalten med poäng på TV:n tas bort. Poängen syns bara i pauserna.**
- **"Paus" i quizmastervyn** startar en paus när som helst mellan låtar eller rundor, alltså inte medan svarsfönstret är öppet eller någon har buzzat. TV:n visar då ställningen i helskärm:
  - lagen avslöjas ett i taget, från sista plats till ledaren;
  - poängen räknas upp;
  - pilar visar vem som har klättrat eller tappat sedan förra pausen;
  - "efter runda X av Y" och "Nästa: <nästa runda>" står med.
- Quizmastern trycker "Fortsätt", och allt fortsätter där det var.
- **I mobilen:**
  - Lagen ser bara vad de fick på senaste låten (till exempel "+2"), aldrig sin totala poäng.
  - I pausen ser de "Paus – titta på TV:n" med sin placering och poäng.
  - När quizet är slut visas slutställningen.
- **Finalen:** laget måste veta hur mycket det kan satsa. Satsningsformuläret visar därför "Ni kan satsa 0–N" (lagets egen poäng). Inget annat lags poäng visas. *Mitt val.*
- **Vid facit visar TV:n vem som hade rätt, men inte poängen.** Lagen som fick poäng på låten markeras (till exempel med en bock eller "Rätt!") utan siffror. Laget ser sitt eget "+2" i mobilen. Ingen annans poäng per låt syns på TV:n eller i mobilerna, eftersom den som summerar dem annars kan räkna ut ställningen.
- **Finalens insatser** visas inte vid facit, utan först i slutställningen. En insats säger något om lagets poäng.
- **Quizmastern** ser alltid alla poäng.
- **Servern:**
  - TV:ns och lagens vyer saknar poäng utanför pausen och slutet, även poäng per låt (`reveal.awards` blir bara vilka lag som fick poäng) och finalens insatser. Laget får sin egen poäng för låten.
  - Väntläget visar lagen utan poäng.
  - Förra pausens placeringar sparas i spelläget, så att pilarna överlever en omstart.

### 5. Snyggare TV-vy
- Väntläget, rundstarten, uppspelningen, facit, pausen, Gissa filmen och slutet ses över så att de blir roligare och mer dramatiska, inom julquizets tema (granfärger, saffran och lingon).
- **Byggaren visar förslag som bilder innan något byggs, och användaren väljer.**
- Allt ska vara läsbart från soffan på en vanlig TV (1080p).

## Begränsningar
- Allt måste fungera på den driftsatta appen (fas 5): https, Fly-volymen för bilder, en maskin.
- TV-vyn körs i en vanlig webbläsare på eller kopplad till TV:n.
- YouTube-videor kräver att YouTube fungerar där quizet spelas.
- Äldre sparade rum och quiz utan de nya fälten ska fortsätta fungera.

## Lämnat åt byggaren
- Animationer och exakt layout, efter användarens val av förslag.
- Hur TV:n tar emot "Visa video" (ett fält i den publika vyn är naturligt).
- Exakta namn på nya actions.
- Hur bilden visas i editorn.
