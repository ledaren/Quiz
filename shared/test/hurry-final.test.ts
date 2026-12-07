import { describe, it, expect } from 'vitest';
import type { Action } from '../src/types';
import { HURRY_MS } from '../src/rounds/common';
import { gameWith, run } from './helpers';

describe('finalen: alla klara kortar svarstiden', () => {
  it('kortar till HURRY_MS när alla tryckt Vi är klara', () => {
    const fin = gameWith({ type: 'final', title: 'Final', category: 'Film', items: [{ id: 'f', questions: [{ id: 'q1', text: 'Vilken?', answer: 'Ensam hemma' }] }] });
    const sub = (teamId: string, done: boolean, now: number): Action => ({ type: 'submitTexts', teamId, texts: { q1: 'x' }, now, ...(done ? { done: true } : {}) });
    const s = run(fin, { type: 'play' }, { type: 'openAnswers', now: 0 }, sub('a', false, 500), sub('b', true, 1000), sub('a', true, 2000));
    expect(s.answersClosesAt).toBe(2000 + HURRY_MS);
  });
});
