import type { Action, GameState, PowerupKind } from './types';
import { currentRound, GameError, requirePhase, requireTeam } from './rounds';

const NONE_LEFT: Record<PowerupKind, string> = {
  joker: 'Ni har inga jokrar kvar',
  blocker: 'Ni har inga blockerare kvar',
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

/** Använder en power-up: kontrollerar förrådet, kör effekten och annonserar den. */
export function handlePowerup(s: GameState, a: Use) {
  requireTeam(s, a.teamId);
  const left = s.powerups[a.teamId];
  if (!left || !(a.kind in left)) throw new GameError('Okänd power-up');
  if (left[a.kind] <= 0) throw new GameError(NONE_LEFT[a.kind]);
  if (a.kind === 'joker') joker(s, a);
  else throw new GameError('Den här power-upen finns inte än');
  left[a.kind]--;
  s.effect = { id: (s.effect?.id ?? 0) + 1, kind: a.kind, teamId: a.teamId, ...(a.targetId ? { targetId: a.targetId } : {}) };
}
