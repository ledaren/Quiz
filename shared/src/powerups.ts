import { POWERUP_KINDS, type Action, type GameState, type PowerupKind } from './types';
import { currentItem, currentRound, GameError, inSack, requirePhase, requireTeam } from './rounds';

const NONE_LEFT: Record<PowerupKind, string> = {
  joker: 'Ni har inga jokrar kvar',
  fifty: 'Ni har inga 50/50 kvar',
};

type Use = Extract<Action, { type: 'usePowerup' }>;

/**
 * Varför jokern inte kan tas just nu (undefined = den går att ta). Jokern dubblar en enda låt och tas innan laget
 * vet vad det är för låt: i rundintrot gäller den första låten, vid facit nästa. Samma regel styr knappen i
 * mobilen (teamView.jokerOff) och servern.
 */
export function jokerBlocked(s: GameState, teamId: string): string | undefined {
  const round = currentRound(s);
  if (round?.final) return 'Jokern kan inte användas i finalen';
  if (s.phase === 'roundIntro') return s.jokers.includes(teamId) ? 'Ni har redan joker på första låten' : undefined;
  if (s.threadStep) return 'Rundan är slut. Vänta till nästa runda';
  if (s.phase !== 'revealed') return 'Jokern tas innan låten börjar';
  if (s.itemIndex + 1 >= (round?.items.length ?? 0)) return 'Rundan är slut. Vänta till nästa runda';
  if (s.nextJokers?.includes(teamId)) return 'Ni har redan joker på nästa låt';
  // Tomtesäcken: bara den som spelar om sin säck kan få poäng på nästa fråga.
  const sack = round?.type === 'sack' ? s.sack?.[teamId] : undefined;
  if (sack?.status === 'stayed' && sack.rightAt === s.itemIndex) return 'Välj Fortsätt först, sedan jokern';
  if (sack && sack.status !== 'in') return 'Ni är inte med i säcken längre';
  return undefined;
}

function joker(s: GameState, a: Use) {
  const why = jokerBlocked(s, a.teamId);
  if (why) throw new GameError(why);
  if (s.phase === 'roundIntro') s.jokers.push(a.teamId);
  else (s.nextJokers ??= []).push(a.teamId);
}

/**
 * Varför 50/50 inte kan hjälpa laget just nu (undefined = den går att använda). Samma regel stoppar knappen i
 * mobilen (teamView.fiftyOff) och servern, så att ingen bränner en 50/50 som inte kan ge poäng.
 */
export function fiftyBlocked(s: GameState, teamId: string): string | undefined {
  if (s.threadStep) return '50/50 gäller bara låtarna';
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
