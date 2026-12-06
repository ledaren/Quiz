import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import { hostView, publicView, teamView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { gameWith, item, run, score } from './helpers';

const wager = (teamId: string, amount: number): Action => ({ type: 'placeWager', teamId, amount });
const withScores = (s: GameState, a = 10, b = 10) => run(s, { type: 'adjustScore', teamId: 'a', delta: a }, { type: 'adjustScore', teamId: 'b', delta: b });
const yearFinal = (tol = 2) => withScores(gameWith({ type: 'year', final: true, settings: { yearTolerance: tol }, items: [item('y', 1984), item('y2', 1990)] }));
const open = (s: GameState) => run(s, { type: 'play' }, { type: 'openAnswers', now: 0 });

describe('final round', () => {
  it('wager must be an integer from 0 to the team score', () => {
    const s = yearFinal();
    expect(applyAction(s, wager('a', 10)).wagers).toEqual({ a: 10 });
    expect(() => applyAction(s, wager('a', 11))).toThrow('Satsa mellan 0 och 10');
    expect(() => applyAction(s, wager('a', -1))).toThrow(GameError);
    expect(() => applyAction(s, wager('a', 2.5))).toThrow(GameError);
  });

  it('a team with a negative score can only wager 0', () => {
    const s = withScores(gameWith({ type: 'year', final: true, items: [item('y', 1984)] }), -3, 0);
    expect(applyAction(s, wager('a', 0)).wagers).toEqual({ a: 0 });
    expect(() => applyAction(s, wager('a', 1))).toThrow(GameError);
  });

  it('wagers only in a final round', () => {
    const s = withScores(gameWith({ type: 'year', items: [item('y', 1984)] }));
    expect(() => applyAction(s, wager('a', 1))).toThrow(GameError);
  });

  it('wager can change until answers open, then it is locked', () => {
    let s = run(yearFinal(), wager('a', 3), { type: 'play' }, wager('a', 5));
    expect(s.wagers.a).toBe(5);
    s = applyAction(s, { type: 'openAnswers', now: 0 });
    expect(() => applyAction(s, wager('a', 1))).toThrow(GameError);
  });

  it('year final: within tolerance wins the wager, otherwise loses it', () => {
    const s = run(yearFinal(2), wager('a', 4), wager('b', 6), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitYear', teamId: 'a', year: 1986, now: 1 }, { type: 'submitYear', teamId: 'b', year: 1987, now: 1 }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(14);
    expect(score(s, 'b')).toBe(4);
    expect(s.lastAwards).toEqual({ a: 4, b: -6 });
  });

  it('no wager counts as 0', () => {
    const s = run(open(yearFinal()), { type: 'submitYear', teamId: 'a', year: 1984, now: 1 }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(10);
    expect(s.lastAwards).toEqual({});
  });

  it('a team without an answer loses its wager', () => {
    const s = run(yearFinal(), wager('b', 3), { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'reveal' });
    expect(score(s, 'b')).toBe(7);
  });

  it('a blocked team loses its wager', () => {
    const s = run(yearFinal(), wager('b', 3), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitYear', teamId: 'b', year: 1984, now: 1 }, { type: 'usePowerup', teamId: 'a', kind: 'blocker', targetId: 'b' }, { type: 'reveal' });
    expect(score(s, 'b')).toBe(7);
  });

  const qFinal = () => withScores(gameWith({ type: 'questions', final: true, items: [item('q', 1990, { questions: [{ text: 'F?', answer: 'X' }, { text: 'G?', answer: 'Y' }] })] }));

  it('questions final: half judged gives half the wager rounded to 0.5', () => {
    const s = run(qFinal(), wager('a', 5), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q1: 'X', q2: 'Z' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'right' }, { type: 'judgeText', teamId: 'a', questionId: 'q2', verdict: 'wrong' },
      { type: 'reveal' });
    expect(s.lastAwards).toEqual({ a: 2.5 });
    expect(score(s, 'a')).toBe(12.5);
  });

  it('judging after reveal in a final adjusts by the difference', () => {
    let s = run(qFinal(), wager('a', 4), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q1: 'X', q2: 'Y' }, now: 1 }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(6);
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'right' });
    expect(score(s, 'a')).toBe(12);
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'q2', verdict: 'right' });
    expect(score(s, 'a')).toBe(14);
    expect(s.lastAwards).toEqual({ a: 4 });
  });

  it('timeline final: right placement wins and adds the card', () => {
    const s = run(withScores(gameWith({ type: 'timeline', final: true, items: [item('t0', 1950), item('t1', 1980)] })),
      wager('a', 2), wager('b', 2), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'place', teamId: 'a', slot: 1, now: 1 }, { type: 'place', teamId: 'b', slot: 0, now: 1 }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(12);
    expect(score(s, 'b')).toBe(8);
    expect(s.timelines.a).toEqual([1950, 1980]);
  });

  it('wagers are hidden from other teams and the TV, also at reveal (only in final standings)', () => {
    let s = run(yearFinal(), wager('a', 7));
    expect(teamView(s, 'a').myWager).toBe(7);
    expect(teamView(s, 'b').myWager).toBeUndefined();
    expect(JSON.stringify(publicView(s))).not.toContain('"wagers"');
    expect(JSON.stringify(teamView(s, 'b'))).not.toContain('"wagers"');
    expect(hostView(s).wagers).toEqual({ a: 7 });
    s = run(s, { type: 'play' }, { type: 'reveal' });
    // Vilka lag som satsat syns (wageredTeamIds), men aldrig beloppen.
    expect(JSON.stringify(publicView(s))).not.toMatch(/"(wager|wagers|myWager|myMaxWager)"/);
    expect(hostView(s).wagers).toEqual({ a: 7 });
  });

  it('wager stays locked when answers close back to playing', () => {
    const s = run(yearFinal(), wager('a', 1), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitYear', teamId: 'a', year: 1984, now: 1 }, { type: 'closeAnswers' });
    expect(s.phase).toBe('playing');
    expect(() => applyAction(s, wager('a', 10))).toThrow(GameError);
    expect(publicView(s).answersOpened).toBe(true);
  });
});

