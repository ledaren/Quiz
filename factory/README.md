# Software factory

`/factory <feature>` in Claude Code: spec → build → test gate → four parallel
reviews → approver → you. Start Claude Code in the julquiz folder itself, otherwise
the skill and agents aren't found.

First time on a machine: `npm install --prefix factory` (Playwright for the
reviewers; it uses the installed Chrome).

Board: `python -m http.server 8020 --bind 127.0.0.1 --directory factory`, then
http://127.0.0.1:8020/dashboard.html

- `/factory approve <job-id>` merges a job into local `main`. Nothing is pushed.
- `/factory rework <job-id> <note>` sends it back to the builder.
- `/factory next` takes the next item in `backlog.md`.

Nothing merges by itself: see `AUTO_MERGE` in `.claude/skills/factory/SKILL.md`.

## Origin and licence

Adapted from ZazenCodes'
[software-factory-claude-code](https://github.com/zazencodes/zazencodes-season-3/tree/main/src/software-factory-claude-code),
licensed GPL-3.0. That covers `.claude/skills/factory/`, `.claude/agents/` and
`factory/dashboard.html`. Changed in December 2026: test gate, no automatic merge,
worktrees inside the repo, Playwright instead of agent-browser, Windows paths.
