import { scoreNearYear } from '../score';
import { currentItem, currentRound, GameError, hurryWhenEveryoneAnswered, requireOpenAnswers, requireTeam, type RoundRules } from './common';

export const MIN_YEAR = 1900;
export const MAX_YEAR = 2030;

/** Lagets årtal. */
export const handleSubmitYear: RoundRules['handle'] = (s, a) => {
  if (a.type !== 'submitYear') return false;
  requireOpenAnswers(s, a.now);
  requireTeam(s, a.teamId);
  if (!Number.isInteger(a.year) || a.year < MIN_YEAR || a.year > MAX_YEAR) {
    throw new GameError(`Årtalet måste vara ett heltal mellan ${MIN_YEAR} och ${MAX_YEAR}`);
  }
  s.answers[a.teamId] = a.year;
  hurryWhenEveryoneAnswered(s, a.now, id => s.answers[id] !== undefined);
  return true;
};


const awards = (s: Parameters<RoundRules['score']>[0]) =>
  scoreNearYear(s.answers, currentItem(s)!.year, currentRound(s)!.settings.nearScale);

/** Närmast året: alla lag får poäng efter hur nära de själva kommer. */
export const nearYearRules: RoundRules = {
  usesAnswerWindow: true,
  handle: handleSubmitYear,
  fraction(s, teamId) {
    return awards(s)[teamId] ? 1 : 0;
  },
  score: awards,
};
