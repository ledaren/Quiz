import { describe, it, expect } from 'vitest';
import { createGame, applyAction } from '../src/game';
import { publicView, teamView, hostView } from '../src/views';
import type { Action, GameState, Quiz } from '../src/types';

const quiz: Quiz = {
  id: 'q', title: 'Julquiz',
  rounds: [{ id: 'r1', type: 'year', title: 'Årtal', settings: { closestPoints: 1, exactBonus: 2, answerSeconds: 30, correctPoints: 2, maxPoints: 5, cardPoints: 1 },
    items: [{ id: 'i1', spotifyUri: 'spotify:track:x', title: 'Hemligtitel', artist: 'Hemligartist', year: 1777, startMs: 0 }] }],
};
const run = (s: GameState, ...as: Action[]) => as.reduce(applyAction, s);
const answering = () => run(createGame('ABCD', quiz),
  { type: 'join', teamId: 'a', name: 'Tomtarna', color: 'red' },
  { type: 'join', teamId: 'b', name: 'Renarna', color: 'green' },
  { type: 'startRound' }, { type: 'play' }, { type: 'openAnswers', now: 0 },
  { type: 'submitYear', teamId: 'a', year: 1911, now: 1 },
  { type: 'submitYear', teamId: 'b', year: 1922, now: 1 });

const leaks = (v: unknown, ...secrets: string[]) => secrets.filter(x => JSON.stringify(v).includes(x));

describe('views while answering', () => {
  it('public view hides the answer key and all answers', () => {
    const v = publicView(answering());
    expect(leaks(v, 'Hemligtitel', 'Hemligartist', '1777', '1911', '1922')).toEqual([]);
    expect(v.answeredTeamIds.sort()).toEqual(['a', 'b']);
    expect(v.reveal).toBeUndefined();
  });

  it('team view shows only its own answer', () => {
    const v = teamView(answering(), 'a');
    expect(leaks(v, 'Hemligtitel', 'Hemligartist', '1777', '1922')).toEqual([]);
    expect(v.myAnswer).toBe(1911);
    expect(v.me.name).toBe('Tomtarna');
  });

  it('host view always has the item and all answers', () => {
    const v = hostView(answering());
    expect(v.item?.title).toBe('Hemligtitel');
    expect(v.answers).toEqual({ a: 1911, b: 1922 });
  });
});

describe('views after reveal', () => {
  it('public view includes the answer key, answers and awards', () => {
    const v = publicView(applyAction(answering(), { type: 'reveal' }));
    expect(v.reveal).toEqual({ title: 'Hemligtitel', artist: 'Hemligartist', year: 1777, answers: { a: 1911, b: 1922 }, awards: { a: 1 } });
  });
});

describe('progress numbers', () => {
  it('reports 1-based round and item numbers', () => {
    const v = publicView(answering());
    expect([v.roundNo, v.roundCount, v.itemNo, v.itemCount, v.roundTitle]).toEqual([1, 1, 1, 1, 'Årtal']);
  });
});
