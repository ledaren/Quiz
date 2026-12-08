import type { GameState } from '../types';
import { currentItem, currentRound, GameError, requirePhase, type RoundRules } from './common';
import { questionRules } from './questions';

/** Finalen: en fråga med fritt svar. Svaren rättas automatiskt (questions.ts) och quizmastern kan ändra till Rätt eller Fel; insatsen vinns eller förloras (game.ts). */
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

/** Högsta insatsen: lagets poäng, men alltid minst rundans wagerFloor (så att även sista laget har något att spela för). */
export function maxWager(s: GameState, score: number): number {
  return Math.max(Math.floor(score), 0, currentRound(s)?.settings.wagerFloor ?? 0);
}

/** Alla lämnade svar har en dom. */
export function allJudged(s: Parameters<RoundRules['score']>[0]): boolean {
  return Object.entries(s.texts).every(([t, qs]) => Object.keys(qs).every(q => s.judgments[t]?.[q]));
}
