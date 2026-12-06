import { describe, it, expect } from 'vitest';
import { applyAction, normalizeState } from '../src/game';
import { cluePointsAt, hostView, publicView, teamView } from '../src';
import type { GameState } from '../src/types';
import { gameWith, run, score } from './helpers';

const rebus = (id: string, clues = ['🎅', '🎄', '⭐']) => ({ id, title: `Svar ${id}`, clues });
const game = (items = [rebus('c1'), rebus('c2')], settings?: Record<string, unknown>) =>
  gameWith({ type: 'clues', items, ...(settings ? { settings } : {}) });
const playing = (s = game()) => run(s, { type: 'play' });
const guess = (teamId: string, text = 'Tomten') => ({ type: 'guessClue' as const, teamId, text });
const judge = (teamId: string, correct: boolean) => ({ type: 'judgeClue' as const, teamId, correct });
const next = { type: 'nextClue' as const };
const block = (teamId: string, targetId: string) => ({ type: 'usePowerup' as const, teamId, kind: 'blocker' as const, targetId });
const undo = { type: 'undo' as const, now: 0 };

describe('Ledtrådar', () => {
  it('starts on the first clue and steps to the last', () => {
    const s = playing();
    expect(s.phase).toBe('playing');
    expect(s.clueStep).toBe(0);
    const s2 = run(s, next, next);
    expect(s2.clueStep).toBe(2);
    expect(() => applyAction(s2, next)).toThrow(/sista ledtråden/);
  });

  it('takes one guess per team, locked at the current step', () => {
    const s = run(playing(), next, guess('a', '  Tomten  '));
    expect(s.clueGuesses.a).toEqual({ text: 'Tomten', step: 1 });
    expect(() => applyAction(s, guess('a', 'Annat'))).toThrow(/redan gissat/);
    expect(() => applyAction(s, guess('b', '   '))).toThrow(/Skriv en gissning/);
    expect(run(s, guess('b', 'x'.repeat(130))).clueGuesses.b.text).toHaveLength(120);
  });

  it('takes guesses only while playing', () => {
    expect(() => applyAction(game(), guess('a'))).toThrow();
    expect(() => applyAction(run(playing(), { type: 'reveal' }), guess('a'))).toThrow();
  });

  it('gives the step points for a right guess, with the joker', () => {
    const s = run(playing(), next, guess('a'), guess('b'), judge('a', true), judge('b', false));
    expect(score(s, 'a')).toBe(8);
    expect(s.clueGuesses.a).toMatchObject({ verdict: 'right', points: 8 });
    expect(score(s, 'b')).toBe(0);
    expect(s.clueGuesses.b.verdict).toBe('wrong');
    expect(() => applyAction(s, judge('a', false))).toThrow(/redan dömd/);
    expect(() => applyAction(playing(), judge('a', true))).toThrow(/inte gissat/);
    const joker = run(game(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, { type: 'play' }, next, guess('a'), judge('a', true));
    expect(score(joker, 'a')).toBe(16);
  });

  it('can judge after the reveal', () => {
    const s = run(playing(), guess('a'), { type: 'reveal' }, judge('a', true));
    expect(score(s, 'a')).toBe(10);
  });

  it('keeps the last points value for steps past the ladder', () => {
    expect(cluePointsAt([10, 5], 0)).toBe(10);
    expect(cluePointsAt([10, 5], 4)).toBe(5);
    const s = run(playing(game([rebus('c', ['1', '2', '3', '4', '5', '6'])], { cluePoints: [10, 5] })),
      next, next, next, next, guess('a'), judge('a', true));
    expect(score(s, 'a')).toBe(5);
  });

  it('blocks a team for the current clue only', () => {
    const s = run(playing(), block('a', 'b'));
    expect(() => applyAction(s, guess('b'))).toThrow(/blockerade/);
    expect(run(s, next, guess('b')).clueGuesses.b).toEqual({ text: 'Tomten', step: 1 });
  });

  it('refuses a blocker on the last clue and against a team that has guessed', () => {
    expect(() => applyAction(run(playing(), next, next), block('a', 'b'))).toThrow(/sista ledtråden/);
    const s = run(playing(), guess('b'));
    expect(() => applyAction(s, block('a', 'b'))).toThrow(/redan gissat/);
    expect(s.clueGuesses.b).toEqual({ text: 'Tomten', step: 0 });
    expect(s.powerups.a.blocker).toBe(1);
  });

  it('says ledtråden when a team is blocked twice', () => {
    const three = run(gameWith({ type: 'clues', items: [rebus('c1')] }, ['a', 'b', 'c']), { type: 'play' }, block('a', 'b'));
    expect(() => applyAction(three, block('c', 'b'))).toThrow(/blockerat på den här ledtråden/);
  });

  it('refuses 50/50', () => {
    expect(() => applyAction(playing(), { type: 'usePowerup', teamId: 'a', kind: 'fifty' })).toThrow(/50\/50 går inte/);
  });

  it('shows the video only after the reveal', () => {
    const items = [{ ...rebus('c1'), video: 'https://youtu.be/dQw4w9WgXcQ' }];
    const s = playing(game(items));
    expect(() => applyAction(s, { type: 'showVideo' })).toThrow(/efter facit/);
    expect(run(s, { type: 'reveal' }, { type: 'showVideo' }).video?.youtubeId).toBe('dQw4w9WgXcQ');
  });

  it('starts the next rebus fresh', () => {
    const s = run(playing(), next, guess('a'), { type: 'reveal' }, { type: 'next' });
    expect(s.itemIndex).toBe(1);
    expect(s.clueStep).toBe(0);
    expect(s.clueGuesses).toEqual({});
  });

  it('undoes a clue step but keeps a guess made after it, and brings back the block', () => {
    const s = run(playing(), block('a', 'b'), next, guess('a'), guess('b'), undo);
    expect(s.clueStep).toBe(0);
    expect(s.clueGuesses.a).toEqual({ text: 'Tomten', step: 1 });
    expect(s.clueGuesses.b).toEqual({ text: 'Tomten', step: 1 });
    expect(s.blocked.b).toBe('a');
  });

  it('keeps a block made after the undone clue step, so the spent blocker is not wasted', () => {
    const s = run(playing(), next, block('a', 'b'), undo);
    expect(s.clueStep).toBe(0);
    expect(s.blocked.b).toBe('a');
    expect(s.powerups.a.blocker).toBe(0);
  });

  it('undoes a verdict, also after the reveal', () => {
    const before = run(playing(), guess('a'), { type: 'reveal' });
    const s = run(before, judge('a', true), undo);
    expect(score(s, 'a')).toBe(0);
    expect(s.clueGuesses.a).toEqual({ text: 'Tomten', step: 0 });
    expect(s.phase).toBe('revealed');
  });

  it('lets a team that joins mid-rebus guess', () => {
    const s = run(playing(), next, { type: 'join', teamId: 'c', name: 'C', color: 'gran' }, guess('c'));
    expect(s.clueGuesses.c).toEqual({ text: 'Tomten', step: 1 });
  });

  it('fills in the clue state for a room saved by an older version', () => {
    const old = playing() as Partial<GameState>;
    delete old.clueStep;
    delete old.clueGuesses;
    const s = normalizeState(old as GameState);
    expect(s.clueStep).toBe(0);
    expect(s.clueGuesses).toEqual({});
  });
});

describe('Ledtrådar views', () => {
  it('shows the clues so far and the step points, but not what teams guessed', () => {
    const s = run(playing(), next, guess('a', 'Tomten'));
    const v = publicView(s);
    expect(v.clues).toEqual(['🎅', '🎄']);
    expect(v.clueStep).toBe(1);
    expect(v.clueCount).toBe(3);
    expect(v.cluePointsNow).toBe(8);
    expect(v.cluePoints).toEqual([10, 8, 6, 4, 2]);
    expect(v.clueGuessedTeamIds).toEqual(['a']);
    expect(JSON.stringify(v)).not.toContain('Tomten');
    expect(JSON.stringify(teamView(s, 'b'))).not.toContain('Tomten');
    expect(teamView(s, 'a').myClueGuess).toEqual({ text: 'Tomten', step: 1 });
    expect(hostView(s).allClueGuesses.a).toEqual({ text: 'Tomten', step: 1 });
    expect(hostView(s).item?.clues).toHaveLength(3);
  });

  it('shows every clue, the guesses and the winners at the reveal', () => {
    const s = run(playing(), guess('a', 'Tomten'), guess('b', 'Rudolf'), judge('a', true), judge('b', false), { type: 'reveal' });
    const v = publicView(s);
    expect(v.clues).toEqual(['🎅', '🎄', '⭐']);
    expect(v.reveal?.title).toBe('Svar c1');
    expect(v.reveal?.clueGuesses?.b).toEqual({ text: 'Rudolf', step: 0, verdict: 'wrong' });
    expect(v.reveal?.winners).toEqual(['a']);
    expect(teamView(s, 'a').myAward).toBe(10);
    expect(teamView(s, 'b').myAward).toBe(0);
  });

  it('keeps the verdict from the phone until the reveal', () => {
    const s = run(playing(), guess('a', 'Tomten'), judge('a', true));
    expect(teamView(s, 'a').myClueGuess).toEqual({ text: 'Tomten', step: 0 });
    expect(teamView(run(s, { type: 'reveal' }), 'a').myClueGuess).toEqual({ text: 'Tomten', step: 0, verdict: 'right', points: 10 });
  });

  it('has no clue fields in other round types', () => {
    const v = publicView(gameWith({ type: 'year', items: [{ id: 'i', spotifyUri: 'spotify:track:i', title: 'T', artist: 'A', year: 1990 }] }));
    expect(v.clues).toBeUndefined();
    expect(v.clueGuessedTeamIds).toEqual([]);
  });
});
