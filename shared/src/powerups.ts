import type { Action, GameState, PowerupKind } from './types';
import { currentItem, currentRound, GameError, inSack, requirePhase, requireTeam, snippetStepCount } from './rounds';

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

/** Blockerare: mitt under låten tas mållagets svar bort och laget kan inte svara förrän nästa låt. */
function blocker(s: GameState, a: Use) {
  requirePhase(s, 'playing', 'answering');
  const target = a.targetId;
  if (!target || !s.teams.some(t => t.id === target)) throw new GameError('Välj ett lag att blockera');
  if (target === a.teamId) throw new GameError('Ni kan inte blockera er själva');
  const type = currentRound(s)?.type;
  if (s.blocked[target]) throw new GameError(`Laget är redan blockerat på ${type === 'journey' ? 'den här ledtråden' : type === 'snippet' ? 'det här steget' : 'den här låten'}`);
  if (currentRound(s)?.type === 'sack' && !inSack(s, target)) throw new GameError('Laget är inte med i säcken längre');
  if (type === 'journey' || type === 'snippet') {
    // Ingen ska förlora sin enda gissning, och ingen blockerare ska slösas bort.
    const steps = type === 'snippet' ? snippetStepCount(s) : currentItem(s)?.steps?.length ?? 1;
    if (s.clueStep >= steps - 1) throw new GameError(type === 'snippet' ? 'Går inte på sista steget' : 'Går inte på sista ledtråden');
    if (s.clueGuesses[target]) throw new GameError('Laget har redan gissat');
  }
  s.blocked[target] = a.teamId;
  delete s.answers[target];
  delete s.texts[target];
  delete s.judgments[target];
  delete s.placements[target];
  if (!s.buzz.lockedOut.includes(target)) s.buzz.lockedOut.push(target);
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
  if (s.blocked[a.teamId]) throw new GameError('Ni är blockerade på den här låten');
  const left = s.powerups[a.teamId];
  if (!left || !(a.kind in left)) throw new GameError('Okänd power-up');
  if (left[a.kind] <= 0) throw new GameError(NONE_LEFT[a.kind]);
  if (a.kind === 'joker') joker(s, a);
  else if (a.kind === 'blocker') blocker(s, a);
  else fifty(s, a);
  left[a.kind]--;
  s.effect = { id: (s.effect?.id ?? 0) + 1, kind: a.kind, teamId: a.teamId, ...(a.targetId ? { targetId: a.targetId } : {}) };
}
