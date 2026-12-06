import type { Team } from './types';

/** Placering per lag efter poäng, högst först. Lika poäng delar placering (1, 1, 3). */
export function places(teams: Pick<Team, 'id' | 'score'>[]): Record<string, number> {
  const sorted = [...teams].sort((a, b) => b.score - a.score);
  const out: Record<string, number> = {};
  sorted.forEach((t, i) => { out[t.id] = i > 0 && t.score === sorted[i - 1].score ? out[sorted[i - 1].id] : i + 1; });
  return out;
}
