import { describe, it, expect } from 'vitest';
import { validateQuiz } from '../src/quiz';

const item = (over: Record<string, unknown> = {}) => ({
  id: 'i1', spotifyUri: 'spotify:track:abc', title: 'Last Christmas', artist: 'Wham!', year: 1984, ...over,
});
const quiz = (roundOver: Record<string, unknown> = {}, items: unknown[] = [item(), item({ id: 'i2' })]) => ({
  id: 'q1', title: 'Julquiz', rounds: [{ id: 'r1', type: 'year', title: 'Årtal', items, ...roundOver }],
});

describe('validateQuiz', () => {
  it('accepts a quiz with a year round and fills default settings', () => {
    const q = validateQuiz(quiz());
    expect(q.rounds[0].items).toHaveLength(2);
    expect(q.rounds[0].settings).toEqual({ closestPoints: 1, exactBonus: 2, answerSeconds: 30 });
    expect(q.rounds[0].items[0].startMs).toBe(0);
  });

  it('rejects an item without year', () => {
    expect(() => validateQuiz(quiz({}, [item({ year: undefined })]))).toThrow(/år/i);
  });

  it('rejects a spotifyUri that is not a track uri', () => {
    expect(() => validateQuiz(quiz({}, [item({ spotifyUri: 'https://open.spotify.com/track/abc' })]))).toThrow(/spotify:track:/);
  });

  it('rejects an unknown round type', () => {
    expect(() => validateQuiz(quiz({ type: 'karaoke' }))).toThrow(/rundtyp/i);
  });

  it('rejects non-object input', () => {
    expect(() => validateQuiz('hej')).toThrow();
  });
});

describe('example quiz file', () => {
  it('quizzes/exempel.json is valid', async () => {
    const { readFileSync } = await import('node:fs');
    const json = JSON.parse(readFileSync(new URL('../../quizzes/exempel.json', import.meta.url), 'utf8'));
    expect(validateQuiz(json).rounds[0].items).toHaveLength(3);
  });
});
