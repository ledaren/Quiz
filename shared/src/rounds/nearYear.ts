import { scoreNearYear } from '../score';
import { currentItem, currentRound, type RoundRules } from './common';
import { handleSubmitYear } from './year';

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
