import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import { gameWith, item, run, score } from './helpers';

const questions = [{ id: 'film', text: 'Vilken film?', answer: 'Love Actually' }, { id: 'ar', text: 'Vilket år?', answer: '2003', points: 2 }];
const answering = () => run(gameWith({ type: 'questions', items: [item('a', 2003, { questions })] }), { type: 'play' }, { type: 'openAnswers', now: 0 });

describe('questions round', () => {
  it('scores right as full and half as half points', () => {
    const s = run(answering(),
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Love actually', ar: '2004' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'right' },
      { type: 'judgeText', teamId: 'a', questionId: 'ar', verdict: 'half' },
      { type: 'reveal' });
    expect(s.lastAwards).toEqual({ a: 2 });
    expect(score(s, 'a')).toBe(2);
  });

  it('counts unjudged answers as wrong', () => {
    const s = run(answering(), { type: 'submitTexts', teamId: 'b', texts: { film: 'Home Alone' }, now: 1 }, { type: 'reveal' });
    expect(s.lastAwards).toEqual({});
    expect(score(s, 'b')).toBe(0);
  });

  it('merges answers per question and trims them', () => {
    const s = run(answering(),
      { type: 'submitTexts', teamId: 'a', texts: { film: '  Love Actually ' }, now: 1 },
      { type: 'submitTexts', teamId: 'a', texts: { ar: '2003' }, now: 2 });
    expect(s.texts.a).toEqual({ film: 'Love Actually', ar: '2003' });
  });

  it('caps answers at 200 characters', () => {
    const s = applyAction(answering(), { type: 'submitTexts', teamId: 'a', texts: { film: 'x'.repeat(500) }, now: 1 });
    expect(s.texts.a.film).toHaveLength(200);
  });

  it('rejects an unknown question id', () => {
    expect(() => applyAction(answering(), { type: 'submitTexts', teamId: 'a', texts: { nej: 'x' }, now: 1 })).toThrow(GameError);
  });

  it('rejects answers after the deadline', () => {
    expect(() => applyAction(answering(), { type: 'submitTexts', teamId: 'a', texts: { film: 'x' }, now: 60_001 })).toThrow(/Tiden/);
  });

  it('judging after reveal adjusts the score', () => {
    let s = run(answering(),
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Love Actually' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'wrong' },
      { type: 'reveal' });
    expect(score(s, 'a')).toBe(0);
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'right' });
    expect(score(s, 'a')).toBe(1);
    expect(s.lastAwards).toEqual({ a: 1 });
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'half' });
    expect(score(s, 'a')).toBe(0.5);
  });

  it('cannot judge a question the team did not answer', () => {
    expect(() => applyAction(answering(), { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'right' })).toThrow(GameError);
  });
});

describe('lyrics round', () => {
  it('works like a one-question round', () => {
    const s = run(gameWith({ type: 'lyrics', items: [item('a', 1990, { startMs: 1000, pauseMs: 5000, questions: [{ answer: 'och sen' }] })] }),
      { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q1: 'och sen' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'right' },
      { type: 'reveal' });
    expect(s.lastAwards).toEqual({ a: 1 });
  });

  it('changing an answer clears its earlier judgment', () => {
    const s = run(answering(),
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Love Actually' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'right' },
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Titanic' }, now: 2 });
    expect(s.judgments.a?.film).toBeUndefined();
  });

  it('resending the same answer keeps its judgment', () => {
    const s = run(answering(),
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Love Actually' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'right' },
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Love Actually', ar: '2003' }, now: 2 });
    expect(s.judgments.a?.film).toBe('right');
  });
});
