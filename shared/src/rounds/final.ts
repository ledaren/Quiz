import { currentItem, GameError, requirePhase, type RoundRules } from './common';
import { questionRules } from './questions';

/** Finalen: en fråga med fritt svar. Quizmastern dömer Rätt eller Fel; insatsen vinns eller förloras (game.ts). */
export const finalRules: RoundRules = {
  usesAnswerWindow: true,
  handle(s, a) {
    if (a.type === 'judgeText') {
      // Ordningen för avslöjandet sätts vid facit, så domarna måste vara klara innan dess.
      requirePhase(s, 'playing', 'answering');
      if (a.verdict !== 'right' && a.verdict !== 'wrong') throw new GameError('Finalen döms Rätt eller Fel');
    }
    return questionRules.handle(s, a);
  },
  fraction(s, teamId) {
    const q = currentItem(s)?.questions?.[0];
    return q && s.judgments[teamId]?.[q.id] === 'right' ? 1 : 0;
  },
  score: () => ({}),
};

/** Alla lämnade svar har en dom. */
export function allJudged(s: Parameters<RoundRules['score']>[0]): boolean {
  return Object.entries(s.texts).every(([t, qs]) => Object.keys(qs).every(q => s.judgments[t]?.[q]));
}
