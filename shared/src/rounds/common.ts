import type { Action, GameState, Item, Phase, Round } from '../types';

export class GameError extends Error {}

export interface RoundRules {
  /** Typ-specifika actions. Muterar klonen och returnerar true om den hanterades. */
  handle(s: GameState, a: Action): boolean;
  /** Poäng vid reveal: teamId -> poäng. */
  score(s: GameState): Record<string, number>;
  /** Anropas när rundan startar. */
  onRoundStart?(s: GameState): void;
  /** Anropas när ett nytt lag går med under rundan. */
  onJoin?(s: GameState, teamId: string): void;
  /** Får quizmastern öppna för svar i den här typen? */
  usesAnswerWindow: boolean;
}

export const currentRound = (s: GameState): Round | undefined => s.quiz.rounds[s.roundIndex];
export const currentItem = (s: GameState): Item | undefined => currentRound(s)?.items[s.itemIndex];

export function requirePhase(s: GameState, ...phases: Phase[]) {
  if (!phases.includes(s.phase)) throw new GameError(`Går inte just nu (fas: ${s.phase})`);
}

export function requireTeam(s: GameState, teamId: string) {
  const t = s.teams.find(t => t.id === teamId);
  if (!t) throw new GameError('Okänt lag');
  return t;
}

/** Svarsfönstret måste vara öppet och deadline inte passerad. */
export function requireOpenAnswers(s: GameState, now: number) {
  requirePhase(s, 'answering');
  if (s.answersClosesAt !== undefined && now > s.answersClosesAt) throw new GameError('Tiden är ute');
}

export function resetItemState(s: GameState) {
  s.answers = {};
  s.texts = {};
  s.judgments = {};
  s.buzz = { lockedOut: [] };
  s.placements = {};
  s.lastAwards = undefined;
  s.answersClosesAt = undefined;
}

export const noRules: RoundRules = { handle: () => false, score: () => ({}), usesAnswerWindow: true };
