import { applyAction, createGame } from '../src/game';
import { validateQuiz } from '../src/quiz';
import type { Action, GameState } from '../src/types';

export const item = (id: string, year = 1990, extra: Record<string, unknown> = {}) =>
  ({ id, spotifyUri: `spotify:track:${id}`, title: `Titel ${id}`, artist: `Artist ${id}`, year, ...extra });

/** Skapar ett spel med en runda av given typ och lagen a och b, efter startRound. */
export function gameWith(round: Record<string, unknown>, teams = ['a', 'b']): GameState {
  const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'Runda', ...round }] });
  let s = createGame('ABCD', quiz);
  for (const t of teams) s = applyAction(s, { type: 'join', teamId: t, name: t.toUpperCase(), color: 'lingon' });
  return applyAction(s, { type: 'startRound' });
}

export const run = (s: GameState, ...as: Action[]) => as.reduce(applyAction, s);
export const score = (s: GameState, teamId: string) => s.teams.find(t => t.id === teamId)!.score;
