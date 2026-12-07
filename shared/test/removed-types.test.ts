import { describe, it, expect } from 'vitest';
import { quizProblems, validateQuiz } from '../src/quiz';

const song = { id: 'a', spotifyUri: 'spotify:track:a', title: 'T', artist: 'A', year: 1990 };
const quiz = (round: Record<string, unknown>) => ({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'R', items: [song], ...round }] });

describe('removed round types', () => {
  it('explains that Vilket år is gone', () => {
    expect(() => validateQuiz(quiz({ type: 'year' }))).toThrow('Rundtypen Vilket år finns inte längre – använd Närmast året eller Tidslinjen.');
  });

  it('explains that Röda tråden is gone', () => {
    expect(() => validateQuiz(quiz({ type: 'thread', thread: 'Snö' }))).toThrow('Röda tråden finns inte längre – använd Vart är vi på väg.');
  });

  it('explains that Ledtrådar is gone', () => {
    expect(() => validateQuiz(quiz({ type: 'clues' }))).toThrow('Ledtrådar finns inte längre – använd Vart är vi på väg.');
  });

  it('explains that the final flag is gone', () => {
    expect(() => validateQuiz(quiz({ type: 'nearYear', final: true }))).toThrow('final: true finns inte längre – lägg till en runda av typen Finalen sist.');
  });

  it('lists them as problems for the editor', () => {
    expect(quizProblems(quiz({ type: 'thread', thread: 'Snö' }))).toEqual(['Runda 1: Röda tråden finns inte längre – använd Vart är vi på väg.']);
  });
});
