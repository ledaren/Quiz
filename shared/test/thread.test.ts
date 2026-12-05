import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import type { GameState } from '../src/types';
import { gameWith, item, run, score } from './helpers';

const thread = (n = 5, settings: Record<string, unknown> = {}) =>
  run(gameWith({ type: 'thread', thread: 'Kalle Anka', settings, items: Array.from({ length: n }, (_, i) => item(`s${i}`)) }), { type: 'play' });
const toSong = (s: GameState, idx: number) => { for (let i = 0; i < idx; i++) s = run(s, { type: 'reveal' }, { type: 'next' }); return s; };
const lastGuess = (s: GameState) => s.threadGuesses.length - 1;

describe('red thread', () => {
  it('a right guess during song 1 of 5 gives 5 points', () => {
    let s = applyAction(thread(), { type: 'guessThread', teamId: 'a', text: 'Kalle Anka' });
    s = applyAction(s, { type: 'judgeThread', guessIndex: lastGuess(s), correct: true });
    expect(score(s, 'a')).toBe(5);
    expect(s.threadGuesses[0].verdict).toBe('right');
  });

  it('a right guess during song 3 gives 3 points', () => {
    let s = applyAction(toSong(thread(), 2), { type: 'guessThread', teamId: 'a', text: 'Kalle' });
    s = applyAction(s, { type: 'judgeThread', guessIndex: lastGuess(s), correct: true });
    expect(score(s, 'a')).toBe(3);
  });

  it('never gives less than 1 point', () => {
    let s = applyAction(toSong(thread(7, { maxPoints: 5 }), 6), { type: 'guessThread', teamId: 'a', text: 'x' });
    s = applyAction(s, { type: 'judgeThread', guessIndex: lastGuess(s), correct: true });
    expect(score(s, 'a')).toBe(1);
  });

  it('allows one guess per team and song', () => {
    const s = applyAction(thread(), { type: 'guessThread', teamId: 'a', text: 'x' });
    expect(() => applyAction(s, { type: 'guessThread', teamId: 'a', text: 'y' })).toThrow(GameError);
  });

  it('a wrong guess lets the team try again on the next song', () => {
    let s = applyAction(thread(), { type: 'guessThread', teamId: 'a', text: 'x' });
    s = applyAction(s, { type: 'judgeThread', guessIndex: 0, correct: false });
    s = toSong(s, 1);
    expect(applyAction(s, { type: 'guessThread', teamId: 'a', text: 'y' }).threadGuesses).toHaveLength(2);
  });

  it('rejects guesses after a right guess', () => {
    let s = applyAction(thread(), { type: 'guessThread', teamId: 'a', text: 'Kalle Anka' });
    s = toSong(applyAction(s, { type: 'judgeThread', guessIndex: 0, correct: true }), 1);
    expect(() => applyAction(s, { type: 'guessThread', teamId: 'a', text: 'igen' })).toThrow(/redan/);
  });

  it('cannot judge a guess twice', () => {
    const s = run(thread(), { type: 'guessThread', teamId: 'a', text: 'x' }, { type: 'judgeThread', guessIndex: 0, correct: true });
    expect(() => applyAction(s, { type: 'judgeThread', guessIndex: 0, correct: true })).toThrow(GameError);
  });

  it('reveals the thread on the last song', () => {
    let s = toSong(thread(2), 1);
    expect(s.threadRevealed).toBeFalsy();
    s = applyAction(s, { type: 'reveal' });
    expect(s.threadRevealed).toBe(true);
    expect(s.lastAwards).toEqual({});
  });

  it('rejects guesses once the thread is revealed', () => {
    const s = applyAction(toSong(thread(2), 1), { type: 'reveal' });
    expect(() => applyAction(s, { type: 'guessThread', teamId: 'a', text: 'Kalle Anka' })).toThrow(GameError);
  });

  it('keeps guesses across songs within the round', () => {
    const s = toSong(applyAction(thread(), { type: 'guessThread', teamId: 'a', text: 'x' }), 1);
    expect(s.threadGuesses).toHaveLength(1);
  });

  it('a team can only be judged right once in a round', () => {
    let s = applyAction(thread(), { type: 'guessThread', teamId: 'a', text: 'Kalle Anka' });
    s = toSong(s, 1);
    s = applyAction(s, { type: 'guessThread', teamId: 'a', text: 'Kalle Anka' });
    s = applyAction(s, { type: 'judgeThread', guessIndex: 0, correct: true });
    expect(() => applyAction(s, { type: 'judgeThread', guessIndex: 1, correct: true })).toThrow(GameError);
    expect(score(s, 'a')).toBe(5);
  });
});
