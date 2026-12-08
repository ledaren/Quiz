import { titleMatches } from '../titleMatch';
import { currentItem, currentRound, GameError, requirePhase, requireTeam, type RoundRules } from './common';

const MAX_LEN = 120;

/** Poängen för ett ledtrådssteg; steg bortom stegen får det sista värdet. */
export function cluePointsAt(points: number[], step: number): number {
  return points[Math.min(step, points.length - 1)] ?? 0;
}

/**
 * Vart är vi på väg: stegen kommer ett i taget och alla visas, även när alla lag har gissat.
 * Varje lag drar i bromsen en gång per resmål: gissningen låses vid stegets poäng och rättas
 * automatiskt mot resmålet (quizmastern kan ändra domen). Lagen får veta domen först vid facit.
 */
export const journeyRules: RoundRules = {
  usesAnswerWindow: false,
  handle(s, a) {
    if (a.type === 'nextClue') {
      requirePhase(s, 'playing');
      if (s.clueStep >= (currentItem(s)?.steps?.length ?? 1) - 1) throw new GameError('Det här är sista ledtråden');
      s.clueStep++;
      s.blocked = {};
      return true;
    }
    if (a.type === 'guessClue') {
      requirePhase(s, 'playing');
      requireTeam(s, a.teamId);
      if (s.clueGuesses[a.teamId]) throw new GameError('Ni har redan gissat');
      const text = String(a.text ?? '').trim().slice(0, MAX_LEN);
      if (!text) throw new GameError('Skriv en gissning');
      const item = currentItem(s)!;
      s.clueGuesses[a.teamId] = { text, step: s.clueStep, verdict: titleMatches(text, item.title, item.accept) ? 'right' : 'wrong', auto: true };
      return true;
    }
    if (a.type === 'judgeClue') {
      // Automatiska domar kan ändras, före och efter facit.
      requirePhase(s, 'playing', 'revealed');
      const g = s.clueGuesses[a.teamId];
      if (!g) throw new GameError('Laget har inte gissat');
      g.verdict = a.correct ? 'right' : 'wrong';
      delete g.auto;
      return true;
    }
    return false;
  },
  score(s) {
    const pts = currentRound(s)!.settings.cluePoints;
    return Object.fromEntries(Object.entries(s.clueGuesses).filter(([, g]) => g.verdict === 'right').map(([t, g]) => [t, cluePointsAt(pts, g.step)]));
  },
};
