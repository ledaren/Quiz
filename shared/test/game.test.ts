import { describe, it, expect } from 'vitest';
import { createGame, applyAction, currentItem, GameError } from '../src/game';
import type { Action, GameState, Quiz } from '../src/types';

const item = (id: string, year: number) => ({ id, spotifyUri: `spotify:track:${id}`, title: `T${id}`, artist: `A${id}`, year, startMs: 0 });
const settings = { answerSeconds: 30, correctPoints: 2, artistBonus: 1, wrongPenalty: 1, closestBonus: 0, fullHouseBonus: 0, wagerFloor: 0, openOnPlay: true, cardPoints: 1, nearScale: [{ within: 0, points: 3 }], sliderMin: 1950, sliderMax: 2025, cluePoints: [10, 8, 6, 4, 2], sackPoints: [1, 2, 3, 4, 5], snippetSteps: [1000, 3000, 6000, 12000], snippetPoints: [4, 3, 2, 1], threadPoints: 3 };
const quiz: Quiz = {
  id: 'q', title: 'Julquiz', powerups: { joker: 1, fifty: 1 },
  rounds: [
    { id: 'r1', type: 'nearYear', title: 'Årtal 1', items: [item('1', 1984), item('2', 1990)], settings },
    { id: 'r2', type: 'nearYear', title: 'Årtal 2', items: [item('3', 2000)], settings },
  ],
};

const run = (s: GameState, ...actions: Action[]) => actions.reduce(applyAction, s);
const withTeams = () => run(createGame('ABCD', quiz),
  { type: 'join', teamId: 'a', name: 'Tomtarna', color: 'red' },
  { type: 'join', teamId: 'b', name: 'Renarna', color: 'green' });
const NOW = 1_000_000;
const toAnswering = (s: GameState) => run(s, { type: 'play' }, { type: 'openAnswers', now: NOW });

describe('join', () => {
  it('adds teams with zero score', () => {
    const s = withTeams();
    expect(s.teams.map(t => [t.id, t.score, t.connected])).toEqual([['a', 0, true], ['b', 0, true]]);
  });

  it('updates an existing team instead of duplicating', () => {
    const s = applyAction(withTeams(), { type: 'join', teamId: 'a', name: 'Nya Tomtarna', color: 'gold' });
    expect(s.teams).toHaveLength(2);
    expect(s.teams[0].name).toBe('Nya Tomtarna');
  });

  it('rejects a sixth team', () => {
    let s = createGame('ABCD', quiz);
    for (const id of ['1', '2', '3', '4', '5']) s = applyAction(s, { type: 'join', teamId: id, name: id, color: 'red' });
    expect(() => applyAction(s, { type: 'join', teamId: '6', name: '6', color: 'red' })).toThrow(GameError);
  });
});

describe('full flow', () => {
  it('scores items and advances through rounds to finished', () => {
    let s = run(withTeams(), { type: 'startRound' });
    expect(s.phase).toBe('roundIntro');
    s = toAnswering(s);
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBe(NOW + 30_000);
    s = run(s,
      { type: 'submitYear', teamId: 'a', year: 1984, now: NOW + 1 },
      { type: 'submitYear', teamId: 'b', year: 1980, now: NOW + 1 },
      { type: 'reveal' });
    expect(s.phase).toBe('revealed');
    expect(s.lastAwards).toEqual({ a: 3 });
    expect(s.teams.find(t => t.id === 'a')!.score).toBe(3);

    s = applyAction(s, { type: 'next' });
    expect(s.itemIndex).toBe(1);
    expect(s.phase).toBe('playing');
    expect(s.answers).toEqual({});
    expect(s.lastAwards).toBeUndefined();
    expect(currentItem(s)!.id).toBe('2');

    // Årtal rättas av sig självt: stängda svar går direkt till facit.
    s = run(s, { type: 'openAnswers', now: NOW }, { type: 'closeAnswers' });
    expect(s.phase).toBe('revealed');
    s = run(s, { type: 'next' });
    expect(s.phase).toBe('roundIntro');
    expect(s.roundIndex).toBe(1);
    expect(s.itemIndex).toBe(0);

    s = run(s, { type: 'startRound' }, { type: 'play' }, { type: 'reveal' }, { type: 'next' });
    expect(s.phase).toBe('finished');
  });
});

describe('submitYear', () => {
  const answering = () => toAnswering(run(withTeams(), { type: 'startRound' }));

  it('keeps the latest answer', () => {
    const s = run(answering(),
      { type: 'submitYear', teamId: 'a', year: 1970, now: NOW + 1 },
      { type: 'submitYear', teamId: 'a', year: 1984, now: NOW + 2 });
    expect(s.answers).toEqual({ a: 1984 });
  });

  it('rejects answers after closeAnswers', () => {
    const s = applyAction(answering(), { type: 'closeAnswers' });
    expect(() => applyAction(s, { type: 'submitYear', teamId: 'a', year: 1984, now: NOW + 1 })).toThrow(GameError);
  });

  it('rejects answers after the deadline', () => {
    expect(() => applyAction(answering(), { type: 'submitYear', teamId: 'a', year: 1984, now: NOW + 30_001 })).toThrow(GameError);
  });

  it.each([1899, 2031, 1985.5, NaN])('rejects invalid year %s', year => {
    expect(() => applyAction(answering(), { type: 'submitYear', teamId: 'a', year, now: NOW + 1 })).toThrow(GameError);
  });

  it('rejects unknown team', () => {
    expect(() => applyAction(answering(), { type: 'submitYear', teamId: 'zz', year: 1984, now: NOW + 1 })).toThrow(GameError);
  });
});

describe('phase guards and score adjust', () => {
  it('rejects startRound in the wrong phase', () => {
    const s = toAnswering(run(withTeams(), { type: 'startRound' }));
    expect(() => applyAction(s, { type: 'startRound' })).toThrow(GameError);
  });

  it('adjustScore changes the score', () => {
    const s = run(withTeams(), { type: 'adjustScore', teamId: 'b', delta: 1 }, { type: 'adjustScore', teamId: 'b', delta: 1 }, { type: 'adjustScore', teamId: 'b', delta: -1 });
    expect(s.teams.find(t => t.id === 'b')!.score).toBe(1);
  });

  it('does not mutate the previous state', () => {
    const s = withTeams();
    applyAction(s, { type: 'adjustScore', teamId: 'a', delta: 5 });
    expect(s.teams[0].score).toBe(0);
  });
});

describe('createGame', () => {
  it('initialises state for every round type', () => {
    const s = createGame('ABCD', quiz);
    expect(s).toMatchObject({ texts: {}, judgments: {}, buzz: { lockedOut: [] }, timelines: {}, placements: {} });
  });
});
