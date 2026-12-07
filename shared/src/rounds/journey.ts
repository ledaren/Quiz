import { award, currentItem, currentRound, GameError, requirePhase, requireTeam, type RoundRules } from './common';

const MAX_LEN = 120;

/** Poängen för ett ledtrådssteg; steg bortom stegen får det sista värdet. */
export function cluePointsAt(points: number[], step: number): number {
  return points[Math.min(step, points.length - 1)] ?? 0;
}

/** Vart är vi på väg: stegen kommer ett i taget, en gissning per lag och resmål, låst vid stegets poäng. */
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
      s.clueGuesses[a.teamId] = { text, step: s.clueStep };
      return true;
    }
    if (a.type === 'judgeClue') {
      requirePhase(s, 'playing', 'revealed');
      const g = s.clueGuesses[a.teamId];
      if (!g) throw new GameError('Laget har inte gissat');
      if (g.verdict) throw new GameError('Gissningen är redan dömd');
      g.verdict = a.correct ? 'right' : 'wrong';
      if (a.correct) g.points = award(s, a.teamId, cluePointsAt(currentRound(s)!.settings.cluePoints, g.step));
      return true;
    }
    return false;
  },
  score: () => ({}),
};
