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

/**
 * Varför 50/50 inte kan hjälpa laget just nu (undefined = den går att använda). Samma regel stoppar knappen i
 * mobilen (teamView.fiftyOff) och servern, så att ingen bränner en 50/50 som inte kan ge poäng.
 */
export function fiftyBlocked(s: GameState, teamId: string): string | undefined {
  if (s.phase !== 'playing' && s.phase !== 'answering') return '50/50 går bara medan låten spelar';
  const type = currentRound(s)?.type;
  const item = currentItem(s);
  if (type === 'journey') return '50/50 går inte i Vart är vi på väg';
  if ((type === 'lyrics' || type === 'film') && !item?.questions?.some(q => q.wrong)) return `Den här ${type === 'film' ? 'bilden' : 'låten'} har ingen 50/50`;
  if (type === 'sack' && !inSack(s, teamId)) return 'Ni är inte med i säcken längre';
  if (type === 'intro' && s.buzz.lockedOut.includes(teamId)) return 'Ni är utelåsta på den här låten';
  if (type === 'snippet' && s.clueGuesses[teamId]) return 'Ni har redan gissat';
  if (type === 'questions' || type === 'sack') {
    const qid = item?.questions?.[s.questionNo ?? 0]?.id;
    if (qid && s.texts[teamId]?.[qid] !== undefined) return 'Ni har redan svarat';
  }
  if (s.fifty.includes(teamId)) return `Ni har redan 50/50 på den här ${type === 'questions' || type === 'sack' ? 'frågan' : type === 'film' ? 'bilden' : 'låten'}`;
  return undefined;
}

/** 50/50: ledtråd för aktuell låt, bara för laget självt (se teamView). */
function fifty(s: GameState, a: Use) {
  requirePhase(s, 'playing', 'answering');
  const why = fiftyBlocked(s, a.teamId);
  if (why) throw new GameError(why);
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
