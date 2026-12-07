import { currentRound, GameError, requirePhase, requireTeam, type RoundRules } from './common';

/**
 * Intro: första buzz pausar, quizmastern dömer det muntliga svaret. Titeln räcker för rätt; artisten ger bonus.
 * Rätt dom går direkt till facit (game.ts). En fel buzz låser ute laget och kostar wrongPenalty vid facit.
 */
export const introRules: RoundRules = {
  usesAnswerWindow: false,
  handle(s, a) {
    if (a.type === 'buzz') {
      requireTeam(s, a.teamId);
      if (s.phase === 'buzzed') throw new GameError('Någon hann före');
      requirePhase(s, 'playing');
      if (s.buzz.lockedOut.includes(a.teamId)) throw new GameError('Ni är utelåsta på den här låten');
      s.buzz.teamId = a.teamId;
      s.phase = 'buzzed';
      return true;
    }
    if (a.type === 'judgeBuzz') {
      requirePhase(s, 'buzzed');
      const teamId = s.buzz.teamId;
      if (!teamId) throw new GameError('Ingen har buzzat');
      if (a.correct) {
        // Facit med poängen sätts av game.ts när domen är rätt.
        s.buzz.artist = !!a.artist && currentRound(s)!.settings.artistBonus > 0;
      } else {
        s.buzz = { ...s.buzz, teamId: undefined, lockedOut: [...s.buzz.lockedOut, teamId], wrong: [...(s.buzz.wrong ?? []), teamId] };
        s.phase = 'playing';
      }
      return true;
    }
    return false;
  },
  /** Vid facit: vinnaren (om någon) får titel- och artistpoäng, fel buzzar kostar – men aldrig under 0. */
  score(s) {
    const set = currentRound(s)!.settings;
    const awards: Record<string, number> = {};
    for (const t of s.buzz.wrong ?? []) {
      const cost = Math.min(set.wrongPenalty, Math.max(requireTeam(s, t).score, 0));
      if (cost > 0) awards[t] = -cost;
    }
    const winner = s.phase === 'buzzed' ? s.buzz.teamId : undefined;
    if (winner) awards[winner] = set.correctPoints + (s.buzz.artist ? set.artistBonus : 0);
    return awards;
  },
};
