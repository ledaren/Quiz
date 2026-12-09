import { POWERUP_KINDS, type Action, type GameState, type PowerupKind } from './types';
import { currentItem, currentRound, GameError, inSack, requirePhase, requireTeam } from './rounds';

const NONE_LEFT: Record<PowerupKind, string> = {
  joker: 'Ni har inga jokrar kvar',
  fifty: 'Ni har inga 50/50 kvar',
};

type Use = Extract<Action, { type: 'usePowerup' }>;

/** Joker: före rundans första låt, dubbla poäng i rundan. Inte i finalen. */
function joker(s: GameState, a: Use) {
  requirePhase(s, 'roundIntro');
  if (currentRound(s)?.final) throw new GameError('Jokern kan inte användas i finalen');
  if (s.jokers.includes(a.teamId)) throw new GameError('Ni har redan joker i den här rundan');
  s.jokers.push(a.teamId);
}

/** 50/50: ledtråd för aktuell låt, bara för laget självt (se teamView). */
function fifty(s: GameState, a: Use) {
  requirePhase(s, 'playing', 'answering');
  const type = currentRound(s)?.type;
  if (type === 'journey') throw new GameError('50/50 går inte i Vart är vi på väg');
  if ((type === 'lyrics' || type === 'film') && !currentItem(s)?.questions?.some(q => q.wrong)) {
    throw new GameError('Den här låten har ingen 50/50');
  }
  if (type === 'sack' && !inSack(s, a.teamId)) throw new GameError('Ni är inte med i säcken längre');
  if (s.fifty.includes(a.teamId)) throw new GameError(`Ni har redan 50/50 på den här ${type === 'questions' || type === 'sack' ? 'frågan' : 'låten'}`);
  s.fifty.push(a.teamId);
}

/** Använder en power-up: kontrollerar förrådet, kör effekten och annonserar den. */
export function handlePowerup(s: GameState, a: Use) {
  requireTeam(s, a.teamId);
  if (currentRound(s)?.type === 'final') throw new GameError('Inga power-ups i finalen');
  const left = s.powerups[a.teamId];
  // Rum som sparats före en borttagen power-up kan ha den kvar i förrådet: den går inte att använda.
  if (!left || !POWERUP_KINDS.includes(a.kind) || !(a.kind in left)) throw new GameError('Okänd power-up');
  if (left[a.kind] <= 0) throw new GameError(NONE_LEFT[a.kind]);
  if (a.kind === 'joker') joker(s, a);
  else fifty(s, a);
  left[a.kind]--;
  s.effect = { id: (s.effect?.id ?? 0) + 1, kind: a.kind, teamId: a.teamId };
}
