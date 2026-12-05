import { currentRound, GameError, requirePhase, requireTeam, type RoundRules } from './common';

/** Intro: första buzz pausar, quizmastern dömer muntligt svar. Poäng ges vid rätt dom, inte vid reveal. */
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
        const pts = currentRound(s)!.settings.correctPoints;
        requireTeam(s, teamId).score += pts;
        s.lastAwards = { [teamId]: pts };
        s.phase = 'revealed';
      } else {
        s.buzz = { teamId: undefined, lockedOut: [...s.buzz.lockedOut, teamId] };
        s.phase = 'playing';
      }
      return true;
    }
    return false;
  },
  score: () => ({}),
};
