import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import { choicesFor, publicView, teamView } from '../src';
import { validateQuiz } from '../src/quiz';
import { gameWith, item, run, score } from './helpers';

// Fritt svar med dömning finns kvar i Gissa julfilmen och Fortsätt texten.
const IMG = `/media/${'a'.repeat(64)}.png`;
const questions = [{ id: 'film', text: 'Vilken film?', answer: 'Love Actually' }, { id: 'ar', text: 'Vilket år?', answer: '2003', points: 2 }];
const answering = () => run(gameWith({ type: 'film', items: [{ id: 'a', title: 'Love Actually', image: IMG, questions }] }), { type: 'play' }, { type: 'openAnswers', now: 0 });

describe('free-text answers (film)', () => {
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

const mc = [
  { id: 'band', text: 'Vilket band?', answer: 'Coldplay', wrongs: ['Keane', 'Travis', 'Muse'] },
  { id: 'stad', text: 'Vilken stad?', answer: 'London', wrongs: ['Paris', 'Oslo', 'Rom'], points: 2 },
];
const mcGame = (extra: Record<string, unknown> = {}) => gameWith({ type: 'questions', items: [item('a', 2010, { questions: mc })], ...extra });
const mcAnswering = () => run(mcGame(), { type: 'play' }, { type: 'openAnswers', now: 0 });
const pick = (teamId: string, texts: Record<string, string>) => ({ type: 'submitTexts' as const, teamId, texts, now: 1 });

describe('multiple-choice questions', () => {
  it('gives four choices in a fixed order', () => {
    const q = { id: 'band', text: 'x', answer: 'Coldplay', points: 1, wrongs: ['Keane', 'Travis', 'Muse'] };
    const c = choicesFor('a', q);
    expect(c).toEqual(choicesFor('a', q));
    expect([...c].sort()).toEqual(['Coldplay', 'Keane', 'Muse', 'Travis']);
  });

  it('spreads the right answer over the positions', () => {
    const at = new Set(Array.from({ length: 20 }, (_, i) => choicesFor('a', { id: `q${i}`, text: 'x', answer: 'R', points: 1, wrongs: ['A', 'B', 'C'] }).indexOf('R')));
    expect(at.size).toBeGreaterThanOrEqual(3);
  });

  it('judges a choice right away', () => {
    const s = run(mcAnswering(), pick('a', { band: 'Coldplay', stad: 'Paris' }));
    expect(s.judgments.a).toEqual({ band: 'right', stad: 'wrong' });
    const changed = run(s, pick('a', { stad: 'London' }));
    expect(changed.judgments.a).toEqual({ band: 'right', stad: 'right' });
  });

  it('refuses a text that is not one of the choices', () => {
    expect(() => applyAction(mcAnswering(), pick('a', { band: 'Abba' }))).toThrow(/Okänt alternativ/);
  });

  it('cannot be judged by the quizmaster', () => {
    const s = run(mcAnswering(), pick('a', { band: 'Keane' }));
    expect(() => applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'band', verdict: 'right' })).toThrow(GameError);
  });

  it('gives the question points for a right choice, doubled by the joker', () => {
    const s = run(mcAnswering(), pick('a', { band: 'Coldplay', stad: 'London' }), pick('b', { band: 'Muse', stad: 'London' }), { type: 'reveal' });
    expect(score(s, 'a')).toBe(3);
    expect(score(s, 'b')).toBe(2);
    const joker = run(mcGame(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, { type: 'play' }, { type: 'openAnswers', now: 0 }, pick('a', { band: 'Coldplay' }), { type: 'reveal' });
    expect(score(joker, 'a')).toBe(2);
  });

  it('answers in 30 seconds by default', () => {
    expect(mcGame().quiz.rounds[0].settings.answerSeconds).toBe(30);
  });

  it('shows the choices in the views', () => {
    const v = publicView(run(mcGame(), { type: 'play' }));
    expect(v.questions?.[0].choices).toEqual(choicesFor('a', { ...mc[0], points: 1 }));
    expect(JSON.stringify(v)).not.toMatch(/"answer"/);
  });

  it('hides two wrong choices with 50/50', () => {
    const s = run(mcGame(), { type: 'play' }, { type: 'usePowerup', teamId: 'a', kind: 'fifty' });
    const hidden = teamView(s, 'a').myFifty?.hidden;
    const wrongFirst = choicesFor('a', { ...mc[0], points: 1 }).filter(c => c !== 'Coldplay').slice(0, 2);
    expect(hidden?.band).toEqual(wrongFirst);
    expect(hidden?.stad).toHaveLength(2);
    expect(hidden?.stad).not.toContain('London');
    expect(teamView(s, 'b').myFifty).toBeUndefined();
  });
});

describe('multiple-choice format', () => {
  const quiz = (q: Record<string, unknown>) => ({ id: 'q', title: 'Q', rounds: [{ id: 'r', type: 'questions', title: 'F', items: [item('a', 2010, { questions: [{ text: 'Vilket band?', answer: 'Coldplay', ...q }] })] }] });

  it('needs exactly three wrong choices', () => {
    expect(() => validateQuiz(quiz({}))).toThrow('Följdfrågor behöver tre felaktiga alternativ (wrongs).');
    expect(() => validateQuiz(quiz({ wrongs: ['A', 'B'] }))).toThrow('Följdfrågor behöver tre felaktiga alternativ (wrongs).');
  });

  it('needs the choices to differ from each other and from the answer', () => {
    expect(() => validateQuiz(quiz({ wrongs: ['A', ' a ', 'B'] }))).toThrow(/olika/);
    expect(() => validateQuiz(quiz({ wrongs: ['coldplay', 'A', 'B'] }))).toThrow(/olika/);
  });

  it('trims the wrong choices', () => {
    expect(validateQuiz(quiz({ wrongs: [' A ', 'B', 'C'] })).rounds[0].items[0].questions![0].wrongs).toEqual(['A', 'B', 'C']);
  });
});
