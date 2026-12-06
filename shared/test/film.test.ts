import { describe, it, expect } from 'vitest';
import { quizProblems, validateQuiz } from '../src/quiz';
import { publicView, teamView } from '../src/views';
import { gameWith, run, score } from './helpers';

const IMG = `/media/${'a'.repeat(64)}.png`;
const film = (id: string, extra: Record<string, unknown> = {}) =>
  ({ id, title: `Film ${id}`, image: IMG, questions: [{ answer: `Film ${id}`, wrong: 'Ensam hemma' }], ...extra });
const quiz = (round: Record<string, unknown>) => ({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'Gissa filmen', type: 'film', ...round }] });

describe('film round', () => {
  it('film item needs image and title, not spotify', () => {
    const q = validateQuiz(quiz({ items: [film('a')] }));
    expect(q.rounds[0].items[0]).toMatchObject({ title: 'Film a', image: IMG, artist: '', year: 0 });
    expect(q.rounds[0].items[0].spotifyUri).toBeUndefined();
    expect(quizProblems(quiz({ items: [film('a', { image: undefined })] }))).toEqual([expect.stringMatching(/bild \(image\)/)]);
    expect(quizProblems(quiz({ items: [film('a', { image: '/media/../x.png' })] }))).toHaveLength(1);
  });

  it('accepts an embedded data url image', () => {
    expect(quizProblems(quiz({ items: [film('a', { image: 'data:image/png;base64,iVBORw0KGgo=' })] }))).toEqual([]);
  });

  it('film question defaults to Vilken film?', () => {
    expect(validateQuiz(quiz({ items: [film('a')] })).rounds[0].items[0].questions![0].text).toBe('Vilken film?');
  });

  it('film cannot be final', () => {
    expect(() => validateQuiz(quiz({ final: true, items: [film('a')] }))).toThrow(/finalen/);
  });

  it('film plays like questions', () => {
    let s = gameWith({ type: 'film', items: [film('a')] });
    s = run(s, { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q1: 'Film a' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'right' }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(1);
    expect(publicView(s).reveal!.title).toBe('Film a');
  });

  it('image only after play', () => {
    const s = gameWith({ type: 'film', items: [film('a')] });
    expect(publicView(s).image).toBeUndefined();
    expect(publicView(run(s, { type: 'play' })).image).toBe(IMG);
  });

  it('fifty on film shows two titles', () => {
    const s = run(gameWith({ type: 'film', items: [film('a')] }), { type: 'play' }, { type: 'usePowerup', teamId: 'a', kind: 'fifty' });
    expect(teamView(s, 'a').myFifty?.options?.q1).toEqual(['Ensam hemma', 'Film a']);
  });

  it('other round types still need spotifyUri', () => {
    const p = quizProblems({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'R', type: 'year', items: [{ id: 'x', title: 'T', artist: 'A', year: 1990 }] }] });
    expect(p).toEqual([expect.stringMatching(/spotifyUri/)]);
  });
});
