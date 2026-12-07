import { scoreNearYear } from '../score';
import type { GameState } from '../types';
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

/** Laget eller lagen vars gissning ligger närmast rätt år (tomt om ingen har svarat). */
export function closestTeams(s: GameState): string[] {
  const year = currentItem(s)!.year;
  const entries = Object.entries(s.answers);
  if (!entries.length) return [];
  const best = Math.min(...entries.map(([, y]) => Math.abs(y - year)));
  return entries.filter(([, y]) => Math.abs(y - year) === best).map(([t]) => t);
}

/** Skalan för hur nära laget själv kom, plus bonus till den eller de som kom närmast. */
function awards(s: GameState) {
  const set = currentRound(s)!.settings;
  const out = scoreNearYear(s.answers, currentItem(s)!.year, set.nearScale);
  if (set.closestBonus > 0) for (const t of closestTeams(s)) out[t] = (out[t] ?? 0) + set.closestBonus;
  return out;
}

/** Närmast året: alla lag får poäng efter hur nära de själva kommer, och den som kom närmast får bonus. */
export const nearYearRules: RoundRules = {
  usesAnswerWindow: true,
  handle: handleSubmitYear,
  fraction(s, teamId) {
    return awards(s)[teamId] ? 1 : 0;
  },
  score: awards,
};
