# Granskning av Julquiz som spel

*Granskad 2026-12-09 med blicken hos en tv-producent och formatutvecklare. Det här är en granskning av spelupplevelsen, inte av koden.*

**Så här testade jag.** Jag läste formatdokumentet, regel- och vytexterna och alla rundkomponenter. Sedan spelade jag `quizzes/genrep.json` från lobby till vinnarskärm, med:

- quizmasterns mobil;
- TV-vyn i 1280×720;
- fyra lag i var sin flik: Tomtarna i mobilbredd (375×812), Renarna, Mormors gäng och Kusinerna.

Alla tio rundtyperna spelades till facit. Jag provade:

- jokern i Introtävlingen, Tomtesäcken, Gissa filmen och Vart är vi på väg?;
- 50/50 i Introtävlingen, Närmast året, Låt + följdfrågor och Gissa filmen;
- två pauser: en öppen Grinch och en hemlig Grinch;
- två stölder och ett växande hjärta;
- finalen med insatserna Inget, Hälften och Allt, samt ett lag utan insats.

**Det här kunde jag inte testa:**

- *Spotify var inte kopplat.* Därför är synken mellan musik och spel otestad: att svarsrutan i Fortsätt texten öppnas när musiken tystnar, klipplängderna i Steg-intro och bakgrundsmusiken.
- *Tiderna i quizmasterns sluttabell* (15:22 totalt) kommer från en snabb körning utan musik. De går inte att använda för kalibrering.
- *Fem lag testades inte.*
- *Rumsdynamiken* bygger på bedömning, inte på riktiga människor.

Låtar, frågor och bilder är testdata och bedöms inte här. Grinchens styrka och den borttagna blockeraren är medvetna val. Förslagen rör förståelse och upplevd rättvisa, inte styrkan.

---

## 1. Helhetsbedömning

**Julquiz är redan ett riktigt tv-format i vardagsrummet.**

- Varje runda har en egen identitet.
- Facit kommer alltid med en trumvirvel.
- Flera av facit-ögonblicken håller tv-klass:
  - årtalet som vänds i Närmast året;
  - tidslinjerna som läggs ut sida vid sida;
  - bilen på resekartan;
  - finalen, som avslöjas lag för lag från sista plats.
- Rytmen är tydlig: intro → spel → facit → nästa. Quizmasterns ”en stor knapp” gör kvällen möjlig att leda med en hand.

Det som skaver är inte formaten, utan **orden runt poängen när specialregler möts**:

- Grinchens stöld visas som plus hos offret.
- Säcken visar fel värde.
- Jokern syns inte i knapparna.
- Halvrätt heter ”Rätt!”.

Det är exakt de ögonblicken som skapar gräl vid julbordet: ”Vi fick ju +3, varför står vi still?”

### Betyg i korthet

| Rundtyp | Tydlighet | Spelvärde | Kommentar |
|---|---|---|---|
| Närmast året | 4 | **5** | Alla svarar, alla åldrar kan, facit är kvällens snyggaste |
| Tidslinjen | 4 | **5** | Hitster-känsla, hela rummet ser allas linjer |
| Vart är vi på väg? | 3 | **5** | På spåret-bromsen fungerar. Introtexten är för lång |
| Introtävling | 3 | 4 | Energi, men ett felbuzz märks inte på TV:n |
| Låt + följdfrågor | 4 | 4 | Stabil. Frågetexten är för liten på TV:n |
| Fortsätt texten | 3 | 4 | Allsångsmoment. Knapptexterna byter ord tre gånger |
| Gissa filmen | 3 | 4 | Bra pausa-musiken-runda. Jokerbannern täcker bilden |
| Steg-intro | 4 | 3 | Fungerar, men överlappar Introtävlingen. Välj en per kväll |
| Tomtesäcken | **2** | 3 (kan bli 5) | Bästa spänningsidén, men sämst genomförd. Lätt att avsluta av misstag |
| Finalen | 3 | 4 | Avslöjandet är toppen. Satsningsorden är tvetydiga |
| Grinchen | 3 | 4 | Entrén sitter. Stölden visas motsägelsefullt, och den hemliga Grinchen går att räkna ut |

### De fem viktigaste insikterna

1. **Visa netto, aldrig brutto, när något dras av.**

   Problemet syns på tre ställen:
   - **Grinchens stöld:** på tidslinjens facit visar TV:n Tomtarna med ”Rätt! +3” och banderollen ”Kusinerna stal 3 poäng från Tomtarna”. Tomtarnas mobil säger ”+3 poäng!” och sedan ”stal 3 poäng från er”, men ställningen står still på 31.
   - **Introtävlingens felbuzz:** mobilen säger ”Fel svar (−1 p)”, men ingenting dras när laget har 0 p.
   - **Halvrätt:** mobilen säger ”Rätt! +2 poäng!”.

   En 10-åring läser den största siffran. Varje facit behöver en rad som säger vad laget faktiskt fick (se M1, M6, M7).

2. **Tomtesäcken är kvällens farligaste runda för quizmastern.** Efter varje fråga står huvudknappen på **”Nästa runda”** så länge inget lag aktivt har tryckt ”Fortsätt”, eftersom att stanna är förvalt. Ett snabbt tryck avslutar rundan innan lagen hunnit välja. Dessutom:
   - TV:n visar ”Stannar med 1 p” både för lag som valt och för lag som inte rört mobilen;
   - frågan i mobilen visar ”2 p” i stället för säckens värde (se M2, M3).

3. **Den hemliga Grinchen är inte hemlig med 3–4 lag.**
   - Varför: misstänktlistan är nedre halvan, avrundad uppåt. Med 3 eller 4 lag blir det alltid exakt två lag.
   - Vad som händer: Mormors gängs mobil sa ”Grinchen gömmer sig bland Kusinerna och er…”. Eftersom de själva inte fått beskedet vet de direkt att det är Kusinerna.
   - Följden: quizmasterns manus läser upp de två namnen för hela rummet, och hemligheten håller ungefär tre sekunder (se M5).

4. **Quizmastern har manus i pauserna men inte vid rundintrona.** TV-texten för Vart är vi på väg? är 40 ord. En 67-åring på soffan läser inte det på tio sekunder, men hör det om quizmastern säger det. Ge en ”Säg:”-rad per rundtyp och korta TV-texterna till en mening (se B1, B2, bilagan).

5. **Hjälpmedlen pratar ”låt” överallt.** Följande säger ”låt” även när enheten är något annat:
   - jokerraden: ”använd den nu, innan första låten!”;
   - 50/50-frågan: ”på den här låten?”;
   - Grinchens stöldknapp: ”Stjäl på den här låten”.

   Det står så även i säcken (frågor), filmen (bilder) och resan (resmål). Jokerraden låter dessutom som en uppmaning att använda jokern direkt i varje runda, inte som en regel om *när* den kan användas (se B3).

---

## 2. Rundtyp för rundtyp

Varje runda har en spelarbeskrivning i en mening, betyg 1–5 och förslag. Förslagen är märkta med ID och samlas i den prioriterade listan i avsnitt 4.

### Introtävling

**Spelarbeskrivning:** ”Känner ni igen låten? Buzza först och säg titeln – artisten också ger en extrapoäng.”

**Tydlighet 3/5**

- *Rundintrot är tydligt* på både TV och mobil.
- *Felbuzz syns inte på TV:n.* Under spel säger TV:n ”Buzza och säg titeln!”. När någon buzzar fel går TV:n direkt tillbaka till samma text, med en liten rad ”Utelåsta: Mormors gäng”. Rummet missar ögonblicket. En 10-åring i ett annat lag förstår inte varför hen plötsligt får buzza igen.
- *Ingen svarsklocka efter buzz.* Laget som buzzat kan tänka hur länge som helst, och quizmastern måste avbryta själv.
- *Felbuzz-texten stämmer inte med poängen.* Det utelåsta lagets mobil säger ”Fel svar (−1 p)”, men på 0 p dras ingenting (golvet är 0). Facit säger bara ”Inga poäng den här gången”.
- *50/50 går att trycka på* för ett utelåst lag.

**Spelvärde 4/5**

- *Det här fungerar:*
  - kvällens mest gameshow-aktiga moment, med Så ska det låta-energi;
  - TV-facit ”RÄTT – MED ARTIST! Kusinerna +4” är bra.
- *Det här skaver:*
  - en kapplöpning där ett snabbt lag kan ta allt;
  - de långsammare lagen, ofta de med 10-åringar eller 67-åringar vid mobilen, sitter mest och tittar;
  - om Grinchen tar en låt växer hjärtat nästan automatiskt, eftersom bara ett lag får poäng per låt. Det är inget fel, men quizmastern bör kunna säga det (se bilagan).

**Bär formatet innehållet?** Ja, för kända låtar med tydliga intron. Låtar som börjar med lång instrumental passar sämre. Det är en innehållsfråga och inget formatfel.

**Förslag:**
- **M6:** Skriv bara ”−1 p” när poängen faktiskt dras. Annars:

  > Fel – ni är utelåsta resten av låten.

- **B10:** Visa en TV-blixt i 1,5 s efter ett felbuzz:

  > ✗ Fel, Mormors gäng! Nu kan de andra buzza.

- **B10:** Visa en 5-sekundersklocka efter buzz på TV och i det buzzande lagets mobil:

  > Säg titeln – 5…

- **K6:** Dölj 50/50 för ett lag som är utelåst.

### Närmast året

**Spelarbeskrivning:** ”Dra reglaget till det år ni tror att låten spelades in – ju närmare, desto fler poäng.”

**Tydlighet 4/5**

- *Reglaget förstås direkt.*
- *”Lås svaret” och mobiltexten är tydliga:* ”Ni kan ändra tills tiden är ute. Har alla lag svarat blir det 5 sekunder kvar.”
- *Poängchippen är för matematiska.* ”Exakt: 5 p · ±2 år: 3 p · ±5 år: 1 p” – ”±” säger inget för en 10-åring.
- *TV:n är tom under svarsfasen.* Där står bara frågan, och poängskalan syns inte, eftersom svaren öppnas direkt när låten spelar.
- *Lag utan svar syns inte i TV-facit.* De saknas helt där, medan mobilen säger ”Ni hann inte svara”.
- *50/50 låser reglaget till ett decennium* (1950–1959), och värdet hoppar till kanten. Det fungerar, men laget ser inte varför det hoppade.

**Spelvärde 5/5**

- *Det här fungerar:*
  - alla lag svarar samtidigt;
  - mormor slår barnbarnen på 60-talet och barnbarnen tar 2010-talet;
  - TV-facit med årsvändningen och tidslinjen med lagens markörer (”Exakt! Renarna 1958 +6”) är kvällens snyggaste ögonblick.
- *Det här skaver:* ingenting som spelar roll.

**Bär formatet innehållet?** Ja, för låtar från alla decennier. Det passar målet med breda, kända låtar.

**Förslag:**
- **B2:** Byt poängchippen till:

  > Exakt: 5 p · Högst 2 år fel: 3 p · Högst 5 år fel: 1 p · Närmast av alla: +1 p

- **K4:** Visa en rad ”– ingen gissning” för lag som inte svarade, så att ingen tror att deras svar försvann.
- **K4:** Visa poängchippen också i svarsfasen, under frågan på TV:n.

### Låt + följdfrågor

**Spelarbeskrivning:** ”Låten spelar och frågorna om den dyker upp en i taget – välj rätt av fyra.”

**Tydlighet 4/5**

- *Alternativen syns bra*, och mobilen bekräftar svaret direkt: ”Rätt! Nästa fråga kommer strax.”
- *Frågan själv är liten och grå på TV:n*, medan alternativen är stora. Frågan är det viktigaste på skärmen.
- *Rundintrot säger samma sak två gånger:* ”Välj rätt av fyra alternativ” står både i meningen och i ett chip.

**Spelvärde 4/5**

- *Det här fungerar:*
  - flervalsfrågor är tillgängliga för alla åldrar;
  - ”🎉 Fullt hus – alla rätt: Tomtarna, Kusinerna” är en fin belöning, och quizmastern kan läsa upp namnen.
- *Det här skaver:* quizmastern trycker ungefär fem gånger per låt med två frågor. Varje fråga öppnas, svaret visas, sedan Nästa och sedan facit. Det är mycket knapptryck för en runda som borde flyta.

**Bär formatet innehållet?** Ja. Frågor om bandet, ursprunget och historien bakom låten passar perfekt, eftersom låten spelar i bakgrunden medan man tänker.

**Förslag:**
- **B9:** Gör frågetexten på TV:n vit och lika stor som rundtiteln, och behåll alternativen under.
- **B2:** Ta bort chippet ”Välj rätt av fyra alternativ”, eftersom meningen redan säger det.
- **K9:** Låt ”Visa svar” på fråga 1 gå direkt vidare till fråga 2 efter facit-hållet, så att två tryck blir ett.

### Fortsätt texten

**Spelarbeskrivning:** ”Musiken tystnar mitt i en rad – skriv hur raden fortsätter.”

**Tydlighet 3/5**

- *Rundintrot förbereder bra:* ”Ha mobilen redo – svarsrutan öppnas i samma stund som musiken tystnar.”
- *Knappen i mobilen byter text tre gånger på några sekunder:*
  1. ”Skriv era svar” (grå)
  2. ”Spara svar”, samtidigt som texten under säger ”Sparas automatiskt…”
  3. ”Vi är klara!”

  En 67-åring trycker ”Spara svar” och tror att det är klart, fast laget inte är markerat som klart.
- *TV:n visar inte texten före tystnaden.* I svarsfasen säger TV:n bara ”Hur fortsätter texten?”. Den som inte hörde exakt var musiken stannade har inget att gå på.
- *Halvrätt heter ”Rätt!”.* Mormors gäng fick halvrätt, och mobilen sa ”Rätt! … +2 poäng!”. TV-facit visade bara +2 utan ordet ”halvrätt”.

**Spelvärde 4/5**

- *Det här fungerar:* det är rundan där hela rummet börjar sjunga, ett Så ska det låta-ögonblick.
- *För quizmastern är rättningen lätt:* knappen ”Godkänn förslagen” plus Rätt/Halv/Fel per lag fungerar bra.
- *Stavningstoleransen kan godkänna ett annat ord.* ”på jordens mörka grund” föreslogs som rätt mot ”rund”. Quizmastern måste vara vaken.

**Bär formatet innehållet?** Ja, för låtar med raka, välkända rader. Det kräver att musiken stannar på rätt ställe, vilket jag inte kunde testa utan Spotify.

**Förslag:**
- **M7:** Vid halv poäng ska mobilen säga:

  > Halvrätt! +2 poäng

  TV-facit ska visa ”½ +2”.
- **B12:** Två knapplägen räcker:
  1. Tom ruta: knappen ”Skriv er rad” (grå).
  2. Med text: knappen ”Vi är klara!”, med raden under: ”Sparat ✓ – tryck Klara när ni är nöjda.”

  Ta bort ”Spara svar”.
- **K3:** Låt TV:n visa raden som sjöngs före tystnaden i svarsfasen. Det kräver ett valfritt fält i editorn, ”Raden före”:

  > ♪ Nu tändas tusen juleljus… ?

- **K9:** Markera de ord som skiljer sig från facit i quizmasterns lista.

### Gissa filmen

**Spelarbeskrivning:** ”Titta på bilden på TV:n och skriv vilken film den kommer från.”

**Tydlighet 3/5**

- *Rundintrot är kort och bra.* ”Prata ihop er i laget – musiken spelar så att ingen hör er” är en fin detalj för rummet.
- *Jokerbannern ”Kusinerna kör joker!” täcker själva bilden* de första tre sekunderna. Bilden är frågan.
- *Fel enhet i jokerraden.* Den säger ”innan första låten”, men det är bilder.
- *Fel enhet i 50/50-frågan:* ”Använda 50/50 på den här låten?”
- *50/50-texten pekar åt fel håll.* Den säger ”50/50: välj ett av alternativen nedan”, men de två alternativen ligger *ovanför*, som små chips ovanför svarsrutan.

**Spelvärde 4/5**

- *Det här fungerar:*
  - en runda som vilar öronen och använder en annan förmåga;
  - barnen är ofta bäst på Disney;
  - automatisk rättning med alternativa titlar (”Home alone”) fungerade.
- *Det här skaver:* 45 s per bild är långt för en stillbild man känner igen eller inte. TV-facit med bilden, titeln och lagens svar är bra.

**Bär formatet innehållet?** Ja, även för kluriga scener och filmer som inte handlar om jul.

**Förslag:**
- **M4:** Flytta joker- och 50/50-bannern till en remsa högst upp. Den får aldrig ligga över frågeytan.
- **B3:** Byt jokerraden till:

  > Vill ni använda jokern på den här rundan? Gör det nu – innan första bilden.

- **B5:** Byt 50/50-texten till:

  > 50/50: ett av de här två är rätt – tryck för att välja.

  Lägg den ovanför chipsen och gör chipsen lika stora som svarsrutan.
- Överväg 30 s svarstid som standard för film.

### Tidslinjen

**Spelarbeskrivning:** ”Lyssna och tryck var låten hör hemma på er tidslinje – före, mellan eller efter åren ni redan har.”

**Tydlighet 4/5**

- *Mobilen är utmärkt.* Streckade platser visar ”Före 1957”, ”Mellan 1957 och 2011” och ”Efter 2011”, och valet bekräftas med ✓.
- *TV:n visar alla lags linjer* och vilka som svarat.
- *Introtexten förutsätter Hitster-vana.* ”Rätt plats ger kortet” säger inget för den som inte spelat Hitster.
- *Startkortet saknas i mobilintrot.* TV:n säger ”Alla börjar med startkortet 1957”, men mobilintrot gör det inte.

**Spelvärde 5/5**

- *Det här fungerar:*
  - alla svarar på varje låt;
  - svårigheten växer naturligt när linjen blir längre;
  - facit visar årtalet, varje lags linje, var ett felplacerat kort hamnade (överstruket) och ”Rätt! +3”;
  - rummet ser direkt vem som har längst linje.

**Bär formatet innehållet?** Ja. Det kräver spridning över decennier, vilket stämmer med målet om breda låtar.

**Förslag:**
- **B2:** Byt regeltexten till:

  > Var hör låten hemma på er tidslinje – före, mellan eller efter åren ni har? Rätt plats: 3 p, och året läggs till på er linje.

  Visa startåret i mobilintrot också:

  > Alla börjar med 1957.

### Vart är vi på väg?

**Spelarbeskrivning:** ”Fem ledtrådar mot ett hemligt resmål – bromsa när ni vet; ju tidigare, desto fler poäng.”

**Tydlighet 3/5**

- *Introtexten är 40 ord i tre meningar,* plus sex chips. Ingen läser det innan quizmastern trycker vidare.
- *Under spel är det tydligt:*
  - ledtråden står både på TV och i mobilen;
  - ”★ 10 p” syns stort;
  - mobilknappen säger ”Dra i bromsen! (10 p)”.
- *Knappen tar inte hänsyn till jokern.* Mormors gäng hade joker och fick +20, men knappen sa ”(10 p)”.
- *Sista ledtråden har ingen varning.* Quizmastern trycker ”Visa facit”, och den som inte bromsat är ute.
- *Facitraderna på TV:n är små.* Raden ”ledtråd 1 · 10 p” syns inte från soffan.

**Spelvärde 5/5**

- *Det här fungerar:*
  - En trogen På spåret-hyllning.
  - Bromsbannern ”Tomtarna drog i bromsen på 10 p!” över kartan är ett riktigt tv-ögonblick.
  - Lagen som bromsat följer ändå med i ledtrådarna, så ingen sitter utanför.
- *Det här skaver:* resan är kvällens största enskilda poängsving.
  - En broms på ledtråd 1 ger 10 p. Med joker blir det 20 p, ungefär en tredjedel av ett typiskt lags hela kväll.
  - Grinchens stöld kan också träffa ett resmål.

  Det är spännande, men två resmål på samma kväll (som i genrepet) gör resan till en minifinal före finalen.
- *Det här är en risk för quizmastern:* ”Visa facit direkt” hoppar över alla återstående ledtrådar på ett tryck utan bekräftelse.

**Bär formatet innehållet?** Ja, för platser med en tydlig koppling till musiken.

**Förslag:**
- **B2:** Byt regeltexten till:

  > Fem ledtrådar, svåraste först. Bromsa när ni vet – ju tidigare, desto fler poäng. Bara en gissning.

  Ta bort chippet ”En gissning per resmål”, eftersom meningen säger det.
- **B4:** Visa jokern i knappen:

  > Dra i bromsen! (20 p med joker)

- **B8:** Visa en banner i mobilen och på TV:n vid sista ledtråden:

  > Sista ledtråden – 2 p. Bromsa nu eller aldrig!

- **B8:** Ge ”Visa facit direkt” samma dubbeltryck som de andra stängningarna:

  > Hoppa över 3 ledtrådar? Tryck igen

- **B9:** Dubbla textstorleken i facitraderna.
- Kör ett resmål per kväll (se avsnitt 3).

### Tomtesäcken

**Spelarbeskrivning:** ”Varje rätt svar fyller säcken mer – stanna och ta hem den, eller chansa vidare; svarar ni fel spricker den.”

**Tydlighet 2/5**

- *Frågan visar fel poäng.* Mobilen visar till exempel ”Vad heter Tomtens ren…? **2 p**” samtidigt som raden under säger att rätt svar ger +1 p. ”2 p” är frågans standardpoäng, inte säckens värde. Quizmasterns vy visar också ”2 p”, plus ett udda ”(0)”.
- *Poängchippen är svåra att räkna:* ”Varje rätt svar lägger 1 + 2 + 3 + 4 + 5 p i säcken”. En 10-åring räknar inte ut att säcken blir 6 p efter tre frågor.
- *Förvalet syns inte.* Efter en fråga visar TV:n ”Stannar med 1 p” för lag som inte valt något. Man kan inte skilja ett aktivt ”Stanna” från ett lag som inte hunnit titta. Quizmasterns text säger: ”Den som inte väljer stannar.”
- *Jokern syns inte i knappen.* Den säger ”Stanna – ta hem 6 p”, men med joker blev det 12 p.
- *TV-rutorna säger samma sak två gånger:* ”0 p” plus ”0 p i säcken”.

**Spelvärde 3/5 (kan bli 5)**

- *Det här fungerar:* push-your-luck är den starkaste spänningsmekaniken i hela quizet. Det är samma nerv som i Postkodmiljonären.
- *Det här skaver:*
  - *Stanna/Fortsätt-valet har ingen klocka.* Quizmastern väntar i tystnad, eller trycker för tidigt (se nästa punkt).
  - *Fällan i quizmasterns knapp.* Huvudknappen säger ”Nästa runda” så länge inget lag tryckt Fortsätt, och i genrepet slutade rundan efter 3 av 5 frågor.
  - *Lag som stannat eller spruckit sitter sysslolösa* resten av rundan.
  - *Säcken med joker gav 12 p i en runda,* en stor sving, men en rimlig belöning för mod.

**Bär formatet innehållet?** Ja, om frågorna verkligen blir svårare. Formatet kräver en stigande svårighetskurva.

**Förslag:**
- **M2:** Visa säckens värde i stället för frågepoängen, i mobil och quizmastervy:

  > Fråga 3 · säcken blir 6 p

- **M3:** Gör valet explicit och tidsatt:
  - 10-sekundersklocka efter facit;
  - mobilen visar ”Stanna (ta hem 6 p)” och ”Kör vidare (säcken blir 10 p)”;
  - quizmasterns huvudknapp är grå med texten ”Väntar på val: Tomtarna, Renarna (8 s)” tills alla valt eller klockan gått ut;
  - först därefter visas ”Nästa fråga” eller ”Nästa runda”.
- **B11:** Låt TV:n skilja på tre lägen:

  > Funderar… / Stannar ✋ 6 p / Kör vidare 🛷

- **B2:** Byt poängchippen till:

  > Säcken växer: 1 → 3 → 6 → 10 → 15 p · Fel svar tömmer den · Stanna när ni vill

- **B4:** Visa jokern i knappen:

  > Stanna – ta hem 12 p (jokern dubblar)

- **K2:** Låt utslagna lag fortsätta svara ”för äran”. Rätt svar ger 0 p men en 👻 på TV:n, så att de har något att göra.

### Steg-intro

**Spelarbeskrivning:** ”Låten spelas i allt längre klipp – skriv titeln så tidigt ni vågar; ju kortare klipp, desto fler poäng.”

**Tydlighet 4/5**

- *Stegen förstås direkt.* TV-stegen ”Steg 1 av 4 · 1 s ★ 3 p” och mobiltexten ”Gissa nu för 3 p, eller vänta… Ni har bara en gissning” är tydliga.
- *Tiden mellan klippen syns inte.* Quizmastern styr takten, och ingenting säger hur lång tid lagen har mellan klippen.
- *Lag utan gissning syns inte i facit.*

**Spelvärde 3/5**

- *Det här fungerar:*
  - mer inkluderande än Introtävlingen, eftersom alla lag gissar parallellt och ingen behöver vara snabbast på knappen;
  - den automatiska rättningen förlåter stavfel (”jingel bell rock”).
- *Det här skaver:*
  - samma förmåga som Introtävlingen, att känna igen en låt;
  - ett lag som redan gissat har inget att göra förrän facit.

**Bär formatet innehållet?** Ja, för låtar med distinkta första sekunder.

**Förslag:**
- Välj **antingen** Introtävlingen **eller** Steg-intro samma kväll (se avsnitt 3).
- **K5:** Visa en diskret nedräkning på TV:n mellan klippen, som quizmastern kan hoppa över:

  > Nästa klipp om 10 s

- **K4:** Visa ”– ingen gissning” i facit.
- **K6:** Dölj 50/50 efter att laget gissat.

### Finalen

**Spelarbeskrivning:** ”Ni ser bara kategorin – satsa så mycket ni vågar; rätt svar vinner insatsen, fel svar förlorar den.”

**Tydlighet 3/5**

- *Satsningsvyn i mobilen är tydlig.* Den visar ”Ni kan satsa 0–34 poäng”, snabbval (Inget, Hälften, Allt), ”Rätt: 34 → 51 / Fel: 34 → 17” och ”Ni ligger 2:a, 10 p efter Mormors gäng”.
- *Chippet ”Alla får satsa minst 5 p” är tvetydigt.* Ett barn läser det som ett tvång, men mobilen säger ”0–34” och ”Inget (0)”. Regeln gäller egentligen bara lag med färre än 5 p.
- *Texten om tom insats är tvetydig.* Mobilen säger ”Ingen insats ännu – utan insats står ni på 0.” En 67-åring läser det som att laget hamnar på 0 poäng.
- *Insatserna låses utan varning.* ”Visa frågan (låser insatserna)” låste trots att Kusinerna aldrig satsat. Laget fick 0 i tysthet, och quizmastervyn visade ”satsar 0” både för det och för aktiva val.
- *TV:n räknar annorlunda än quizmastervyn.* Under svaren visade TV:n ”0 av 4 lag har svarat” fast alla fyra skrivit. Quizmasterns stängknapp sa ”Säker? 4 lag har inte svarat”, medan dess egen lista visade ✓ för alla. ”Svarat” betyder ”tryckt Klara” på ett ställe och ”skrivit något” på ett annat.

**Spelvärde 4/5**

- *Det här fungerar:* avslöjandet lag för lag, från lägst till högst ställning före finalen, är rätt dramaturgi.
  - Raden ”Rätt · insats 0 · 30 → 30” fungerar.
  - Topplistan sorterar om sig i realtid.
  - ”Rätt svar: Japan” kommer sist.
  - Vinnarskärmen med konfetti och maskot avslutar kvällen fint.
- *Det här skaver – vikten:* en ledare som satsar allt och svarar rätt dubblar sin poäng (Mormors gäng 44 → 88). Finalen väger alltså lika mycket som hela kvällen före. Det är klassisk Jeopardy och fungerar, men:
  - **(a)** Det är svårt att komma ikapp en ledare som svarar rätt.
  - **(b)** Ett lag som satsar allt och svarar fel hamnar på 0. Renarna gick 33 → 0, ett hårt slut för en 10-åring på julafton.

**Bär formatet innehållet?** Ja. Frågan ska vara en där ungefär hälften av rummet kan svaret, och kategorin ska locka till satsning.

**Förslag:**
- **M8:** Byt poängchippen till:

  > Har ni under 5 p får ni ändå satsa 5

- **M8:** Byt texten om tom insats till:

  > Ni har inte satsat än. Satsar ni inget är insatsen 0 – era 34 p ligger kvar.

- **M8:** Låt quizmasterns ”Visa frågan” kräva dubbeltryck när något lag inte aktivt satsat:

  > Kusinerna har inte satsat – insatsen blir 0. Tryck igen

- **B6:** Enas om ordet:
  - Låt TV:n räkna ”har skrivit” och ”är klara” likadant som quizmastervyn.
  - Ändra stängtexten till ”Säker? 4 lag har skrivit men inte tryckt Klara. Tryck igen”.
- **B13:** Två takter per lag i avslöjandet: först ”Mormors gäng satsade … 44!” och sedan svaret och RÄTT eller FEL. Det är Jeopardys knep och dubblar spänningen.
- **K7:** Beslut efter generalrepet: ska ett fel i finalen kunna ta ett lag till 0? Ett alternativ är ”Fel: ni förlorar insatsen, men aldrig under 5 p”. Det är ett rent formatval, så bedöm det med familjen i rummet.

---

## 3. Hela kvällen

### 3.1 Körordning och tidsbudget

Tiderna nedan är uppskattningar beräknade med `shared/src/estimate.ts`, med standardsvarstider och 45 s presentation per runda. Lobby, ljudkoll och inledning tillkommer, ungefär 5 minuter.

**Förslag A – cirka 50 minuter, åtta rundor plus final**

| # | Runda | Innehåll | Tid | Typiska p | p/min |
|---|---|---|---|---|---|
| 1 | Närmast året | 4 låtar | 5:05 | 10,8 | 2,5 |
| 2 | Introtävling | 6 låtar | 5:15 | 7,2 | 1,6 |
| 3 | Låt + följdfrågor | 3 låtar × 2 frågor | 6:00 | 9,0 | 1,7 |
| | **Paus 1 – öppen Grinch** | | 2:00 | | |
| 4 | Gissa filmen | 4 bilder | 5:45 | 7,8 | 1,6 |
| 5 | Tomtesäcken | 5 frågor | 4:15 | 6,0 | 1,7 |
| 6 | Fortsätt texten | 3 låtar | 5:45 | 7,8 | 1,6 |
| | **Paus 2 – hemlig Grinch** | | 2:00 | | |
| 7 | Tidslinjen | startår + 4 låtar | 5:00 | 7,8 | 1,8 |
| 8 | Vart är vi på väg? | 1 resmål | 4:00 | 5,0 | 1,5 |
| 9 | Finalen | 1 fråga | 3:15 | (insats) | – |
| | **Summa** | | **≈ 48 min** (+ 5 min lobby) | ≈ 61 före finalen | |

**Förslag B – cirka 37 minuter, sex rundor plus final:**

1. Närmast året (4 låtar)
2. Introtävling (6 låtar)
3. **Paus 1**
4. Låt + följdfrågor (3×2)
5. Tomtesäcken (5 frågor)
6. **Paus 2**
7. Tidslinjen (startår + 4 låtar)
8. Vart är vi på väg? (1 resmål)
9. Finalen

Det blir ≈ 37 min plus lobby.

**Varför den här ordningen?**

1. **Öppna med Närmast året, inte med buzz.**
   - Alla svarar samtidigt, och alla lärer sig att mobilen fungerar.
   - Ingen förlorar på att vara långsam.
   - Det första facit, med årsvändningen, är ett ”wow”.

   Introtävlingen kommer som runda 2, när rummet är varmt och behöver energi.

2. **Akt 1 är musik och kunskap, akt 2 är variation.**
   - Filmen vilar öronen och ger barnen en chans.
   - Säcken ger nerv.
   - Fortsätt texten ger allsång.

3. **Paus 1 efter cirka 17 minuter** gör den första Grinchen till kvällens mittpunkt.

4. **Paus 2 före sista akten** gör att den hemliga Grinchen hinner verka i tre rundor.

5. **Avsluta med kvällens två bästa format,** Tidslinjen och Resan, och sedan finalen. Kvällen bygger mot slutet.

6. **Steg-intro byts mot Introtävlingen,** inte läggs till. Samma förmåga två gånger är kvällens enda upprepning. Steg-intro är snällare mot långsamma lag. Introtävlingen ger mer energi.

7. **Ett resmål per kväll.** Ett resmål tar 4 minuter och kan ge 10 p, med joker 20 p. Två resmål blir en final före finalen.

**Om editorns varning:** editorn varnar över 45 minuter (`TARGET_MINUTES.max`), medan målet är 30–60. Förslag A får alltså en varning trots att det ligger rätt (se K1).

### 3.2 Pauser och Grinchen

**Det här fungerar:**

- *Pausställningen* byggs upp från sista plats till pallen. Det är bra dramaturgi. Mobilen säger ”Paus – titta på TV:n · Ni ligger på plats 3 med 22 poäng”.
- *Quizmastern får sitt manus före släppet:* ”Säg: ’Något har smugit omkring här i kväll…’”. Den första entrén i mörker, med ögon och ”Vem är det som smyger där…? Grinchen är här!”, är kvällens bästa överraskning.
- *Stölden är en fin hemlighet:* ett ”?” på TV:n, en gripande arm och ”Grinchen har valt ett offer på den här låten… är det ni?” i alla mobiler.
- *Hjärtat är en snäll vändning,* och mobilerna förklarar det: ”💚 Ert hjärta har vuxit… Ni stjäl inte längre.”

**Det här skaver (förståelse och upplevd rättvisa, inte styrka):**

- **Stölden visas som en vinst för offret (M1).** Både TV, offrets mobil och quizmastervyn visar offrets bruttopoäng (+3) bredvid beskedet att poängen stals. Grinchens mobil säger ”Inga poäng den här gången” och direkt efter ”Ni stal 2 poäng från Tomtarna!”.
- **Den hemliga Grinchen går att räkna ut (M5).**
  - Misstänktlistan är nedre halvan, avrundat uppåt. Med 3 eller 4 lag är det alltid två lag.
  - Laget som inte fått beskedet vet direkt vem Grinchen är, och mobilen säger rakt ut ”bland Kusinerna och er”.
  - Quizmasterns manus säger namnen högt för hela rummet.
  - Det tar inte bort Grinchens styrka, men det tar bort spänningen ”vem är det?”.
- **Grinchen vet inte hur den stjäl.** Grinchens mobil säger ”Ni är Grinchen! När spelet fortsätter kan ni stjäla en gång.” Men den säger inte hur. Knappen dyker upp först senare.
- **Stöldvalet visar ingen ställning.** Valet säger ”Ni får allt laget får… Får de inga poäng går ni tomhänta”. Det visar inte lagens poäng, och valet blir slutgiltigt efter två tryck.
- **Stöldtexten står kvar.** Grinchens mobil säger ”😈 Ni stjäl från Tomtarna.” på varje låt efter stölden, i presens. Det låter som att de stjäl igen.
- **Hjärtbannern upprepas.** ”Ert hjärta har vuxit tre storlekar!” står i Grinchens mobil på varje facit resten av perioden.
- **Grinchens kika i TV:ns hörn är liten** och täcker sista raden i facitlistorna i Fortsätt texten, Filmen och Resan. Med fem lag blir det värre.

**Förslag:**

- **M1** och **M5** (se avsnitt 4).
- **B7:** Ge Grinchen instruktionen direkt:

  > Ni är Grinchen! Före en låt trycker ni ’Stjäl på den här låten’ och väljer ett lag – ni får allt de får på låten.

- **B7:** Byt texten efter stölden till:

  > Stölden är gjord – ni kan inte stjäla mer före nästa paus.

- **B7:** Visa hjärtbannern en gång och ersätt den sedan med ”💚 Hjärta”.
- **K8:** Visa poängen i stöldvalet: ”Tomtarna · 31 p · leder”.
- **B9:** Gör kikan större och lägg den i övre högra hörnet under ”Låt 1 av 3”, så att den aldrig täcker facit.

### 3.3 Hjälpmedlen: joker och 50/50

**Det här fungerar:**

- *Bekräftelsedialogerna är tydliga och ärliga:* ”Ni får dubbla poäng hela rundan, och den går inte att ångra.”
- *TV-bannern ”X kör joker!” skapar ett socialt ögonblick.*
- *🃏-märket och ”Joker aktiv – dubbla poäng den här rundan”* syns i mobilen hela rundan.

**Det här skaver:**

- **Jokerraden låter som en order.** På TV:n står ”🃏 Jokern dubblar rundans poäng – använd den nu, innan första låten!” i *varje* rundintro. Det läses som en uppmaning att använda jokern nu, inte som ”om ni vill använda den här rundan måste det ske nu”. I genrepet användes jokrarna i runda 1, 3, 7 och 9.
- **Jokerns värde varierar tiofalt mellan rundorna.** I introt ger den några få poäng, i resan upp till +20. Det är bra strategi, men bara om lagen vet om det. Ingen text hjälper dem att tänka.
- **Fel enhet:** ”låten” står i säcken, filmen och resan (B3).
- **Jokern syns inte i poängknapparna** i säcken och resan (B4).
- **Bannern täcker frågan** i säcken och filmen (M4).
- **50/50 kan användas när det inte går att få något**, till exempel efter ett felbuzz eller efter att laget redan gissat (K6).

**Förslag:**

- **B3:** I första rundintrot:

  > 🃏 Jokern dubblar en hel runda – en gång per kväll. Spara den till en runda ni är bra på!

- **B3:** I senare rundor:

  > 🃏 Vill ni köra jokern på den här rundan? Gör det nu – innan första [låten/frågan/bilden/ledtråden].

- **B3:** Byt 50/50-frågan till ”…på den här [låten/frågan/bilden]?”.

### 3.4 Poängbalans, ikappkomst och finalens vikt

- **Per minut är det jämnt.** Enligt `estimate.ts` ligger alla rundor i förslag A mellan 1,5 och 2,5 p/min. Närmast året är högst.
- **Per ögonblick är det ojämnt, och det är där kvällen avgörs:**
  - en broms på ledtråd 1 (10 p);
  - en full säck (15 p);
  - jokern (dubbelt);
  - Grinchens stöld (allt ett lag får på en låt);
  - finalen (upp till dubbelt).
- **Genrepet visade hur verktygen staplas:**
  - Mormors gäng låg sist med 16–24 p.
  - De blev Grinch och fick hjärtat.
  - De tog jokern på resan (+20) och gick upp i ledningen med 44.
  - De satsade allt i finalen och slutade på 88.

  Det är en bra historia, men den visar att *allt före resan* väger lätt.
- **Rekommendationen:**
  - Behåll Grinchen som den är.
  - Ha **ett** resmål per kväll.
  - Låt finalen vara som den är tills den har provats på riktigt (K7).

  Resan är i dag den hävstång som ger mest. Ett resmål i stället för två halverar den utan att ändra någon regel.

### 3.5 Quizmasterns arbetsbörda och felrisker

**Det här fungerar:**

- En stor knapp som alltid säger nästa steg.
- ”Ångra” finns alltid.
- Dubbeltryck vid tidig stängning: ”Säker? 2 lag har inte svarat. Tryck igen”.
- Dubbeltryck vid start utan ljudkoll.
- Rättningsförslag med ”Godkänn förslagen”.
- Sluttabellen med uppmätta tider mot uppskattade tider.

**Felrisker i ordning:**

1. **Säcken:** ”Nästa runda” efter fråga 1 (M3).
2. **Finalen:** insatserna låses trots att ett lag inte satsat (M8).
3. **Resan:** ”Visa facit direkt” hoppar över ledtrådar på ett tryck (B8).
4. **”Stäng svaren”:** sekundärknappen stänger direkt, utan det dubbeltryck som huvudknappen kräver (K10).
5. **Knappen byter text på samma ställe** (”Spela första låten” → ”Säker? …”). Dubbeltrycket skyddar, men bekräftelsen släpps efter några sekunder. Det är bra, men det betyder att andra trycket efter en paus blir ett nytt första tryck.

**Manus:** quizmastern har ”Säg:” i pauserna men inget vid rundintron (B1; färdiga rader finns i bilagan).

**Tryck per låt:**

| Runda | Tryck per låt |
|---|---|
| Närmast året, film, tidslinje | 2–3 |
| Följdfrågor | ≈ 5 |
| Steg-intro | upp till 4 klipp + facit |

Det fungerar, men följdfrågorna kan förenklas (K9).

### 3.6 Rumsdynamik

- **En mobil per lag gör en person till grindvakt.**
  - TV:n bär det mesta, och det är rätt.
  - Säckens Stanna eller Fortsätt syns dock bara i mobilen. TV:n visar ”Stannar” även för lag som inte valt.
  - Grinchens hemlighet och 50/50 är privata med flit.
  - **K11:** Lägg till en rad i pausmanuset:

    > Säg: ”Byt vem som håller i mobilen!”

    Då får 10-åringen sin tur.
- **Bra rumsdetaljer:**
  - ”Prata ihop er – musiken spelar så att ingen hör er” i filmen;
  - de andra lagens mobiler säger ”X svarar” vid buzz;
  - alla lags tidslinjer syns samtidigt på TV:n;
  - finalens topplista sorteras om live.
- **Dödtid finns där quizmastern väntar utan klocka:**
  - säckens val;
  - svaret efter en buzz;
  - Steg-introts klipp.

  Allt annat har en synlig klocka och ”5 sekunder kvar när alla svarat”. Det är rätt tempo.
- **Svarsfaserna på TV:n är tomma.**
  - Närmast året och finalen visar bara frågan och lagchips.
  - Det fungerar för koncentration, men rummet har inget att titta på.
  - Att visa poängchippen eller insatserna (”Mormors gäng satsar allt!”) under svarsfasen ger samtalsämnen.

### 3.7 Jämförelse med förebilderna

| Förebild | Lånat | Vad förebilden gör bättre |
|---|---|---|
| **På spåret** | Resan med broms, poängtrappa och karta | Bromsen *hörs* (en signal) och tar över skärmen. Facit läses upp med lagens svar i stor text. B9 och B8 tar Julquiz dit. |
| **Så ska det låta** | Buzzintrot och Fortsätt texten | Felsvaret är en egen takt: ”Nej!”, ljud och ansikte. Julquiz hoppar över den (B10). Fortsätt texten bjuder in till allsång, behåll det. |
| **Jeopardy** | Finalens satsning och avslöjande från lägst | Insatsen och svaret avslöjas i två takter (B13). Reglerna för låga poäng formuleras som en rättighet, inte som ett tvång (M8). |
| **Hitster** | Tidslinjen | Hitster lever på att ens linje växer synligt. Det gör Julquiz redan bättre än spelet, med alla linjer på TV:n. |
| **Pubquiz** | Quizmasterns roll och rundor med teman | Quizmastern *läser* reglerna högt, och det är där en 67-åring förstår. Julquiz har texten på TV:n men inget manus (B1). |

---

## 4. Prioriterad lista

Insatsen anges som **liten** (text eller en villkorsrad), **medel** (ny logik eller ny vy) eller **stor**.

### Måste före julafton

| ID | Problem | Varför det spelar roll | Förslag | Insats |
|---|---|---|---|---|
| **M1** | Grinchens stöld visas som brutto: offret ser ”Rätt! +3” och ”stal 3 poäng”, ställningen står still, och Grinchen ser ”Inga poäng den här gången” följt av ”Ni stal…”. | Offret tror att något är fel och quizmastern måste förklara mitt i facit. Rättvisan i stunden hänger på att siffrorna stämmer. | Se M1 nedan. | liten–medel |
| **M2** | Tomtesäcken: frågan visar ”2 p” (frågans standardpoäng) i stället för säckens värde, också i quizmastervyn, där det dessutom står ”(0)”. | Lagen fattar Stanna/Fortsätt-beslut på fel siffra. | Mobil: ”Fråga 3 · säcken blir 6 p”. Quizmastervy: ”Säcken: 3 → 6 p”, och ta bort ”(0)”. | liten |
| **M3** | Tomtesäcken: quizmasterns knapp visar ”Nästa runda” så länge inget lag tryckt Fortsätt. Valet har ingen klocka, och förvalet ”stanna” syns som ett val på TV:n. | Ett tryck i stressen avslutar rundan för alla. Lagen hinner inte välja och känner sig lurade. | 10 s klocka efter facit. Huvudknappen ”Väntar på val: Tomtarna, Renarna (8 s)” är grå tills alla valt eller klockan gått ut. Visa sedan ”Nästa fråga” eller ”Nästa runda”. TV: ”Funderar…” tills ett aktivt val gjorts. | medel |
| **M4** | Joker- och 50/50-bannern (3 s) täcker bilden i Gissa filmen och första frågan i säcken. | Bilden *är* frågan, och lagen förlorar sekunder. | Lägg bannern i en remsa högst upp eller i hörnet, aldrig över frågeytan. | liten |
| **M5** | Den hemliga Grinchen går att räkna ut med 3–4 lag. Misstänktlistan är nedre halvan, alltså två lag, och mobilen säger ”bland Kusinerna och er”. | Spänningen ”vem är det?” försvinner direkt. Det andra laget avslöjar det högt i rummet. | Se M5 nedan. | medel |
| **M6** | Introtävling: det utelåsta lagets mobil säger ”Fel svar (−1 p)” även när inget dras (0 p). Facit säger något annat. | ”Ni sa ju minus ett?” Små motsägelser skapar misstro mot poängen. | Skriv ”−1 p” bara när poängen faktiskt dras, annars: ”Fel – ni är utelåsta resten av låten.” | liten |
| **M7** | Fortsätt texten: halvrätt visas som ”Rätt! +2 poäng!” i mobilen och som bara +2 på TV:n. | Laget tror att quizmastern snålade med två poäng. | Mobil: ”Halvrätt! +2 poäng”. TV: ”½ +2”. | liten |
| **M8** | Finalen: (a) ”Alla får satsa minst 5 p” läses som ett tvång. (b) ”Utan insats står ni på 0” läses som att laget får 0 poäng. (c) Insatserna låses utan varning när ett lag inte satsat. | Finalen är kvällens höjdpunkt, och tvetydiga ord här kostar mest. | Se M8 nedan. | liten |

**M1 – förslag:** visa netto överallt.

- *TV, offrets rad:*

  > Rätt +3 → 😈 −3 = 0

- *Offrets mobil:*

  > Rätt – men Grinchen Kusinerna stal era 3 poäng. Ni får 0 p på den här låten.

- *Grinchens mobil:*

  > Ni stal 3 p från Tomtarna + era egna 3 p = +6 p!

- *Quizmastervyn:* ”Tomtarna +3 −3 (stulet)”.

**M5 – förslag:**

- Gör misstänktlistan till minst tre lag när det finns fyra eller fler. Med fyra lag blir det ”alla utom ledaren”, och med fem lag fungerar dagens nedre halva (tre lag) redan.
- Med tre lag: fortsätt med en öppen Grinch (laget som ligger sist), eftersom en hemlighet mellan två lag inte går att hålla.

**M8 – förslag:**

- *(a) Chippet:*

  > Har ni under 5 p får ni ändå satsa 5

- *(b) Texten om tom insats:*

  > Ni har inte satsat än. Satsar ni inget är insatsen 0 – era 34 p ligger kvar.

- *(c) Dubbeltryck i quizmastervyn:*

  > Kusinerna har inte satsat – insatsen blir 0. Tryck igen

### Bör

| ID | Problem | Varför det spelar roll | Förslag | Insats |
|---|---|---|---|---|
| **B1** | Quizmastern har inget manus vid rundintron, bara i pauserna. | Den som inte läser TV:n förstår ändå när det sägs högt. Det håller också tempot. | En ”Säg:”-rad per rundtyp i quizmastervyn (färdiga rader i bilagan). | medel |
| **B2** | Regeltexterna är för långa eller matematiska: Resan har 40 ord, Säcken ”1 + 2 + 3 + 4 + 5 p”, Närmast året ”±2 år”, Följdfrågor upprepar sig och Tidslinjen förutsätter Hitster. | Testet är 10 sekunder för både 10- och 67-åringen. | Nya texter finns under respektive runda i avsnitt 2. | liten |
| **B3** | Jokerraden ”använd den nu, innan första låten!” låter som en order och säger ”låten” i rundor utan låtar. Detsamma gäller 50/50-frågan och Grinchens stöldknapp. | Lagen bränner jokern i runda 1 och blir förvirrade av fel ord. | ”Vill ni köra jokern på den här rundan? Gör det nu – innan första [låten/frågan/bilden/ledtråden].” Första rundan: ”…Spara den till en runda ni är bra på!” Stöldknappen: ”Stjäl på den här [låten/frågan/bilden/resan]”. | liten |
| **B4** | Jokern syns inte i poängknapparna: ”Stanna – ta hem 6 p” (ger 12) och ”Dra i bromsen! (10 p)” (ger 20). | Beslutet fattas på fel siffra. | ”Stanna – ta hem 12 p (jokern dubblar)”, ”Dra i bromsen! (20 p med joker)”. | liten |
| **B5** | 50/50 i Gissa filmen: ”välj ett av alternativen nedan”, men alternativen ligger ovanför som små chips. | 67-åringen hittar dem inte. | ”50/50: ett av de här två är rätt – tryck för att välja.” Lägg texten ovanför chipsen och gör chipsen lika stora som svarsrutan. | liten |
| **B6** | ”Svarat” betyder olika saker. TV: ”0 av 4 lag har svarat”. Quizmasterns lista: ✓ för alla. Stängknappen: ”4 lag har inte svarat”. Allt samtidigt. | Quizmastern vet inte om lagen är klara. | Quizmastern ser två lägen: ✎ skrivit och ✓ klara. TV räknar ”klara”. Stängtext: ”Säker? 4 lag har skrivit men inte tryckt Klara. Tryck igen”. | liten–medel |
| **B7** | Grinchtexterna (se nedan). | Grinchen ska kunna spela sin roll utan att fråga quizmastern. | Se B7 nedan. | liten |
| **B8** | Resan: ”Visa facit direkt” saknar bekräftelse, och sista ledtråden saknar varning. | Ett tryck kan kosta ett lag chansen. | Dubbeltryck: ”Hoppa över 3 ledtrådar? Tryck igen”. Banner: ”Sista ledtråden – 2 p. Bromsa nu eller aldrig!” | liten |
| **B9** | TV-läsbarhet: Grinchens kika är liten och täcker sista facitraden, följdfrågornas frågetext är liten och grå, och resans facitrader är små. | TV:n läses på 3–4 m avstånd. | Flytta kikan till övre högra hörnet och gör den större. Gör frågetexten vit och stor. Dubbla resans radstorlek. | medel |
| **B10** | Introtävling: felbuzz märks inte på TV:n, och det finns ingen svarsklocka efter buzz. | Felsvaret är ett av gameshowens bästa ögonblick, och väntan utan klocka dödar tempot. | TV-blixt 1,5 s: ”✗ Fel, Mormors gäng! Nu kan de andra buzza.” 5 s klocka: ”Säg titeln – 5…” | medel |
| **B11** | Säcken: TV:n kan inte skilja ett aktivt val från förvalet. Det hänger ihop med M3. | Rummet vill se vem som chansar. | ”Funderar… / Stannar ✋ 6 p / Kör vidare 🛷”. | liten (med M3) |
| **B12** | Fortsätt texten: knappen byter från ”Skriv era svar” till ”Spara svar” och sedan till ”Vi är klara!”, trots autosparning. | ”Spara svar” känns som klart, och laget blir aldrig ”klart”. | Två lägen: ”Skriv er rad” (grå) och ”Vi är klara!” + ”Sparat ✓ – tryck Klara när ni är nöjda.” | liten |
| **B13** | Finalens avslöjande visar svaret, rätt eller fel och den nya poängen i samma takt. | Två takter ger dubbel spänning. | Tryck 1: ”Mormors gäng satsade … 44!” Tryck 2: svaret och RÄTT eller FEL och 44 → 88. | medel |

**B7 – förslag:**

- *Första beskedet till Grinchen:*

  > Ni är Grinchen! Före en låt trycker ni ’Stjäl på den här låten’ och väljer ett lag – ni får allt de får på låten.

- *Efter stölden:*

  > Stölden är gjord – ni kan inte stjäla mer före nästa paus.

- *Hjärtbannern:* visa den en gång, sedan bara ”💚”.

### Kan vänta

| ID | Problem | Förslag | Insats |
|---|---|---|---|
| **K1** | Editorn varnar över 45 minuter, men målet är 30–60. | Höj `TARGET_MINUTES.max` till 60, eller varna först över 55. | liten |
| **K2** | Säcken: utslagna lag och lag som stannat har inget att göra. | Låt dem svara ”för äran”, med 0 p och 👻 på TV:n vid rätt svar. | medel |
| **K3** | Fortsätt texten: TV:n visar inte raden före tystnaden. | Ett valfritt editorfält ”Raden före”, visat som ”♪ … ?” i svarsfasen. | medel |
| **K4** | Lag utan svar saknas i TV-facit (Närmast året, Steg-intro), och poängchippen syns inte i svarsfasen. | En rad ”– ingen gissning” och chippen under frågan. | liten |
| **K5** | Steg-intro: ingen synlig tid mellan klippen. | Diskret ”Nästa klipp om 10 s” som quizmastern kan hoppa över. | medel |
| **K6** | 50/50 kan tryckas när det inte går att få poäng (utelåst, redan gissat). | Dölj 50/50 i de lägena. | liten |
| **K7** | Finalen kan ta ett lag till 0 (Renarna 33 → 0). | Beslut efter generalrepet: ”Fel: ni förlorar insatsen, men aldrig under 5 p”? | liten |
| **K8** | Grinchens stöldval visar inte lagens poäng. | ”Tomtarna · 31 p · leder”. | liten |
| **K9** | Följdfrågor kostar ungefär 5 tryck per låt. Rättningsförslag godkänner närliggande ord (”grund” för ”rund”). | Slå ihop ”Visa svar” med ”Nästa fråga”. Markera ord som skiljer sig från facit i quizmasterns lista. | medel |
| **K10** | ”Stäng svaren” (sekundärknappen) stänger utan dubbeltryck, till skillnad från huvudknappen. | Samma dubbeltryck som huvudknappen. | liten |
| **K11** | En person håller lagets mobil hela kvällen. | Lägg till i pausmanuset: ”Säg: ’Byt vem som håller i mobilen!’” | liten |

---

## Bilaga A – ”Säg:”-rader för rundintron (B1)

Varje rad är skriven för att sägas högt på cirka 10 sekunder och förstås av både 10- och 67-åringen.

- **Närmast året:** ”Gissa året! Dra reglaget i mobilen till det år ni tror att låten spelades in. Pricka exakt så får ni fem poäng – och laget som kommer närmast får en bonus.”
- **Introtävling:** ”Introtävling! Känner ni igen låten – tryck BUZZ och ropa titeln. Artisten också ger en extrapoäng. Men buzzar ni fel får ni vänta ut låten.”
- **Låt + följdfrågor:** ”Nu spelar en låt, och frågorna om den dyker upp i mobilen en i taget. Välj ett av fyra svar. Alla rätt på en låt ger bonus.”
- **Fortsätt texten:** ”Sjung med! Musiken tystnar mitt i en rad – skriv hur den fortsätter. Halvrätt ger halva poängen.”
- **Gissa filmen:** ”Titta på TV:n – vilken film är bilden från? Skriv i mobilen, och viska, så att grannlaget inte hör!”
- **Tomtesäcken:** ”Tomtesäcken! Säcken växer för varje rätt svar: 1, 3, 6, 10, 15 poäng. Efter varje fråga väljer ni: stanna och ta hem säcken – eller chansa vidare. Svarar ni fel spricker den.”
- **Steg-intro:** ”Ni hör en sekund av en låt. Vet ni – skriv titeln direkt för tre poäng. Annars väntar ni på längre klipp, men då blir det färre poäng. En gissning per låt!”
- **Tidslinjen:** ”Tidslinjen! Alla börjar med ett år. För varje låt trycker ni var den hör hemma – före, mellan eller efter åren ni har. Rätt plats ger tre poäng, och året läggs till.”
- **Vart är vi på väg?:** ”Vart är vi på väg? Fem ledtrådar, svåraste först. Bromsa när ni tror att ni vet – direkt ger tio poäng, sista ledtråden bara två. Bara en gissning!”
- **Finalen:** ”Finalen! Ni ser bara kategorin. Satsa så mycket ni vågar av era poäng – rätt svar vinner insatsen, fel svar förlorar den.”
- **Tillägg i första Grinch-pausen:** ”Vinner Grinchen en låt helt själv växer hjärtat – då får de poängen en gång till, men slutar stjäla.”

## Bilaga B – testlogg i korthet

**Ställning efter varje block:**

| Efter | Tomtarna | Renarna | Mormors gäng | Kusinerna |
|---|---|---|---|---|
| Runda 5 | ≈ 21 | 17 | 16 | 16 |
| Runda 7 | 31 | 24 | 21 | 22 |
| Tidslinjen | 34 | 27 | 24 | 28 |
| Resmål 1 | 34 | 33 | 44 (+20 med joker) | 30 |
| Final | 51 (satsade 17, rätt) | 0 (satsade 33, fel) | **88** (satsade 44, rätt) | 30 (satsade inget, rätt) |

**Grinchar:**

- Paus 1 gav en öppen Grinch: Mormors gäng, som låg sist. De stal 2 p från Tomtarna i Steg-intro och fick hjärtat på nästa låt.
- Paus 2 gav en hemlig Grinch bland ”Kusinerna och Mormors gäng”. Det blev Kusinerna, som stal 3 p från Tomtarna på tidslinjens första låt.

**Skärmdumpar:** finns i sessionens gemensamma anteckningsmapp under `granskning-skarmdumpar/`. Där ligger rundintron, lägen mitt i spelet och facit för Fortsätt texten, Gissa filmen, paus 2, Tidslinjen, Resan och Finalen. Skärmdumparna från runda 1–5 togs under samma session men sparades inte separat.
