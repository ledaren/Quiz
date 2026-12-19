# Lagpresentationen som gala: design

Status: godkänd av Johan 2026-12-19. Det som är märkt *(förslag)* är Claudes val, inte Johans.

## Varför

Johan: "Mer show, så lägg på krutet där. Det ska tagga igång tävlingen!"
Presentationen är det sista som händer före runda 1. Efter den ska lagen vilja slå varandra.

## Mål

- Varje lag får ett eget ögonblick som bygger upp och smäller.
- Maskotarna är tecknade figurer i samma stil som tomten, inte emojier.
- Stridsropet hinner läsas och ropas.
- Sista bilden ställer lagen mot varandra.

## Ingår inte

- Emojierna på övriga ställen (mobilen, lobbyn, svaren, pallen och avslutningen) är kvar. Att låta
  figurerna komma tillbaka i avslutningen är ett naturligt nästa steg. *(förslag)*
- Inga nya ljudfiler. *(förslag)*
- Inga ändringar i hur lagen väljer maskot, eller i quizmasterns knappar.

## Får inte hända

- Att TV:n hackar.
- Att showen känns lång. Den går alltid att hoppa över med "Starta runda 1".
- Att mobilen avslöjar laget före TV:n, eller drar blicken från den.

## Vägar som övervägdes

1. **Gala med emojier.** Snabbast, men det står en platt emoji mitt i smällen.
2. **Gala med tecknade figurer.** Gemensam uppbyggnad, egen entré per figur. **Johans val.**
3. **En egen småscen per maskot.** Charmigast, men tolv små filmer, ojämnt tempo och mer mys än tagg.

## Förloppet på TV:n *(tiderna är förslag)*

**Intro, 3 s.** Mörk scen, två strålkastare sveper, "Kvällens lag!". Ljud: jingeln.

**Varje lag, 8 s:**

| Tid | Bild | Ljud |
|---|---|---|
| 0–2 s | Mörkt. Figuren som svart siluett, strålkastarna letar. "Lag 2 av 5". | trumvirvel |
| 2 s | Ljusblixt och strålar i lagfärgen. Figuren gör sin entré och namnet slår in. | cymbal |
| 3,4 s | Stridsropet stort, i versaler, under namnet. Figuren gör sin segergest. | – |
| 8 s | Nästa lag. | – |

Siluetten är stilla och visar bara formen. Utan stridsrop står namn och figur kvar, i större format.
Utan maskot (äldre lag) är siluetten ett frågetecken, och namnet får hela ytan.

**Uppställningen, står kvar tills quizmastern går vidare.** Alla lag sida vid sida, varje figur på ett
podium i sin lagfärg, under rubriken "Vem tar hem julen?". Med ett enda lag: "Då kör vi!".
Ljud: applåder. Panelerna är mörka med lagfärgad kant, inte gröna.

Fem lag tar 3 + 5 × 8 = 43 sekunder fram till uppställningen.

## Figurerna *(rörelserna är förslag)*

| Maskot | Entré | Segergest |
|---|---|---|
| Tomten | kliver upp underifrån | höjer näven |
| Renen | galopperar in från sidan | skrapar med hoven, kastar med hornen |
| Snögubben | rullar ihop av tre klot | lyfter på hatten |
| Pepparkakan | snurrar in som ett hjul | spänner armarna |
| Nissen | skuttar in | hjulbent segerdans |
| Pingvinen | magglider in | flaxar och trummar sig på bröstet |
| Granen | skjuter upp ur golvet | tänder ljusen i tur och ordning |
| Stjärnan | faller som ett stjärnfall | roterar och blixtrar |
| Räven | smyger in och hoppar fram | blinkar och viftar på svansen |
| Ugglan | flyger in och landar | vrider huvudet, breder ut vingarna |
| Julklappen | dunsar ner | locket smäller upp |
| Bjällran | svingar in | ringer så att scenen skakar |

## Mobilerna

Laget som är på scen ser "Nu är det er tur – ropa!" med sitt stridsrop, från smällen (2 s) tills
nästa lag börjar, plus en kort vibration där mobilen stöder det. Utan stridsrop: "Nu är det er tur –
jubla!". Övriga tider är lobbyn som i dag.

## Teknik

- Tiderna ligger i `shared/src/mascots.ts`. Var showen är räknas ur serverns `presentAt` i en ren,
  testad funktion som TV och mobil delar, så att en omladdad skärm hamnar rätt.
- Servern och protokollet behöver inte ändras.
- Figurerna är SVG-komponenter, en fil per figur, bakom en gemensam `MascotFigure`. Okänd maskot ger
  emojin som reserv.
- Siluetten är samma figur med svarta fyllningar via CSS, inte ett filter.
- Rörelser ändrar bara `transform` och `opacity`. Inga filter. `client/test/tvCss.test.ts` utökas så
  att den vaktar de nya figurerna.
- Bara ett lag i taget finns i sidan, och i uppställningen rör sig figurerna knappt.
- Minskad rörelse: hoppa direkt till uppställningen, som i dag.
- Trumvirveln stoppas när showen hoppas över, startas om eller när sidan lämnas. Samma sak gäller
  väntande ljud. I dag kan en cymbal komma efter att presentationen har lämnats.
- Vid omladdning mitt i ett lag spelas inga ljud i efterhand.

## Ordning

1. Hela förloppet med tre figurer: pingvinen, renen och bjällran. **Johan tittar och säger till om stilen.**
2. De nio andra figurerna.
3. Uppställningen, mobilen och kontroll av helheten.

Arbetet byggs ovanpå det som redan ligger ocommittat på `feat/premiumfigurer`. Inget committas,
slås ihop eller pushas utan Johans ord.

## Så kontrolleras det

- Tester för tidsräkningen (intro, siluett, smäll, stridsrop, slut), mobilens tur och ljudens ordning.
- Alla tolv id:n i `MASCOTS` har en figur.
- `npm test`, `npx tsc -p .` i shared, server och client, samt `npm run build`.
- Egen server på andra portar med egen `DATA_DIR`. Ett, två och fem lag, långa namn, 60 tecken
  stridsrop och lag utan stridsrop, i 1920×1080 och 1280×600, plus mobil.
- Till sist på den riktiga TV:n, vilket bara Johan kan göra.
