import { describe, it, expect } from 'vitest';
import { quizProblems, validateQuiz } from '../src/quiz';

const rebus = (over: Record<string, unknown> = {}) => ({
  id: 'c1', title: 'Tomten är far till alla barnen', clues: [' 🎅 ❤️ 👨‍👧‍👦 ', '🇸🇪 🎬', '1999'], ...over,
});
const quiz = (roundOver: Record<string, unknown> = {}, items: unknown[] = [rebus()]) => ({
  id: 'q', title: 'Q', rounds: [{ id: 'r', type: 'clues', title: 'Ledtrådar', items, ...roundOver }],
});

describe('clues round format', () => {
  it('accepts a rebus without a song and fills the defaults', () => {
    const r = validateQuiz(quiz()).rounds[0];
    expect(r.items[0].clues).toEqual(['🎅 ❤️ 👨‍👧‍👦', '🇸🇪 🎬', '1999']);
    expect(r.items[0]).toMatchObject({ title: 'Tomten är far till alla barnen', artist: '', year: 0 });
    expect(r.items[0].spotifyUri).toBeUndefined();
    expect(r.settings.cluePoints).toEqual([10, 8, 6, 4, 2]);
  });

  it('keeps an optional song', () => {
    const it0 = validateQuiz(quiz({}, [rebus({ spotifyUri: 'spotify:track:abc', artist: 'Ted Gärdestad', year: 1999, startMs: 5000 })])).rounds[0].items[0];
    expect(it0).toMatchObject({ spotifyUri: 'spotify:track:abc', artist: 'Ted Gärdestad', year: 1999, startMs: 5000 });
    expect(() => validateQuiz(quiz({}, [rebus({ spotifyUri: 'https://open.spotify.com/track/abc' })]))).toThrow(/spotify:track:/);
  });

  it('needs 2–6 clue lines, none empty or longer than 120 characters', () => {
    expect(() => validateQuiz(quiz({}, [rebus({ clues: ['🎅'] })]))).toThrow(/2–6 ledtrådar/);
    expect(() => validateQuiz(quiz({}, [rebus({ clues: ['1', '2', '3', '4', '5', '6', '7'] })]))).toThrow(/2–6 ledtrådar/);
    expect(() => validateQuiz(quiz({}, [rebus({ clues: ['🎅', '  '] })]))).toThrow(/ledtråd 2 är tom/);
    expect(() => validateQuiz(quiz({}, [rebus({ clues: ['🎅', 'x'.repeat(121)] })]))).toThrow(/högst 120 tecken/);
  });

  it('needs 1–8 rebuses', () => {
    expect(() => validateQuiz(quiz({}, Array.from({ length: 9 }, (_, i) => rebus({ id: `c${i}` }))))).toThrow(/1–8 rebusar/);
  });

  it('validates the points scale', () => {
    expect(validateQuiz(quiz({ settings: { cluePoints: [5, 3] } })).rounds[0].settings.cluePoints).toEqual([5, 3]);
    for (const bad of [[], [0], [1.5], [7, 6, 5, 4, 3, 2, 1], 'x']) {
      expect(() => validateQuiz(quiz({ settings: { cluePoints: bad } })), JSON.stringify(bad)).toThrow(/poängstegen/);
    }
  });

  it('cannot be the final', () => {
    expect(() => validateQuiz(quiz({ final: true }))).toThrow(/finalen kan inte vara av typen clues/);
  });

  it('lists a broken rebus as a problem without hiding the round', () => {
    const problems = quizProblems(quiz({}, [rebus(), rebus({ id: 'c2', clues: ['bara en'] })]));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/Runda 1, rebus 2: .*2–6 ledtrådar/);
  });
});
