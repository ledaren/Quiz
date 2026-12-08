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

  it('judges the title automatically, with accepted titles and small typos, and 45 s to discuss', () => {
    const s = run(gameWith({ type: 'film', items: [film('a', { title: 'Lejonkungen', accept: ['The Lion King'], questions: [{ answer: 'Lejonkungen' }] })] }, ['a', 'b', 'c']),
      { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q1: 'lion king' }, now: 1 },
      { type: 'submitTexts', teamId: 'b', texts: { q1: 'Lejonkugen' }, now: 1 },
      { type: 'submitTexts', teamId: 'c', texts: { q1: 'Djungelboken' }, now: 1 });
    expect(s.judgments).toEqual({ a: { q1: 'right' }, b: { q1: 'right' }, c: { q1: 'wrong' } });
    expect(s.quiz.rounds[0].settings.answerSeconds).toBe(45);
    // Quizmasterns dom står sig tills laget ändrar sitt svar.
    const over = run(s, { type: 'judgeText', teamId: 'c', questionId: 'q1', verdict: 'half' }, { type: 'submitTexts', teamId: 'c', texts: { q1: 'Djungelboken' }, now: 2 }, { type: 'reveal' });
    expect(over.lastAwards).toEqual({ a: 3, b: 3, c: 1.5 });
  });

  it('opens the answers when the image is shown, unless openOnPlay is off', () => {
    const s = run(gameWith({ type: 'film', items: [film('a')] }), { type: 'play', now: 1000 });
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBe(46_000);
    const off = run(gameWith({ type: 'film', items: [film('a')], settings: { openOnPlay: false } }), { type: 'play', now: 1000 });
    expect(off.phase).toBe('playing');
  });

  it('shows a team as done on the TV only after Vi är klara, not while it types', () => {
    let s = run(gameWith({ type: 'film', items: [film('a')] }), { type: 'play', now: 0 }, { type: 'submitTexts', teamId: 'a', texts: { q1: 'Ens' }, now: 1 });
    expect(publicView(s).answeredTeamIds).toEqual([]);
    s = run(s, { type: 'submitTexts', teamId: 'a', texts: { q1: 'Ensam hemma' }, done: true, now: 2 });
    expect(publicView(s).answeredTeamIds).toEqual(['a']);
    // Ändrar laget svaret efteråt är det inte klart längre.
    s = run(s, { type: 'submitTexts', teamId: 'a', texts: { q1: 'Ensam hemma 2' }, now: 3 });
    expect(publicView(s).answeredTeamIds).toEqual([]);
  });

  it('can have a song from the film', () => {
    const it = validateQuiz(quiz({ items: [film('a', { spotifyUri: 'spotify:track:x', startMs: 5000 })] })).rounds[0].items[0];
    expect([it.spotifyUri, it.startMs]).toEqual(['spotify:track:x', 5000]);
  });

  it('film plays like questions', () => {
    let s = gameWith({ type: 'film', items: [film('a')] });
    s = run(s, { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q1: 'Film a' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'right' }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(3);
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
    const p = quizProblems({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'R', type: 'nearYear', items: [{ id: 'x', title: 'T', artist: 'A', year: 1990 }] }] });
    expect(p).toEqual([expect.stringMatching(/spotifyUri/)]);
  });
});
