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
    expect(q.rounds[0].settings).toMatchObject({ closestPoints: 1, exactBonus: 2, answerSeconds: 30 });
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
    const q = validateQuiz(json);
    expect(q.rounds.map(r => r.type)).toEqual(['intro', 'nearYear', 'questions', 'lyrics', 'thread', 'timeline', 'journey', 'year']);
    expect(q.rounds.at(-1)!.final).toBe(true);
    expect(q.rounds.at(-1)!.settings.yearTolerance).toBe(2);
    expect(q.rounds.flatMap(r => r.items).flatMap(i => i.questions ?? []).some(x => x.wrong)).toBe(true);
  });
});

describe('phase 2 round types', () => {
  const it2 = (id: string, extra: Record<string, unknown> = {}) => ({ id, spotifyUri: `spotify:track:${id}`, title: 'T', artist: 'A', year: 1990, ...extra });
  const q = (round: Record<string, unknown>) => ({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'R', ...round }] });

  it('accepts a minimal round of every type', () => {
    expect(() => validateQuiz(q({ type: 'intro', items: [it2('a')] }))).not.toThrow();
    expect(() => validateQuiz(q({ type: 'questions', items: [it2('a', { questions: [{ text: 'Vilken film?', answer: 'Love Actually', wrongs: ['A', 'B', 'C'] }] })] }))).not.toThrow();
    expect(() => validateQuiz(q({ type: 'lyrics', items: [it2('a', { startMs: 1000, pauseMs: 5000, questions: [{ answer: 'och sen' }] })] }))).not.toThrow();
    expect(() => validateQuiz(q({ type: 'thread', thread: 'Kalle Anka', items: [it2('a'), it2('b')] }))).not.toThrow();
    expect(() => validateQuiz(q({ type: 'timeline', items: [it2('a'), it2('b')] }))).not.toThrow();
  });

  it('fills question defaults', () => {
    const r = validateQuiz(q({ type: 'questions', items: [it2('a', { questions: [{ text: 'Vilken film?', answer: 'X', wrongs: ['A', 'B', 'C'] }] })] })).rounds[0];
    expect(r.items[0].questions).toEqual([{ id: 'q1', text: 'Vilken film?', answer: 'X', points: 1, wrongs: ['A', 'B', 'C'] }]);
    expect(r.settings.answerSeconds).toBe(30);
  });

  it('gives lyrics a default question text', () => {
    const r = validateQuiz(q({ type: 'lyrics', items: [it2('a', { pauseMs: 5000, questions: [{ answer: 'och sen' }] })] })).rounds[0];
    expect(r.items[0].questions![0].text).toBe('Hur fortsätter texten?');
  });

  it('rejects lyrics without pauseMs', () => {
    expect(() => validateQuiz(q({ type: 'lyrics', items: [it2('a', { questions: [{ answer: 'x' }] })] }))).toThrow(/pauseMs/);
  });

  it('rejects a thread round without the thread', () => {
    expect(() => validateQuiz(q({ type: 'thread', items: [it2('a'), it2('b')] }))).toThrow(/röda tråden/i);
  });

  it('rejects a timeline with one item', () => {
    expect(() => validateQuiz(q({ type: 'timeline', items: [it2('a')] }))).toThrow();
  });

  it('defaults thread maxPoints to the number of songs', () => {
    const r = validateQuiz(q({ type: 'thread', thread: 'X', items: ['a', 'b', 'c', 'd', 'e'].map(x => it2(x)) })).rounds[0];
    expect(r.settings.maxPoints).toBe(5);
  });
});

describe('validateQuiz – fas 3', () => {
  const two = (a: Record<string, unknown>, b: Record<string, unknown>) =>
    ({ id: 'q1', title: 'Julquiz', rounds: [{ id: 'r1', type: 'year', title: 'A', items: [item()], ...a }, { id: 'r2', type: 'year', title: 'B', items: [item()], ...b }] });
  it('defaults powerups to one of each', () => {
    expect(validateQuiz(quiz()).powerups).toEqual({ joker: 1, blocker: 1, fifty: 1 });
  });
  it('reads powerup counts', () => {
    expect(validateQuiz({ ...quiz(), powerups: { joker: 2, blocker: 0 } }).powerups).toEqual({ joker: 2, blocker: 0, fifty: 1 });
  });
  it('rejects negative or fractional powerup counts', () => {
    expect(() => validateQuiz({ ...quiz(), powerups: { joker: -1 } })).toThrow();
    expect(() => validateQuiz({ ...quiz(), powerups: { fifty: 1.5 } })).toThrow();
  });
  it('final only on the last round', () => {
    expect(() => validateQuiz(two({ final: true }, {}))).toThrow(/sista/);
    expect(validateQuiz(two({}, { final: true })).rounds[1].final).toBe(true);
  });
  it('final not allowed for intro or thread', () => {
    expect(() => validateQuiz(quiz({ type: 'intro', final: true }))).toThrow();
    expect(() => validateQuiz(quiz({ type: 'thread', thread: 'X', final: true }))).toThrow();
  });
  it('yearTolerance defaults to 0', () => {
    expect(validateQuiz(quiz()).rounds[0].settings.yearTolerance).toBe(0);
    expect(validateQuiz(quiz({ settings: { yearTolerance: 2 } })).rounds[0].settings.yearTolerance).toBe(2);
  });
  it('keeps question.wrong', () => {
    const r = validateQuiz(quiz({ type: 'lyrics', items: [item({ pauseMs: 5000, questions: [{ text: 'Film?', answer: 'Love Actually', wrong: 'Titanic' }] })] })).rounds[0];
    expect(r.items[0].questions![0].wrong).toBe('Titanic');
  });
});


describe('quizProblems', () => {
  const song = (id: string, extra: Record<string, unknown> = {}) => ({ id, spotifyUri: `spotify:track:${id}`, title: 'T', artist: 'A', year: 1990, ...extra });
  it('is empty for a valid quiz', async () => {
    const { quizProblems } = await import('../src/quiz');
    expect(quizProblems({ id: 'q', title: 'Q', rounds: [{ id: 'r', type: 'year', title: 'R', items: [song('a')] }] })).toEqual([]);
  });
  it('lists problems in several rounds and songs', async () => {
    const { quizProblems } = await import('../src/quiz');
    const p = quizProblems({ id: 'q', title: 'Q', rounds: [
      { id: 'r1', type: 'lyrics', title: 'L', items: [song('a', { questions: [{ answer: 'x' }] }), song('b', { questions: [{ answer: 'y' }] })] },
      { id: 'r2', type: 'thread', title: 'T', items: [song('c'), song('d')] },
    ] });
    expect(p).toHaveLength(3);
    expect(p[0]).toContain('Runda 1, låt 1');
    expect(p[1]).toContain('Runda 1, låt 2');
    expect(p[2]).toContain('Runda 2');
  });
  it('reports a quiz without rounds', async () => {
    const { quizProblems } = await import('../src/quiz');
    expect(quizProblems({ id: 'q', title: 'Q', rounds: [] })).toEqual(['Quizet har inga rundor']);
  });
  it('reports a final that is not last', async () => {
    const { quizProblems } = await import('../src/quiz');
    const p = quizProblems({ id: 'q', title: 'Q', rounds: [{ id: 'r1', type: 'year', title: 'A', final: true, items: [song('a')] }, { id: 'r2', type: 'year', title: 'B', items: [song('b')] }] });
    expect(p).toEqual(['Bara sista rundan kan vara final']);
  });
  it('reports an empty round and a missing title together', async () => {
    const { quizProblems } = await import('../src/quiz');
    const p = quizProblems({ id: 'q', title: '', rounds: [{ id: 'r1', type: 'year', title: 'A', items: [] }] });
    expect(p).toHaveLength(2);
  });
});

describe('quizProblems wording for the editor', () => {
  it('uses plain Swedish with the JSON field in parentheses', async () => {
    const { quizProblems } = await import('../src/quiz');
    const p = quizProblems({ id: 'q', title: ' ', rounds: [
      { id: 'r1', type: 'year', title: 'A', items: [] },
      { id: 'r2', type: 'lyrics', title: 'B', items: [{ id: 'a', spotifyUri: 'spotify:track:a', title: 'T', artist: 'A', year: 1990, questions: [{ id: 'q1' }] }] },
      { id: 'r3', type: 'questions', title: 'C', items: [{ id: 'b', spotifyUri: 'spotify:track:b', title: '', artist: 'A', year: 1990 }] },
    ] });
    expect(p).toEqual([
      'Quizets namn (title) saknas',
      'Runda 1: lägg till låtar',
      'Runda 2, låt 1, fråga 1: rätt svar (answer) saknas',
      'Runda 3, låt 1: titel (title) saknas',
    ]);
  });
});

describe('nearYear and slider range', () => {
  const near = (roundOver: Record<string, unknown> = {}, items: unknown[] = [item({ year: 1984 }), item({ id: 'i2', year: 1999 })]) =>
    quiz({ type: 'nearYear', title: 'Närmast', ...roundOver }, items);

  it('nearYear round validates with default scale and range', () => {
    const s = validateQuiz(near()).rounds[0].settings;
    expect(s.nearScale).toEqual([{ within: 0, points: 5 }, { within: 2, points: 3 }, { within: 5, points: 1 }]);
    expect(s.sliderMin).toBe(1950);
    expect(s.sliderMax).toBe(2025);
  });

  it("default slider range widens to cover the round's songs", () => {
    const s = validateQuiz(quiz({}, [item({ year: 1942 }), item({ id: 'i2', year: 2028 })])).rounds[0].settings;
    expect([s.sliderMin, s.sliderMax]).toEqual([1940, 2030]);
    const t = validateQuiz(quiz({}, [item({ year: 1899 }), item({ id: 'i2', year: 2031 })])).rounds[0].settings;
    expect([t.sliderMin, t.sliderMax]).toEqual([1900, 2030]);
  });

  it('explicit slider range must cover the songs', () => {
    expect(() => validateQuiz(near({ settings: { sliderMin: 1960 } }, [item({ year: 1955 })]))).toThrow(/utanför/);
  });

  it('slider range must be ordered and within 1900–2030', () => {
    expect(() => validateQuiz(near({ settings: { sliderMin: 2000, sliderMax: 1990 } }))).toThrow();
    expect(() => validateQuiz(near({ settings: { sliderMin: 1800 } }))).toThrow();
  });

  it('nearScale is validated and sorted', () => {
    const s = validateQuiz(near({ settings: { nearScale: [{ within: 5, points: 1 }, { within: 0, points: 5 }] } })).rounds[0].settings;
    expect(s.nearScale.map(r => r.within)).toEqual([0, 5]);
    const bad = [[], [{ within: -1, points: 2 }], [{ within: 1.5, points: 2 }], [{ within: 1, points: -2 }],
      [0, 1, 2, 3, 4, 5].map(w => ({ within: w, points: 1 }))];
    for (const nearScale of bad) expect(() => validateQuiz(near({ settings: { nearScale } }))).toThrow();
  });

  it('nearYear cannot be final', () => {
    expect(() => validateQuiz(near({ final: true }))).toThrow(/finalen/);
  });
});

describe('revalidation', () => {
  it('re-validating a quiz with songs outside 1900–2030 is a no-op', () => {
    const once = validateQuiz(quiz({}, [item({ year: 1818 }), item({ id: 'i2', year: 2031 })]));
    const twice = validateQuiz(JSON.parse(JSON.stringify(once)));
    expect(twice.rounds[0].settings).toEqual(once.rounds[0].settings);
  });
});
