import { describe, it, expect } from 'vitest';
import { estimateRound, estimateQuiz, pointsPerMinute, PACE_RANGE, ROUND_OVERHEAD_S, PAUSE_S, type RoundLike } from '../src/estimate';
import { createGame, applyAction } from '../src/game';
import { hostView } from '../src/views';
import { validateQuiz } from '../src/quiz';
import type { Action, GameState } from '../src/types';

const songs = (n: number, extra: object = {}) =>
  Array.from({ length: n }, (_, i) => ({ id: `s${i}`, spotifyUri: `spotify:track:${i}`, title: `T${i}`, artist: 'A', year: 1980 + i, ...extra })) as unknown as RoundLike['items'];
const run = (s: GameState, ...actions: Action[]) => actions.reduce(applyAction, s);

describe('estimateRound', () => {
  it('uses the defaults for a half-written round', () => {
    // 6 låtar i Närmast året: (30 s svar + 35 s) per låt, max 5 + 1 (närmast) per låt.
    expect(estimateRound({ type: 'nearYear', items: songs(6) })).toEqual({ seconds: 6 * 65 + ROUND_OVERHEAD_S, maxPoints: 36, typicalPoints: 16.2 });
    // Uppmätt i genrepen: ungefär en minut per låt.
    expect(estimateRound({ type: 'snippet', items: songs(4) })).toMatchObject({ seconds: 4 * 60 + ROUND_OVERHEAD_S, maxPoints: 16 });
    expect(estimateRound({ type: 'timeline', items: songs(5) }).maxPoints).toBe(12); // startkortet ger inget
    expect(estimateRound({ type: 'film', items: [{ questions: [{}] }, { questions: [{ points: 5 }] }] }).maxPoints).toBe(8);
    expect(estimateRound({ type: 'sack', items: songs(5) }).maxPoints).toBe(15);
  });

  it('follows the round settings', () => {
    expect(estimateRound({ type: 'intro', items: songs(2), settings: { correctPoints: 2, artistBonus: 0 } }).maxPoints).toBe(4);
    expect(estimateRound({ type: 'journey', items: [{ steps: [1, 2, 3] }], settings: { cluePoints: [6, 3] } })).toMatchObject({ seconds: 3 * 35 + 20 + ROUND_OVERHEAD_S, maxPoints: 6 });
  });

  it('gives the final no points, since teams play for their wager', () => {
    const e = estimateRound({ type: 'final', items: [{ questions: [{}] }] });
    expect(e.maxPoints).toBeUndefined();
    expect(pointsPerMinute(e)).toBeUndefined();
  });

  it('keeps every round type with the default points within the target pace', () => {
    const rounds = [
      { type: 'intro', items: songs(6) },
      { type: 'nearYear', items: songs(6) },
      { type: 'sack', items: songs(5) },
      { type: 'snippet', items: songs(6) },
      { type: 'questions', items: songs(4, { questions: [{}, {}] }) },
      { type: 'lyrics', items: songs(4, { questions: [{}], pauseMs: 30_000 }) },
      { type: 'film', items: songs(5, { questions: [{}] }) },
      { type: 'timeline', items: songs(6) },
      { type: 'journey', items: [{ steps: [1, 2, 3, 4, 5] }, { steps: [1, 2, 3, 4, 5] }] },
    ];
    for (const r of rounds) {
      const pace = pointsPerMinute(estimateRound(r))!;
      expect(pace, r.type).toBeGreaterThanOrEqual(PACE_RANGE.min);
      expect(pace, r.type).toBeLessThanOrEqual(PACE_RANGE.max);
    }
  });

  it('adds the pauses to the quiz time and checks the 30–60 min target', () => {
    const r = { type: 'nearYear', items: songs(6) };
    const one = estimateRound(r).seconds;
    expect(estimateQuiz([r, { ...r, pauseBefore: true }]).minutes).toBe(Math.round((2 * one + PAUSE_S) / 60));
    expect(estimateQuiz([r]).inTarget).toBe(false);
    expect(estimateQuiz(Array(5).fill(r)).inTarget).toBe(true);
    // 50 minuter ligger inom målet (tidigare varnade editorn redan över 45).
    expect(estimateQuiz(Array(Math.ceil(50 * 60 / one)).fill(r)).inTarget).toBe(true);
  });
});

describe('rundornas uppmätta tid', () => {
  const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [
    { id: 'r1', type: 'nearYear', title: 'Årtal', items: songs(1) },
    { id: 'r2', type: 'nearYear', title: 'Årtal 2', pauseBefore: true, items: songs(1) },
  ] });
  const join: Action = { type: 'join', teamId: 'a', name: 'A', color: 'red' };

  it('measures each round on the server clock, without the pause', () => {
    let s = run(createGame('ABCD', quiz), join, { type: 'startRound', now: 0 }, { type: 'play', now: 10_000 }, { type: 'reveal' });
    expect(hostView(s).roundTimes).toBeUndefined();
    s = run(s, { type: 'next', now: 200_000 });
    expect(s.roundSeconds).toEqual([200]);
    // Pausen före runda 2 varar 5 minuter och räknas inte.
    s = run(s, { type: 'endIntermission', now: 500_000 }, { type: 'play', now: 510_000 }, { type: 'reveal' }, { type: 'next', now: 590_000 });
    expect(s.phase).toBe('finished');
    const times = hostView(s).roundTimes!;
    expect(times.map(t => [t.title, t.seconds])).toEqual([['Årtal', 200], ['Årtal 2', 90]]);
    expect(times[0].estimate).toBe(estimateRound(quiz.rounds[0]).seconds);
  });

  it('also leaves out a pause the quizmaster starts mid-round', () => {
    const s = run(createGame('ABCD', quiz), join, { type: 'startRound', now: 0 },
      { type: 'startIntermission', now: 60_000 }, { type: 'endIntermission', now: 160_000 },
      { type: 'play', now: 170_000 }, { type: 'reveal' }, { type: 'next', now: 220_000 });
    expect(s.roundSeconds).toEqual([120]);
  });

  it('measures nothing without a clock', () => {
    const s = run(createGame('ABCD', quiz), join, { type: 'startRound' }, { type: 'play' }, { type: 'reveal' }, { type: 'next' });
    expect(s.roundSeconds).toBeUndefined();
  });
});
