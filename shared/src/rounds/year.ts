import { scoreYear } from '../score';
import { currentItem, currentRound, GameError, requireOpenAnswers, requireTeam, type RoundRules } from './common';

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2030;

/** Gemensam för year och nearYear: lagets årtal. */
export const handleSubmitYear: RoundRules['handle'] = (s, a) => {
  if (a.type !== 'submitYear') return false;
  requireOpenAnswers(s, a.now);
  requireTeam(s, a.teamId);
  if (!Number.isInteger(a.year) || a.year < MIN_YEAR || a.year > MAX_YEAR) {
    throw new GameError(`Årtalet måste vara ett heltal mellan ${MIN_YEAR} och ${MAX_YEAR}`);
  }
  s.answers[a.teamId] = a.year;
  return true;
};

export const yearRules: RoundRules = {
  usesAnswerWindow: true,
  handle: handleSubmitYear,
  fraction(s, teamId) {
    const y = s.answers[teamId];
    return y !== undefined && Math.abs(y - currentItem(s)!.year) <= currentRound(s)!.settings.yearTolerance ? 1 : 0;
  },
  score(s) {
    return scoreYear(s.answers, currentItem(s)!.year, currentRound(s)!.settings);
  },
};
