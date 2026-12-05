import { currentRound, GameError, requirePhase, requireTeam, type RoundRules } from './common';

const MAX_LEN = 120;

/** Röda tråden: en gissning per lag och låt; rätt ger poäng direkt, färre ju senare i rundan. */
export const threadRules: RoundRules = {
  usesAnswerWindow: false,
  handle(s, a) {
    if (a.type === 'guessThread') {
      requirePhase(s, 'playing', 'answering', 'revealed');
      requireTeam(s, a.teamId);
      const mine = s.threadGuesses.filter(g => g.teamId === a.teamId);
      if (s.threadRevealed) throw new GameError('Tråden är redan avslöjad');
      if (mine.some(g => g.verdict === 'right')) throw new GameError('Ni har redan rätt svar');
      if (mine.some(g => g.itemIndex === s.itemIndex)) throw new GameError('Ni har redan gissat på den här låten');
      const text = String(a.text ?? '').trim().slice(0, MAX_LEN);
      if (!text) throw new GameError('Skriv en gissning');
      s.threadGuesses.push({ teamId: a.teamId, itemIndex: s.itemIndex, text });
      return true;
    }
    if (a.type === 'judgeThread') {
      const g = s.threadGuesses[a.guessIndex];
      if (!g) throw new GameError('Okänd gissning');
      if (g.verdict) throw new GameError('Gissningen är redan dömd');
      if (a.correct && s.threadGuesses.some(o => o.teamId === g.teamId && o.verdict === 'right')) throw new GameError('Laget har redan rätt svar');
      g.verdict = a.correct ? 'right' : 'wrong';
      if (a.correct) {
        const pts = Math.max(currentRound(s)!.settings.maxPoints - g.itemIndex, 1);
        requireTeam(s, g.teamId).score += pts;
      }
      return true;
    }
    return false;
  },
  score: () => ({}),
};
