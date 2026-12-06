import type { NearStep, RoundSettings } from './types';

/** Närmast rätt år får closestPoints (delad närmast ger alla poäng); exakt rätt får dessutom exactBonus. */
export function scoreYear(
  answers: Record<string, number>,
  correct: number,
  settings: Pick<RoundSettings, 'closestPoints' | 'exactBonus'>,
): Record<string, number> {
  const entries = Object.entries(answers);
  if (entries.length === 0) return {};
  const best = Math.min(...entries.map(([, y]) => Math.abs(y - correct)));
  const awards: Record<string, number> = {};
  for (const [teamId, y] of entries) {
    const diff = Math.abs(y - correct);
    if (diff !== best) continue;
    awards[teamId] = settings.closestPoints + (diff === 0 ? settings.exactBonus : 0);
  }
  return awards;
}

/** Närmast året: varje lag får poäng från första raden i skalan som täcker avståndet. Bara lag med poäng tas med. */
export function scoreNearYear(answers: Record<string, number>, correct: number, scale: NearStep[]): Record<string, number> {
  const awards: Record<string, number> = {};
  for (const [teamId, y] of Object.entries(answers)) {
    const step = scale.find(r => Math.abs(y - correct) <= r.within);
    if (step && step.points > 0) awards[teamId] = step.points;
  }
  return awards;
}
