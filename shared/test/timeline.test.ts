import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import { gameWith, item, run, score } from './helpers';

// Startkort 1990, sedan 1984, 1990, 2000
const timeline = () => gameWith({ type: 'timeline', items: [item('start', 1990), item('a', 1984), item('b', 1990), item('c', 2000)] });
const answering = () => run(timeline(), { type: 'play' }, { type: 'openAnswers', now: 0 });

describe('timeline', () => {
  it('gives every team the start card and starts at the second song', () => {
    const s = timeline();
    expect(s.timelines).toEqual({ a: [1990], b: [1990] });
    expect(s.itemIndex).toBe(1);
  });

  it('a right placement gives three points, and the year joins the line for every team', () => {
    const s = run(answering(), { type: 'place', teamId: 'a', slot: 0, now: 1 }, { type: 'reveal' });
    expect(s.timelines).toEqual({ a: [1984, 1990], b: [1984, 1990] });
    expect(s.lastAwards).toEqual({ a: 3 });
    expect(score(s, 'a')).toBe(3);
  });

  it('opens for placing when the song starts, with 45 s', () => {
    const s = run(timeline(), { type: 'play', now: 1000 });
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBe(46_000);
    const off = run(gameWith({ type: 'timeline', items: [item('s', 1990), item('a', 1984)], settings: { openOnPlay: false } }), { type: 'play', now: 1000 });
    expect(off.phase).toBe('playing');
  });

  it('a wrong placement gives nothing, but the year still joins the line', () => {
    const s = run(answering(), { type: 'place', teamId: 'b', slot: 1, now: 1 }, { type: 'reveal' });
    expect(s.timelines).toEqual({ a: [1984, 1990], b: [1984, 1990] });
    expect(score(s, 'b')).toBe(0);
  });

  it('an equal year is right on both sides', () => {
    let s = run(answering(), { type: 'reveal' }, { type: 'next' }, { type: 'openAnswers', now: 0 }); // låt b = 1990
    s = run(s, { type: 'place', teamId: 'a', slot: 1, now: 1 }, { type: 'place', teamId: 'b', slot: 2, now: 1 }, { type: 'reveal' });
    expect(s.lastAwards).toEqual({ a: 3, b: 3 });
    expect(s.timelines.a).toEqual([1984, 1990, 1990]);
  });

  it('rejects a slot outside the timeline', () => {
    expect(() => applyAction(answering(), { type: 'place', teamId: 'a', slot: 2, now: 1 })).toThrow(GameError);
    expect(() => applyAction(answering(), { type: 'place', teamId: 'a', slot: -1, now: 1 })).toThrow(GameError);
    expect(() => applyAction(answering(), { type: 'place', teamId: 'a', slot: 0.5, now: 1 })).toThrow(GameError);
  });

  it('a team that joins after the round started gets the start card', () => {
    const s = applyAction(timeline(), { type: 'join', teamId: 'c', name: 'C', color: 'frost' });
    expect(s.timelines.c).toEqual([1990]);
  });

  it('a team that joins later gets the whole shared line', () => {
    const s = run(answering(), { type: 'reveal' }, { type: 'next' }, { type: 'join', teamId: 'c', name: 'C', color: 'frost' });
    expect(s.timelines.c).toEqual([1984, 1990]);
    expect(s.timelines.c).toEqual(s.timelines.a);
  });

  it('undo takes the year off the line again', () => {
    const s = run(answering(), { type: 'place', teamId: 'a', slot: 0, now: 1 }, { type: 'reveal' }, { type: 'undo', now: 2 });
    expect(s.timelines).toEqual({ a: [1990], b: [1990] });
  });

  it('the latest placement counts', () => {
    const s = run(answering(), { type: 'place', teamId: 'a', slot: 1, now: 1 }, { type: 'place', teamId: 'a', slot: 0, now: 2 });
    expect(s.placements.a).toBe(0);
  });
});

describe('timeline as a later round', () => {
  it('gets start cards when reached via next', async () => {
    const { validateQuiz } = await import('../src/quiz');
    const { createGame } = await import('../src/game');
    const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [
      { id: 'r1', type: 'nearYear', title: 'År', items: [item('t1')] },
      { id: 'r2', type: 'timeline', title: 'Tidslinje', items: [item('s', 1970), item('x', 1980)] },
    ] });
    let s = run(createGame('ABCD', quiz), { type: 'join', teamId: 'a', name: 'A', color: 'lingon' }, { type: 'startRound' }, { type: 'play' });
    s = run(s, { type: 'reveal' }, { type: 'next' });
    expect(s.roundIndex).toBe(1);
    expect(s.phase).toBe('roundIntro');
    expect(s.timelines).toEqual({ a: [1970] });
    expect(s.itemIndex).toBe(1);
  });
});
