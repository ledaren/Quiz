# Quizformat (JSON)

Ett quiz är en JSON-fil som laddas in på startsidan. Exempel med en runda av varje typ: [`quizzes/exempel.json`](../quizzes/exempel.json). Låtadresserna och frågorna i exemplet är platshållare: byt dem mot låtar från din egen spellista och kontrollera fakta.

```json
{
  "id": "julquiz-2026",
  "title": "Julquiz 2026",
  "powerups": { "joker": 1, "fifty": 1 },
  "rounds": [ { "id": "r1", "type": "nearYear", "title": "Närmast året", "items": [ … ] } ]
}
```

## Gemensamt för alla låtar (`items[]`)

| Fält | Krävs | Betydelse |
|------|-------|-----------|
| `id` | ja | Unikt inom rundan. |
| `spotifyUri` | ja (frivillig i finalen; i Vart är vi på väg ligger den per steg) | `spotify:track:…`. Från länken `https://open.spotify.com/track/ABC?si=…` blir det `spotify:track:ABC`. |
| `title`, `artist` | ja | Visas som facit. Vart är vi på väg behöver bara `title`; i finalen är båda frivilliga. |
| `year` | ja (inte i Vart är vi på väg och finalen) | Originalåret (Spotify visar ofta samlingsskivans år). |
| `startMs` | nej | Var låten börjar spela, i millisekunder (standard 0). |
| `clipMs` | nej | Pausa automatiskt efter så många millisekunder. |

## Rundtyper

### `nearYear` – Närmast året
Alla lag gissar vilket år **den här inspelningen** kom ut (för en cover alltså coverns år) med en slider. Svaren öppnas när låten börjar spela, så lagen kan gissa medan de lyssnar; med `"openOnPlay": false` trycker quizmastern **Öppna för svar** som förr.

Varje lag får poäng efter hur nära det själv kom, enligt `nearScale`. Förval: exakt 5 p, inom 2 år 3 p, inom 5 år 1 p. Laget som kom närmast av alla får dessutom `closestBonus` (1), även om det hamnade utanför skalan; vid delad förstaplats får alla de lagen bonusen. 50/50 låser slidern till rätt decennium. TV:n visar lagens gissningar på en tidslinje vid facit, och det eller de lag som kom närmast märks med "Närmast!" (eller "Exakt!").

### `intro` – Introtävling
Lagen buzzar. Första buzz pausar musiken, och laget säger låtens **titel** (titeln räcker). Du dömer det muntliga svaret:
- **Rätt titel** ger `correctPoints` (3) och visar facit.
- **Titel + artist** ger dessutom `artistBonus` (+1). Knappen syns inte om bonusen är 0.
- **Fel** låser ute laget för låten och musiken fortsätter. Vid facit kostar varje fel buzz `wrongPenalty` (1), men aldrig så att laget hamnar under 0. Jokern dubblar inte avdraget.

TV:n visar vid facit om laget tog artisten och vad fel buzzar kostade.

### `questions` – Låt + följdfrågor (flerval)
Varje låt har `questions` med rätt svar och exakt tre felaktiga alternativ:

```json
"questions": [{ "id": "film", "text": "Vilken film?", "answer": "Love Actually", "wrongs": ["Titanic", "Grease", "Notting Hill"], "points": 1 }]
```

`id` och `points` är frivilliga; `points` är 2 om inget anges. De fyra alternativen måste vara olika. De blandas i en fast ordning (samma i mobilen, på TV:n och hos dig, även efter omladdning) och visas som fyra färgknappar med ▲ ◆ ● ■. Svaren rättas automatiskt: rätt alternativ ger frågans poäng, inget dömande behövs.

Frågorna handlar om historien bakom låten. Låten är därför känd från början: titel, artist och år står stort på TV:n i 4 sekunder och ligger sedan kvar som en skylt överst. Svaret på en fråga får alltså inte stå i titeln, artisten eller årtalet.

Frågorna visas en i taget medan låten spelar vidare:
1. Första frågan öppnas av sig själv efter presentationen (`openOnPlay`, standard på; annars står låten kvar tills du trycker **Öppna fråga 1**). Frågan visas på TV:n och i mobilerna. Svarstid 20 s. Medan en fråga är öppen sänks musiken till 60 % så att lagen kan läsa och prata; vid svaret går den upp igen (enheter som inte låter Spotify ändra volymen spelar på som vanligt).
2. Lagets svar låses vid första trycket. När alla anslutna lag har svarat stängs frågan direkt.
3. **Visa svar.** TV:n visar rätt alternativ och vilka lag som valde vad. Mobilen visar Rätt eller Fel.
4. **Nästa fråga** öppnar nästa fråga direkt. Efter sista frågan finns inget extra steg: **Visa svar och poäng** visar svaret, ✓ eller ✗ för varje fråga och poängen i samma bild.

Poängen räknas när sista svaret visas. Ett lag som har alla frågor rätt på en låt med minst två frågor får dessutom `fullHouseBonus` (1 p, 0 = av), och TV:n visar "Fullt hus". Jokern dubblar även bonusen.

### `lyrics` – Fortsätt texten
En fråga med fritt svar: `"questions": [{ "answer": "på jordens mörka rund", "wrong": "i stugan varm och god" }]` (frågetexten blir "Hur fortsätter texten?" om du inte anger `text`; `wrong` är alternativet som visas vid 50/50). `pauseMs` krävs: positionen i låten där musiken stannar, efter `startMs`. Frågan ger 4 p om inget annat anges (halvrätt ger hälften). Svarstid 40 s.

Rundintrot säger åt lagen att ha mobilen redo, och medan låten spelar står det i mobilen och på TV:n att svarsrutan öppnas när musiken tystnar. När musiken stannar vid `pauseMs` öppnas svaren av sig själva (utan Spotify trycker du **Öppna för svar**). Lagen skriver raden och trycker **Vi är klara!**.

Du ser ett förslag på dom för varje svar, markerat med guldkant. Förslaget jämför orden med facit och godtar små stavfel: nästan hela raden ger Rätt, ungefär halva ger Halv, annars Fel. **Godkänn förslagen** dömer alla på en gång; ändra sedan det som inte stämmer. Vid facit visas raden stort på TV:n och musiken spelar från 3 s före pausen, så att alla hör upptakten och sedan rätt rad. "Spela igen" gör samma sak.

### `film` – Gissa filmen
Vilken film som helst, inte bara julfilmer – gärna en skärmdump där det inte är självklart vilken film det är. Varje film har en bild (`image`, uppladdad i editorn) och en fråga med fritt svar och valfritt `wrong` för 50/50. Rätt film ger 3 p. Svaren öppnas när bilden visas (med `openOnPlay: false` trycker du **Öppna för svar**). Svarstid 45 s, så att laget hinner prata ihop sig; **Vi är klara!** kortar tiden som vanligt.

Svaren rättas automatiskt mot filmens namn (`title`) och titlarna i `accept` (t.ex. `["The Lion King"]` för Lejonkungen). Stora och små bokstäver, skiljetecken och små stavfel spelar ingen roll. Du kan ändra domen före och efter facit.

Medan bilden visas spelar quizets bakgrundsmusik (`backgroundMusic`) på sänkt volym, så att lagen kan diskutera utan att grannlaget hör. Har filmen en egen låt (`spotifyUri`, `startMs`, `song` som etikett i editorn) spelas den i stället, också sänkt. Musiken tystnar vid facit. Utan spellista och låt är det tyst.

### `timeline` – Tidslinje
Minst 2 låtar. Den första är startkortet och dess år visas för alla. Alla lag delar en tidslinje, en ljusslinga med årtal på TV:n. För varje följande låt väljer alla lag samtidigt en lucka (A, B, C …) på slingan: lagen kan välja när låten börjar (stängs av med `openOnPlay: false`, då trycker du **Öppna för svar**). Svarstid 45 s. Rätt lucka ger `cardPoints` (3).

Under trumvirveln visar TV:n lagens figurer under luckorna de valde. Vid facit tänds låtens årtal på sin plats, och poängen kommer under figurerna. Årtalet läggs till för alla, även när ingen hade rätt. Nio låtar (startkortet och åtta till) är det mesta som syns bra på TV:n.

### `journey` – Vart är vi på väg?
1–8 resmål. Varje resmål har `title` (svaret) och `steps`: 2–5 steg, det svåraste först. Varje steg har en ledtråd `clue` (högst 160 tecken) och kan ha en egen låt (`spotifyUri`, `startMs`) som spelas när steget visas. `song` är låtens namn och används bara som etikett i editorn – spelarna ser det aldrig. Ett steg kan också ha en bild (`image`, samma format som i Gissa filmen: `/media/…` eller en inbäddad data-URL) som visas på TV:n bredvid ledtråden. På TV:n kör Quizmastern släden över en by: ett hus per ledtråd med stegets poäng på taket, och lagen hoppar av på taket när de bromsar.

Upplägget följer resan i På spåret: ledtrådarna går från riktigt svår (10 p) till nästan självklar (2 p), och alla ledtrådar visas även när alla lag har gissat. Varje lag har en gissning per resmål. Laget skriver resmålet och trycker **Dra i bromsen!** – då hörs en nödbroms och TV:n visar vilket lag som bromsade och på hur många poäng, men inte vad de gissade. Gissningen rättas automatiskt mot `title` och svaren i `accept` (t.ex. `["NYC"]` för New York), med samma tolerans för stavfel som Steg-intro. Quizmastern ser domen direkt och kan ändra den före och efter facit; lagen får veta den, och poängen, först vid facit.

Musiken spelar hela vägen: ett steg med egen låt spelar den låten (som inte behöver ha med resmålet att göra), och ett steg utan låt spelar quizets bakgrundsmusik (`backgroundMusic`) på sänkt volym. Spellistan fortsätter från steg till steg i stället för att börja om. Utan spellista är steg utan låt tysta.

```json
{ "id": "new-york", "title": "New York", "steps": [
  { "clue": "En kopparkvinna med fackla hälsar alla båtar välkomna.", "spotifyUri": "spotify:track:…", "startMs": 30000, "song": "Eartha Kitt – Santa Baby" },
  { "clue": "Gula taxibilar och Times Square.", "spotifyUri": "spotify:track:…", "startMs": 30000, "song": "The Pogues – Fairytale of New York" }
] }
```

Stegen kommer ett i taget när du trycker Nästa ledtråd. Varje lag har **en** gissning per resmål, och den låses vid stegets poäng: `cluePoints` (standard `[10, 8, 6, 4, 2]`), där steg bortom listan får det sista värdet. Gissningen rättas automatiskt; du kan ändra domen till Rätt eller Fel, före eller efter facit. Poängen delas ut vid facit. TV:n visar vilka lag som bromsat och på hur många poäng, men inte vad de gissat, förrän vid facit. En video kan bara visas efter facit. 50/50 går inte att använda.

### `sack` – Tomtesäcken
Minst två frågor, gärna allt svårare. Varje fråga är en flervalsfråga: `questions` med exakt en fråga som har `text`, `answer` och tre `wrongs`. En låt (`spotifyUri`, `startMs`, `title`, `artist`) är frivillig och spelas när frågan visas.

```json
{ "id": "s1", "questions": [ { "id": "q", "text": "Vem sjunger Last Christmas?", "answer": "Wham!", "wrongs": ["Roxette", "Queen", "ABBA"] } ] }
```

Alla lag börjar i säcken. Svaren öppnas när frågan visas och stängs när alla lag som är kvar har svarat. Rätt svar lägger frågans värde i lagets säck (`sackPoints`, standard `[1, 2, 3, 4, 5]`; frågor bortom listan får det sista värdet). Fel svar eller inget svar spräcker säcken och laget går tomhänt ur rundan. Efter facit väljer varje lag i mobilen **Stanna** (ta hem potten) eller **Fortsätt** (spela om potten på nästa fråga). Valen visas på TV:n först när alla har valt, och det finns ingen klocka. Går quizmastern vidare ändå stannar lagen som inte har valt. Ett lag kan ändra sig tills nästa fråga visas. På sista frågan tas allt som är kvar i säcken hem. När inget lag är kvar i säcken hoppar rundan över resten av frågorna.

En joker dubblar frågans värde, inte hela potten. Vid facit kan bara lag som valt Fortsätt ta den på nästa fråga, och den som ändrar sig till Stanna får tillbaka den. Lag som lämnat säcken kan inte ta 50/50.

### `snippet` – Steg-intro
Låtar som i introt (`spotifyUri`, `startMs`, `title`, `artist`, `year`). `accept` är frivilligt: andra titlar som också räknas som rätt, t.ex. en svensk titel.

```json
{ "id": "s1", "spotifyUri": "spotify:track:…", "startMs": 0, "title": "Last Christmas", "artist": "Wham!", "year": 1984, "accept": ["Sista julen"] }
```

Låten spelas i allt längre klipp från `startMs`: `snippetSteps` (standard `[1000, 3000, 6000, 12000]` ms). Quizmastern trycker **Nästa klipp** för nästa steg, och **Spela igen** spelar om det aktuella klippet. Varje lag har **en** gissning per låt och skriver titeln i mobilen. Gissningen låses vid stegets poäng: `snippetPoints` (standard `[4, 3, 2, 1]`; steg bortom listan får det sista värdet).

Gissningen rättas direkt mot `title` och `accept`. Stora och små bokstäver, accenter, skiljetecken, "the" i början, parenteser och tillägg efter " - " (t.ex. "Remastered") spelar ingen roll. Små stavfel godtas: 1 fel i titlar upp till 7 tecken, 2 upp till 13 och 3 i längre. Hela titeln inbäddad i en längre gissning ("Last Christmas med Wham") räknas också. Quizmastern ser domen direkt och kan ändra den, före och efter facit; lagen ser den först vid facit. Facit kommer alltid när quizmastern trycker **Visa facit**, även om alla lag har gissat. Vid facit spelas låten från `startMs` utan stopp.

50/50 visar titelns första bokstav och antal ord. Spotify behöver en kort stund för att starta, så de allra kortaste klippen kan bli något kortare än angivet – provlyssna i editorn.

### `thread` – Röda tråden
3–6 låtar som har något gemensamt. Rundan har `thread` (krävs, högst 80 tecken): vad låtarna har gemensamt. `threadAccept` är frivilligt: andra svar som också räknas som rätt.

```json
{ "id": "trad", "type": "thread", "title": "Röda tråden", "thread": "Alla har en färg i titeln", "threadAccept": ["färger"],
  "items": [{ "id": "t1", "spotifyUri": "spotify:track:…", "title": "Purple Rain", "artist": "Prince", "year": 1984, "threadWord": "Purple" }] }
```

1. Låten spelas och alla lag skriver titeln i mobilen (`correctPoints`, 3 p). Svaren rättas mot `title` och `accept` som i Steg-intro, och du kan ändra domen.
2. Vid facit hängs låten upp på tråden på TV:n, så att lagen kan jämföra låtarna.
3. I mobilen finns rutan **Röda tråden** hela rundan. Lagen kan skriva och ändra sin gissning när de vill. Det ger inget extra att vara tidig.
4. Efter sista låten får lagen 30 sekunder på sig att skriva eller ändra. Sedan dömer du gissningarna (säkra träffar är redan godkända) och visar tråden. Rätt ger `threadPoints` (3 p).

Ingen annan än laget självt och quizmastern ser en gissning innan tråden visas. `threadWord` är frivilligt: ordet i titeln eller artisten som stryks under när tråden visas. Jokern och 50/50 gäller bara låtarna, inte bonusen.

### `final` – Finalen
Sista rundan, och högst en. Den har `category` (krävs, högst 80 tecken) och exakt ett item med en fråga. Låten är valfri:

```json
{ "id": "final", "type": "final", "title": "Finalen", "category": "Julfilmer",
  "items": [{ "id": "f1", "questions": [{ "text": "Vilken film …?", "answer": "Ensam hemma" }] }] }
```

Som finalfrågan i Jeopardy:
1. Rundintrot visar kategorin och ställningen. Varje lag satsar 0 till sin poäng – men alla får satsa minst `wagerFloor` (5), så att även sista laget har något att spela för (fel svar kan då ge minuspoäng; `0` = som i Jeopardy). Mobilen visar vad insatsen betyder ("Rätt: 12 → 17 · Fel: 12 → 7") och lagets läge ("Ni ligger 2:a, 4 p efter Tomtarna"). Insatsen kan ändras tills du visar frågan.
2. Frågan visas och lagen skriver ett svar (svarstid 45 s). Har finalen ingen egen låt spelar quizets bakgrundsmusik på sänkt volym medan lagen funderar; den tystnar när svaren stängs.
3. Svaren rättas automatiskt mot facit och svaren i `accept` (små stavfel går bra). Du ser domarna och kan ändra till Rätt eller Fel innan du avslöjar.
4. Lagen avslöjas ett i taget, från lägst poäng (vid lika poäng i bokstavsordning). Du trycker tre gånger per lag: insatsen, svaret och sedan Rätt eller Fel med den nya poängen. Rätt ger insatsen, fel eller inget svar tar den.
5. När alla lag är avslöjade visas rätt svar. Sedan kommer avslutningen, ett steg per tryck: ett lag i taget från sista plats, lagen som är kvar, vinnaren (med *We Are the Champions* om Spotify är kopplat) och sist prispallen.

Inga power-ups i finalen.

## Borttagna rundtyper
`year` (Vilket år), `clues` (Ledtrådar) och flaggan `"final": true` finns inte längre. Ett quiz som använder dem laddas inte; felet säger vad du ska använda i stället: Närmast året eller Tidslinjen för `year`, Vart är vi på väg för `clues`, och en runda av typen `final` sist i stället för flaggan.

Tips: flaggemoji (🇸🇪) visas som bokstäver i Windows, så undvik dem om TV-vyn körs på en Windows-dator.

## Bakgrundsmusik (`backgroundMusic`, frivilligt)
En Spotify-spellista som spelas blandat på sänkt volym (cirka 65 %) i pausen och när vinnarlåten har spelat klart. I lobbyn startar och tystar quizmastern den med **Spela** och **Tysta**. Musiken börjar med en ny låt varje gång, och ingen låt kommer igen förrän hela listan har spelats. Spotifys egna listor får servern inte läsa; då börjar musiken på en ny, slumpad plats bland de 50 första låtarna varje gång. Vill du vara helt säker på att ingen låt kommer igen: kopiera låtarna till en egen spellista och använd den. Volymen återställs innan nästa quizlåt startar, och en paus mitt i en runda tystnar när quizmastern trycker Fortsätt. I editorn klistrar du in länken (`https://open.spotify.com/playlist/…`); i JSON sparas den som `"backgroundMusic": "spotify:playlist:…"`.

## När alla har svarat
- Flerval och Tomtesäcken: frågan stängs direkt (svaren är låsta). I Tomtesäcken räknas bara lagen som är kvar i säcken.
- Närmast året och Tidslinjen: när alla anslutna lag som får svara har svarat blir det 5 sekunder kvar att ändra sig. I Närmast året räknas svarstiden från att låten börjar.
- Fortsätt texten, Gissa filmen och finalen: svaren sparas medan lagen skriver, så där räknas bara knappen **Vi är klara!** i mobilen. När alla är klara blir det 5 sekunder kvar. Ett lag som ändrar sitt svar efteråt är inte klart längre.

När svaren stängs (tiden ute, alla har svarat eller quizmastern stänger) går spelet vidare av sig självt:
- Flerval: svaret och vilka lag som valde vad visas direkt. Nästa fråga öppnas sedan av sig själv; efter sista frågan visas också poängen.
- Tomtesäcken: facit direkt; lagen väljer sedan Stanna eller Fortsätt.
- Närmast året och Tidslinjen: trumvirvel och facit direkt, med poängen utdelade. Ångra tar tillbaka facit.
- Fritext och finalen: TV:n visar "Svaren är inne – quizmastern rättar" och quizmasterns knapp blir Visa facit (eller Avslöja i finalen). Svaren öppnas aldrig igen av misstag.

Vid facit visar TV:n varje lags poäng på låten som "+N" (🃏 med joker). Totalställningen visas fortfarande bara i pauserna och i slutet.

## Pauser i körschemat (`pauseBefore`, frivilligt)
`"pauseBefore": true` på en runda ger en paus innan rundan börjar: när quizmastern trycker **Nästa runda** visar TV:n ställningen direkt, med bakgrundsmusik om quizet har en spellista. Gäller inte första rundan (då finns ingen ställning). I editorn är det rutan **Paus före rundan**. Quizmastern kan fortfarande ta en extra paus med **Paus – visa ställningen**, och **Ångra** tar bort en paus som kom för tidigt.

## Grinchen
I varje paus väljs en Grinch, som gäller fram till nästa paus. **Första gången** blir laget som ligger sist Grinchen, öppet för alla (vid delad sistaplats laget som kommer först i namnordning). **Från andra pausen** är Grinchen **hemlig**: den väljs bland lagen i nedre halvan, men alltid bland minst tre lag och aldrig ledaren (med fyra lag: alla utom ledaren), och bara laget självt och quizmastern vet vem det är. Valet räknas fram ur spelläget, så samma läge ger samma Grinch (och Ångra ändrar den inte). Med tre lag eller färre räcker det inte till en hemlighet, så då är Grinchen öppen som första gången. Det blir ingen Grinch om alla har lika många poäng, om bara ett lag spelar eller inför finalen – efter första Grinchen säger TV:n då varför (”Grinchen sover” eller ”har gått hem”).

- **Förebud** – innan Grinchen har visat sig första gången händer det små saker på TV:n en stund efter facit, allt tydligare: vid andra facit fladdrar julslingan och rummet, vid tredje öppnas ett par gula ögon i ett hörn, och från femte facit (varannan gång) plockar en lurvig grön hand en lampa ur julslingan – högst fyra, och de kommer inte tillbaka. Ett svagt surr och ett tyst fniss hörs. Inga förebud i finalen, med bara ett lag eller med `prefers-reduced-motion`.
- **Entrén** – när ställningen är klar trycker quizmastern **Släpp in Grinchen 😈**.
  - **Första gången** byggs det upp i några sekunder: julslingan på TV:n flimrar och slocknar lampa för lampa, och i mörkret öppnas ett par gula ögon som letar längs ställningen och stannar på laget som ligger sist – dess rad lyser upp i mörkret. Sedan tassar Grinchen in på tå – stannar halvvägs och spanar ut mot publiken – och tar över laget, och reglerna står kvar på TV:n tills quizmastern trycker **Fortsätt** (eller någon klickar på TV:n). Reglerna nämner bara stölden; hjärtat är en överraskning tills det växer. Mobilerna blir mörka samtidigt som TV:n och visar samma gula ögon – alla lag ser likadant, så ingen vet vem det blir. När namnet stämplas in på TV:n tonar de andra mobilerna upp, och Grinch-lagets mobil visar Grinchen och vibrerar (där mobilen kan).
  - **Senare pauser** har en helskärm utan uppbyggnad, som försvinner av sig själv efter några sekunder: ”Någon har blivit Grinchen!”. När Grinchen är hemlig visas de misstänkta lagen som lika stora kort, med ”Vem? Det är hemligt.”. När den är öppen visas laget, och är det samma lag igen står det ”Grinchen stannar kvar!”.
  - Med `prefers-reduced-motion` blir första entrén en stillbild direkt, utan uppbyggnad.
  - **Fortsätt utan entré** hoppar över scenen, men Grinchen gäller ändå.
- **Mobilerna i pausen** – Grinch-laget får veta att det är Grinchen (”i hemlighet” när den är hemlig). De andra lagen ser vem Grinchen är – eller vilka lag den gömmer sig bland – och att den en gång kan ta allt ett lag får på en låt.
- **Quizmasterns manus** – i pausen visar quizmasterns skärm vem Grinchen blir redan före insläppet, och en rad att läsa upp: en teaser före första entrén, reglerna efter den, och vad som händer i senare pauser (utan att avslöja en hemlig Grinch).
- **Stölden** – en gång får Grinchen välja ett lag i mobilen, före en låt avgörs (i flervalet innan låtens första svar visas). Grinchen får då **allt** laget får på den låten, och laget förlorar lika mycket. Får laget inga poäng går Grinchen tomhänt. Stölden är **hemlig till facit**: TV:n visar direkt ”Grinchen har valt ett offer! Vem? Det visar sig vid facit.” på hela skärmen i några sekunder – en lurvig grön arm far in och rycker med sig en skylt med ett frågetecken (utan rörelse bara figuren och texten) – och de andra lagens mobiler frågar ”är det ni?”. Bara Grinchen själv och quizmastern vet vilket lag det gäller. En hemlig Grinchs stöld avslöjar inte heller vem som stjäl: det får man veta vid facit på den låten. Därefter är Grinchen känd. På sista låten före nästa paus (eller finalen) påminns Grinchen i mobilen om att det är sista chansen, och quizmastern ser att stölden inte är använd.
- **Hjärtat växer** – får Grinchen ensam flest poäng på en låt (delad förstaplats räcker inte) får laget låtens poäng en gång till. En stöld på samma låt blir då av, och Grinchen stjäl inte mer före nästa paus. Det kan hända en gång per Grinch.
- **Vid facit** på en låt där Grinchen slog till visar TV:n först en helskärm i några sekunder – ”Tomtenissarna var Grinchen! De tog 3 poäng från Granbarren.” – och sedan resultattavlan. Mobilerna väntar lika länge. På tavlan står det bestulna lagets poäng överstrukna, med en rad om Grinchen i lagets egen rad. När hjärtat växer står raden hos Grinch-laget, och hjärtat slår tre slag i takt med ljudet.
- Stölden och hjärtat räknas om när quizmastern dömer efter facit, och Ångra tar tillbaka dem. Valet att stjäla står kvar, precis som lagets svar.
- Under spelet syns Grinchen inte på TV:n mellan de här ögonblicken.

## Power-ups (`powerups`, frivilligt)
Antal av varje per lag, standard 1: `"powerups": { "joker": 1, "fifty": 1 }`. Sätt 0 för att stänga av en. (Blockeraren är borttagen: en gammal `"blocker"`-rad ignoreras.)

- **Joker** – dubbla poäng på en enda låt (fråga, bild eller resmål), även poäng du delar ut direkt och dömning efter facit. Laget tar den innan låten börjar: när rundans intro visas (gäller första låten) eller när facit visas (gäller nästa låt i rundan). Inte i finalen.
- **50/50** – används medan låten spelas eller svaren är öppna. Bara laget självt ser ledtråden: flerval och Tomtesäcken döljer två av de felaktiga alternativen på frågan som visas (50/50 kan tas igen på nästa fråga); fortsätt texten och Gissa filmen visar rätt svar och `wrong` (utan `wrong` går 50/50 inte att använda); årtal och tidslinje visar rätt decennium; intro och Steg-intro visar titelns första bokstav och hur många ord den har. Går inte i Vart är vi på väg.

## Inställningar (`settings`, alla frivilliga)

| Fält | Standard | Gäller |
|------|----------|--------|
| `answerSeconds` | 30 (20 för questions, 40 för lyrics, 45 för timeline, film och final) | nearYear, questions, sack, lyrics, film, timeline, thread, final |
| `correctPoints` | 3 | intro och thread: rätt titel |
| `threadPoints` | 3 | thread: bonus för den röda tråden (0 = ingen bonus) |
| `artistBonus` | 1 | intro: extra när laget också säger artisten (0 = av) |
| `wrongPenalty` | 1 | intro: avdrag för fel buzz, dras vid facit och aldrig under 0 (0 = av) |
| `cardPoints` | 3 | timeline |
| `wagerFloor` | 5 | final: alla får satsa minst så här många poäng, även med färre (0 = högst sin poäng) |
| `cluePoints` | `[10, 8, 6, 4, 2]` | journey: 1–6 positiva heltal, poäng per ledtrådssteg |
| `sackPoints` | `[1, 2, 3, 4, 5]` | sack: 1–10 positiva heltal, vad varje fråga lägger i säcken |
| `snippetSteps` | `[1000, 3000, 6000, 12000]` | snippet: 2–6 allt längre klipplängder i ms, 500–60000 |
| `snippetPoints` | `[4, 3, 2, 1]` | snippet: 1–6 positiva heltal, poäng per steg |
| `closestBonus` | 1 | nearYear: extra till laget som kom närmast (0 = av) |
| `openOnPlay` | true | nearYear, timeline, questions, film och thread: svaren (första frågan) öppnas när låten börjar spela eller bilden visas |
| `fullHouseBonus` | 1 | questions: extra för alla rätt på en låt med minst två frågor (0 = av) |
| `nearScale` | `[{"within":0,"points":5},{"within":2,"points":3},{"within":5,"points":1}]` | nearYear: 1–5 rader, första raden vars `within` ≥ avståndet ger `points` |
| `sliderMin`, `sliderMax` | 1950, 2025 (vidgas automatiskt så att rundans låtar ryms) | nearYear: sliderns intervall, inom 1900–2030; anger du egna måste låtarnas år rymmas |

Du kan alltid justera poäng med + och − i quizmastervyn.
