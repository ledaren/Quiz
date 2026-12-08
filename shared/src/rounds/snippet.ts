import type { GameState } from '../types';
import { titleMatches } from '../titleMatch';
import { cluePointsAt } from './journey';
import { currentItem, currentRound, GameError, requirePhase, requireTeam, type RoundRules } from './common';

const MAX_LEN = 120;

/** Antal steg (allt längre klipp) i Steg-intro. */
export const snippetStepCount = (s: GameState) => currentRound(s)?.settings.snippetSteps.length ?? 1;

/** Alla anslutna lag har låst en gissning: då behöver ingen höra mer. */
export const everyoneGuessed = (s: GameState) => {
  const waiting = s.teams.filter(t => t.connected);
  return waiting.length > 0 && waiting.every(t => s.clueGuesses[t.id]);
};

/**
 * Steg-intro: låten spelas i allt längre klipp. Varje lag låser en gissning på titeln,
 * rättas automatiskt (quizmastern kan ändra domen) och får poängen för steget där gissningen låstes.
 */
export const snippetRules: RoundRules = {
  usesAnswerWindow: false,
  handle(s, a) {
    if (a.type === 'nextClue') {
      requirePhase(s, 'playing');
      if (s.clueStep >= snippetStepCount(s) - 1) throw new GameError('Det här är sista steget');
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
    const pts = currentRound(s)!.settings.snippetPoints;
    return Object.fromEntries(Object.entries(s.clueGuesses).filter(([, g]) => g.verdict === 'right').map(([t, g]) => [t, cluePointsAt(pts, g.step)]));
  },
};
