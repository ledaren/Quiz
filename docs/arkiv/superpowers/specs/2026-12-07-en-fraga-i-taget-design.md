# En fråga i taget i Låt + följdfrågor

## Varför
Under testomgången visades alla flervalsfrågor till en låt samtidigt. Det kändes inte som Kahoot, och sidan blev högre än skärmen: mobilen fick en scroll när lagen svarade, och TV:n fick en när facit visades. Johan vill ha en fråga i taget, med svaret direkt efter varje fråga.

## Mål
- Varje fråga i en `questions`-runda visas ensam på TV och mobil: den öppnas, lagen svarar och svaret visas. Sedan kommer nästa fråga. Låten spelar vidare hela tiden.
- Hela svarsvyn får plats på en mobil (375×812) och TV:n (1024×768) utan scroll.
- Sidan där man går med klipper inte långa quiznamn.

## Icke-mål
- Ljudeffekterna (tas senare).
- Fortsätt texten, Gissa julfilmen och finalen ändras inte.
- Ingen poängtavla mellan frågorna.

## Tillvägagångssätt
- **A (vald): svar direkt efter varje fråga.** Ger mest Kahoot-känsla, men kräver ett litet facitläge per fråga och fler klick för värden.
- C: frågorna en i taget, med allt facit på slutet. Det blir lugnare, men lagen får inte veta om de hade rätt förrän i slutet.

## Beslut (Johans)
- Värden stegar sig fram med knapparna Öppna fråga 1, Visa svar, Nästa fråga och till sist Visa facit.
- Svaret låses när laget trycker. När alla lag har svarat stängs frågan direkt.
- Poängen räknas vid låtens facit, som idag.
- 50/50 gäller bara den fråga som visas. Blockera gäller hela låten.
- Mobilen visar en fråga som fyller skärmen. TV:n kan aldrig scrolla.

## Lämnat till byggaren
- Hur svaret visas på TV:n per fråga. Återanvänd ChoiceBoard: rätt alternativ framhävt och lagens namn på det de valde.
- "Alla har svarat" räknar lag som är anslutna och inte blockerade.
- Värden kan fortfarande trycka Visa facit när som helst. Obesvarade frågor räknas då som fel.
