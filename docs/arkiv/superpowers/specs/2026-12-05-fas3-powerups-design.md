# Fas 3 – Power-ups och final (design)

Godkänd av användaren 2026-12-05. Bygger på `2026-12-05-julquiz-design.md` och fas 2 (`2026-12-05-fas2-grenar-design.md`).

## Varför
Familjen ska kunna "sabotera för andra lag" (användarens ord), få en chans att vända matchen och ha en dramatisk avslutning. Power-ups ska vara lätta att förstå i mobilen och synas på TV:n så att hela rummet reagerar.

## Mål / icke-mål / anti-mål
- Mål: Joker, Blockerare, 50/50 och en finalrunda med satsning, i alla relevanta grentyper.
- Icke-mål nu: ångra-knapp, redigera power-ups i editorn (fas 4).
- Anti-mål: att en power-up kan ge fel poäng eller låsa spelet så att quizmastern inte kommer vidare; att 50/50-ledtrådar eller insatser läcker till andra lag eller TV:n i förtid.

## Approaches
- **Gemensamt power-up-lager i spellogiken (valt).** Lagens förråd och åtgärden `usePowerup` ligger i `game.ts`. All poäng går genom en central funktion som tillämpar jokern. Finalen ersätter rundans poäng med insatsen.
- Power-ups inbyggda i varje grentyp: förkastat, eftersom det ger fem kopior av samma regler.
- Bara på klienten: förkastat, eftersom servern måste bestämma (anti-fusk, omstart).

## Regler (användarens beslut i fetstil, resten mina förslag som användaren godkänt)
- **Förråd:** `quiz.powerups = { joker, blocker, fifty }`, som standard 1 av varje. Ett lag som går med får fullt förråd. TV:n visar en kort effekt när en power-up används.
- **Joker:** används medan rundans intro visas, före första låten. Alla poäng laget får i rundan dubblas, även poäng som ges direkt (intro, röda tråden) och dömning efter facit. Max en per runda och lag. Inte i finalen.
- **Blockerare: mitt under låten.** Laget väljer ett annat lag i fas `playing` eller `answering`, men inte medan någon har buzzat. Det blockerade lagets svar på aktuell låt tas bort (årtal, textsvar med domar, placering). En trådgissning på låten blir Fel, och om den redan gett poäng dras de av. I intro blir laget utelåst. Laget kan inte göra något förrän nästa låt. Ett lag kan bara blockeras en gång per låt.
- **50/50: två alternativ från quizet.** Följdfrågor och fortsätt texten: `question.wrong`. Laget ser rätt och fel svar i alfabetisk ordning, så att ordningen inte avslöjar något. Kräver att minst en fråga på låten har `wrong`. Årtal och tidslinje: rätt decennium. Intro: första bokstaven i artist och titel. Inte i röda tråden. Används i `playing` eller `answering`, och bara laget självt ser ledtråden.
- **Final: egen finalrunda.** `round.final = true` är bara tillåtet på sista rundan och på typerna questions, lyrics, year och timeline. Före varje låt (fas `roundIntro` eller `playing`, innan svaren öppnas) satsar varje lag mellan 0 och sin aktuella poäng, som lägst 0. Ingen insats räknas som 0. Poängen ersätts av en andel `f` mellan 0 och 1 som räknas ut per grentyp:
  - questions/lyrics: andelen av låtens frågepoäng som dömts rätt (halv = halva).
  - year: 1 om svaret ligger inom `settings.yearTolerance` år (standard 0), annars 0.
  - timeline: 1 vid rätt placering, annars 0.

  Om `f = 0` får laget −insats. Annars får laget insats × f, avrundat till närmaste 0,5. Insatserna syns för andra lag och TV:n först vid facit.

## Lämnat åt byggaren
UI-layout för power-up-raden, insatsformuläret och TV-effekten (följ temat från fas 1 och 2).
