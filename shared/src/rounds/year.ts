import { scoreYear } from '../score';
import { currentItem, currentRound, GameError, requireOpenAnswers, requireTeam, type RoundRules } from './common';

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2030;

export const yearRules: RoundRules = {
  usesAnswerWindow: true,
  handle(s, a) {
    if (a.type !== 'submitYear') return false;
    requireOpenAnswers(s, a.now);
    requireTeam(s, a.teamId);
    if (!Number.isInteger(a.year) || a.year < MIN_YEAR || a.year > MAX_YEAR) {
      throw new GameError(`Årtalet måste vara ett heltal mellan ${MIN_YEAR} och ${MAX_YEAR}`);
    }
    s.answers[a.teamId] = a.year;
    return true;
  },
  score(s) {
    return scoreYear(s.answers, currentItem(s)!.year, currentRound(s)!.settings);
  },
};
