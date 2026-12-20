# Fas 5 – Driftsättning på Fly.io (design)

Godkänd av användaren 2026-12-06 ("Det låter som en idé"). Bygger på `2026-12-05-julquiz-design.md` (Hosting) och fas 1–4.

## Varför
Familjen ska kunna vara med från vilken mobil som helst, via 4G eller vilket wifi som helst, utan att quizmasterns dator behöver vara servern. Driftsättningen görs tidigt (fas 5 före fas 6) så att problem som bara syns på riktigt (https, Spotify på den publika adressen, mobiler på 4G, Flys proxy) dyker upp med gott om tid, och så att fas 6 kan provas på riktiga mobiler.

## Mål / icke-mål / anti-mål
- Mål: appen på en publik https-adress på Fly.io; data som överlever omstarter och nya versioner; en ny version ut med ett kommando; en flyttväg för quiz och Spotify från datorn; ett reservläge (lokal server) som fortfarande fungerar.
- Icke-mål: egen domän, flera servrar, automatisk driftsättning från git (det finns inget fjärrrepo).
- Anti-mål: att en främling hinner välja editorlösenordet; att servern somnar mitt i quizet; att data försvinner vid en ny version.

## Approaches
- **En Fly-maskin i Stockholm med volym för SQLite (valt).** Det matchar arkitekturen (en process, Socket.IO, node:sqlite) och är billigt.
- Flera maskiner: förkastat. Spelläget ligger i en process, och två maskiner skulle dela rum fel.
- Annan värd (t.ex. Render, Railway): förkastat. Fly.io valdes i grunddesignen, och volymer plus en region i Stockholm passar.

## Beslut (förslag godkända av användaren)
- **Byggs med:** en Dockerfile som bygger klienten och kör servern med tsx på Node 24 eller senare (node:sqlite).
- **Maskin och lagring:** en maskin i regionen `arn`, alltid igång (ingen auto-stop), med en volym monterad som `DATA_DIR`.
- **Hälsa:** Fly kontrollerar `/health` och startar om servern om den slutar svara.
- **Editorlösenordet:** sätts från en hemlig inställning hos Fly (`EDITOR_PASSWORD`) om inget lösenord finns, så att ingen annan hinner före. Utan hemligheten fungerar det som idag.
- **Proxy:** servern litar på Flys proxy (`trustProxy`), så att inloggningsgränsen räknas per person och inte för alla tillsammans.
- **Spotify:** den publika adressen + `/callback` läggs till i Spotifys dashboard. Spotify kopplas en gång i editorn på den publika adressen. Client ID kan byggas in via `VITE_SPOTIFY_CLIENT_ID`.
- **Flytt:** quizen flyttas med Exportera och Importera JSON. README:n beskriver steget.
- **Ny version:** en ny version skickas ut med `fly deploy`. README:n får ett avsnitt "Driftsättning" och ett om reservläget.
- **Användaren gör själv:** skapar ett Fly-konto (betalkort), kör `fly auth login`, lägger till redirect-URI:n i Spotify och väljer appens namn om det föreslagna är upptaget. Claude installerar flyctl och kör resten.

## Generalrep (efter fas 6, runt 17 december)
En checklista i `docs/generalrep.md`:
- 3–4 riktiga mobiler, både på 4G och wifi;
- TV-vyn på en TV;
- en mobil som tappar anslutningen;
- en omstart av servern mitt i spelet (`fly machine restart`);
- Spotify på den högtalare som ska användas;
- reservläget med lokal server på datorn.

Efter generalrepet rättas bara fel.

## Lämnat åt byggaren
Dockerfilens detaljer, `fly.toml` (ny tid för hälsokontroll, minnesstorlek), appens namn och hur checklistan ser ut.
