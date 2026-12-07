import type { NearStep } from './types';

/** Närmast året: varje lag får poäng från första raden i skalan som täcker avståndet. Bara lag med poäng tas med. */
export function scoreNearYear(answers: Record<string, number>, correct: number, scale: NearStep[]): Record<string, number> {
  const awards: Record<string, number> = {};
  for (const [teamId, y] of Object.entries(answers)) {
    const step = scale.find(r => Math.abs(y - correct) <= r.within);
    if (step && step.points > 0) awards[teamId] = step.points;
  }
  return awards;
}
