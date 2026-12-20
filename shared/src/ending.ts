import type { Ending, FinalStep, GameState } from './types';
import { places } from './places';

/**
 * Avslutningen: ett lag per tryck från sista plats, sedan de sista två (eller fler vid delad plats),
 * sedan vinnaren och sist prispallen. Placeringarna räknas alltid om, så en rättad poäng slår igenom.
 */
export function finalists(s: GameState): string[] {
  const place = places(s.teams);
  const second = s.teams.map(t => place[t.id]).sort((a, b) => a - b)[1] ?? 1;
  return s.teams.filter(t => place[t.id] <= second).sort((a, b) => a.name.localeCompare(b.name, 'sv')).map(t => t.id);
}

/** Nästa steg i avslutningen. Utan `from`: det första, när quizet tar slut. */
export function nextEnding(s: GameState, from?: Ending): Ending {
  const placed = from?.placed ?? [];
  if (from?.stage === 'winner' || from?.stage === 'podium' || !s.teams.length) return { stage: 'podium', placed };
  if (from?.stage === 'duel') return { stage: 'winner', placed };
  const place = places(s.teams);
  const last = finalists(s);
  const next = s.teams.filter(t => !last.includes(t.id) && !placed.includes(t.id))
    .sort((a, b) => place[b.id] - place[a.id] || a.name.localeCompare(b.name, 'sv'))[0];
  if (next) return { stage: 'place', placed: [...placed, next.id] };
  // Ett ensamt lag har ingen att slå: rakt på vinnaren.
  return { stage: last.length > 1 ? 'duel' : 'winner', placed };
}

/** Nästa steg i finalens avslöjande; undefined när bara vinnaren är kvar att visa. Kuverten öppnas i samma ordning som avslutningens placeringar. */
export function nextFinal(s: GameState): FinalStep | undefined {
  const step = s.finalStep;
  if (!step || step.stage === 'duel') return undefined;
  if (step.stage === 'answers') return { ...step, stage: 'facit' };
  if (step.stage === 'facit') return { ...step, stage: 'wagers' };
  const next = nextEnding(s, { stage: 'place', placed: step.placed });
  if (next.stage === 'place') return { stage: 'open', placed: next.placed };
  return next.stage === 'duel' ? { stage: 'duel', placed: step.placed } : undefined;
}

/** Ställningen får synas först när vinnaren har haft sin stund. Rum utan avslutning (sparade före den fanns) visar den direkt. */
export const endingDone = (s: GameState): boolean => !s.ending || s.ending.stage === 'podium';
