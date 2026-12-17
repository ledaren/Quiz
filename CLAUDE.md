# CLAUDE.md

Julquiz: a music quiz for Christmas Eve. Teams answer on their phones, the quizmaster
runs the game and Spotify from a phone, and the TV shows the standings. `README.md`
(Swedish) describes the features; `docs/quiz-format.md` the quiz file format.

## Layout

npm workspaces, TypeScript everywhere:

- `shared/`: game logic, types, protocol and the per-audience views. Pure and tested.
- `server/`: Fastify + Socket.IO, SQLite through `node:sqlite`, Spotify, the editor API.
- `client/`: React + Vite. Styling and design tokens are in `client/src/theme.css`.

## Commands

- Fresh checkout: `npm ci`. No env files are needed.
- Tests: `npm test`, or one package with `npm test -w shared` (`server`, `client`).
- Typecheck: `npx tsc -p .` inside `shared`, `server` or `client`.
- Build: `npm run build`. There is no linter.
- Dev: `npm run dev`, then http://127.0.0.1:5173 (API on 3000).
- Dev on other ports: `HOST=127.0.0.1 PORT=<api> CLIENT_PORT=<client> npm run dev`.

Data is stored in `server/data/` in dev, so each git worktree has its own database.
Never touch the main checkout's `server/data/`: it holds the real quizzes and the
Spotify connection.

## Conventions

- UI copy, code comments and commit messages are in Swedish. Commits look like
  `fix(tv): kort beskrivning`.
- The quiz is shown on three screens: TV (readable from the sofa), phone (teams and
  quizmaster) and computer (the editor). Check the ones a change touches.
- A view must never leak answers or secrets to teams or the TV; see `shared/src/views.ts`.
- New behaviour gets tests next to the existing ones in each package's `test/`.
- Never deploy or push unless asked.

## Software factory

`/factory <feature>` runs a feature through spec, build, test gate, review and
approval. See `factory/README.md`.
