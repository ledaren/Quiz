# Jultema på TV:n Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Snö, tomtens släde och en tomte på TV-vyn mellan frågorna.

**Architecture:** En ren funktion `festive(view)` bestämmer vad som syns; en komponent `Festive` ritar egna SVG-figurer med CSS-animation bakom innehållet i `Screen.tsx`.

**Tech Stack:** React 19, CSS-animationer, Vitest (node-miljö).

**Spec:** docs/superpowers/specs/2026-12-06-jultema-tv-design.md

## Global Constraints
- Inget under låt, svar, buzz, facit eller video.
- Inget vid reducerad rörelse (den globala regeln i theme.css stänger animationer; figurerna ska dessutom döljas).
- Inga ljud. Bara TV-vyn. `pointer-events: none`, bakom innehållet.
- Egna SVG-figurer, inga lånade bilder och ingen emoji.

## Review Focus
- Video visas i lobbyn eller pausen: inget jultema (video täcker ändå, men släden får inte flyga över videon).
- Ny runda: släden flyger igen på varje ny rundintro (nyckel på rundnumret), inte bara första gången.
- Ångra från facit tillbaka till intro: släden får flyga igen, det är ofarligt.
- Paus som startas från rundintro: ställningens läge vinner.
- Långa sessioner i lobbyn: släden återkommer utan att DOM växer.

---

### Task 1: När jultemat syns

**Files:**
- Create: `client/src/festive.ts`
- Test: `client/test/festive.test.ts`

**Interfaces:**
- Produces: `export interface Festivity { snow: boolean; sleigh: 'loop' | 'once' | 'none'; gnome: boolean; key: string }` och `export function festive(v: Pick<PublicView, 'phase' | 'standings' | 'video' | 'roundNo'>): Festivity`. `key` ändras när en ny "once"-släde ska flyga (t.ex. `intro-3`, `standings-2`).

- [ ] **Step 1: Write the failing test** – `festive.test.ts`:
  - lobby → `{ snow: true, sleigh: 'loop', gnome: true }`
  - roundIntro → `{ snow: true, sleigh: 'once', gnome: false }`, och `key` skiljer mellan roundNo 1 och 2
  - standings satt (paus eller finished) → `{ snow: true, sleigh: 'once', gnome: false }`, även när phase är roundIntro
  - playing, answering, buzzed, revealed → `{ snow: false, sleigh: 'none', gnome: false }`
  - video satt i lobbyn → allt av
- [ ] **Step 2:** `npm test -w client -- festive` → FAIL (modul saknas)
- [ ] **Step 3:** Implementera `festive` i `client/src/festive.ts`.
- [ ] **Step 4:** `npm test -w client -- festive` → PASS
- [ ] **Step 5:** Commit tillsammans med Task 2.

### Task 2: Snö, släde och tomte på TV:n

**Files:**
- Create: `client/src/components/Festive.tsx`
- Modify: `client/src/pages/Screen.tsx` (rendera `<Festive view={view} />` i båda `<main className="screen…">`, direkt efter `{beams}`)
- Modify: `client/src/theme.css` (sektion "Jultema")

**Interfaces:**
- Consumes: `festive(view)` från Task 1, `reducedMotion()` från `shared-ui.tsx`.
- Produces: `export function Festive({ view }: { view: PublicView })` som returnerar `null` när inget ska synas eller vid reducerad rörelse.

- [ ] **Step 1:** `Festive` ritar: ~40 snöflingor (deterministiska positioner/storlekar/hastigheter, så att de inte hoppar vid omritning), släden som en `<svg>` med renar + släde + tomte i guld och ett gnistrande spår, och tomten som tittar upp från nederkanten. `once`: släden renderas med `key={f.key}` så att animationen går en gång per nyckel. `loop`: CSS-animation med 25 s period där flygningen tar ~6 s.
- [ ] **Step 2:** CSS: lagret `position: fixed; inset: 0; pointer-events: none; z-index: 0`, innehållet ovanpå. Vid `prefers-reduced-motion` döljs `.festive` helt.
- [ ] **Step 3:** Kontrollera i webbläsaren (rum via script): lobby med snö, släde och tomte; rundintro med släde en gång; under låt inget.
- [ ] **Step 4:** `npm test` och `npm run build -w client` → gröna.
- [ ] **Step 5: Commit**

```bash
git add client/src/festive.ts client/test/festive.test.ts client/src/components/Festive.tsx client/src/pages/Screen.tsx client/src/theme.css docs/superpowers/specs/2026-12-06-jultema-tv-design.md docs/superpowers/plans/2026-12-06-jultema-tv.md
git commit -m "feat: Christmas theme on the TV (snow, sleigh, gnome)"
```
