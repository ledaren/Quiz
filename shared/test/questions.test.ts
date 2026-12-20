import { describe, it, expect } from 'vitest';
import { applyAction, GameError, normalizeState, SONG_INTRO_MS } from '../src/game';
import { choicesFor, hostView, publicView, teamView } from '../src';
import type { Action } from '../src/types';
import { validateQuiz } from '../src/quiz';
import { LATE_TEXT_MS } from '../src/rounds/common';
import { gameWith, item, run, score } from './helpers';

// Fritt svar med dömning finns kvar i Gissa julfilmen och Fortsätt texten.
const IMG = `/media/${'a'.repeat(64)}.png`;
const questions = [{ id: 'film', text: 'Vilken film?', answer: 'Love Actually', points: 1 }, { id: 'ar', text: 'Vilket år?', answer: '2003', points: 2 }];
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
    const closes = answering().answersClosesAt!;
    const late = (now: number) => applyAction(answering(), { type: 'submitTexts', teamId: 'a', texts: { film: 'x' }, now });
    expect(late(closes + LATE_TEXT_MS).texts.a.film).toBe('x');
    expect(() => late(closes + LATE_TEXT_MS + 1)).toThrow(/Tiden/);
  });

  it('takes the last keystrokes for a moment after closing, but never after the reveal', () => {
    const text = (now: number): Action => ({ type: 'submitTexts', teamId: 'a', texts: { film: 'Love Actually' }, now });
    const closed = run(answering(), { type: 'closeAnswers', now: 5000 });
    const s = applyAction(closed, text(5000 + LATE_TEXT_MS));
    expect(s.phase).toBe('playing');
    expect(s.judgments.a.film).toBe('right');
    expect(() => applyAction(closed, text(5001 + LATE_TEXT_MS))).toThrow(GameError);
    expect(() => run(closed, { type: 'reveal' }, text(5001))).toThrow(GameError);
    expect(() => run(closed, { type: 'reveal' }, { type: 'next' }, text(5001))).toThrow(GameError);
  });

  it('multiple choice has no extra time', () => {
    const mc = run(gameWith({ type: 'questions', items: [item('a', 1990, { questions: [{ id: 'q', text: 'Vem?', answer: 'A', wrongs: ['B', 'C', 'D'] }] })] }), { type: 'play' }, { type: 'openAnswers', now: 0 });
    expect(() => applyAction(mc, { type: 'submitTexts', teamId: 'a', texts: { q: 'A' }, now: mc.answersClosesAt! + 1 })).toThrow(/Tiden/);
    expect(() => run(mc, { type: 'closeAnswers', now: 5000 }, { type: 'submitTexts', teamId: 'a', texts: { q: 'A' }, now: 5001 })).toThrow(GameError);
  });

  it('counts the reveals, and undo does not count backwards', () => {
    const s = run(answering(), { type: 'reveal' });
    expect(publicView(s).revealCount).toBe(1);
    const undone = run(s, { type: 'undo', now: 1 });
    expect([undone.phase, publicView(undone).revealCount]).toEqual(['answering', 1]);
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
    // 4 p för en rätt rad och 40 s svarstid som standard.
    expect(s.lastAwards).toEqual({ a: 4 });
    expect(s.quiz.rounds[0].settings.answerSeconds).toBe(40);
  });

  it('suggests a verdict for every unjudged line to the quizmaster', () => {
    const s = run(gameWith({ type: 'lyrics', items: [item('a', 1990, { startMs: 1000, pauseMs: 5000, questions: [{ answer: 'på jordens mörka rund' }] })] }, ['a', 'b', 'c']),
      { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q1: 'Pa jordens morka runt' }, now: 1 },
      { type: 'submitTexts', teamId: 'b', texts: { q1: 'jordens rund' }, now: 1 },
      { type: 'submitTexts', teamId: 'c', texts: { q1: 'i stugan varm' }, now: 1 });
    expect(hostView(s).suggestions).toEqual({ a: { q1: 'right' }, b: { q1: 'half' }, c: { q1: 'wrong' } });
    const judged = run(s, { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'half' });
    expect(hostView(judged).suggestions?.a).toBeUndefined();
    expect(publicView(s)).not.toHaveProperty('suggestions');
  });

  it('changing an answer clears its earlier judgment', () => {
    const s = run(answering(),
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Love Actually' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'right' },
      { type: 'submitTexts', teamId: 'a', texts: { film: 'Titanic' }, now: 2 });
    // Filmrundan rättar det nya svaret automatiskt.
    expect(s.judgments.a?.film).toBe('wrong');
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
const show = { type: 'showAnswer' as const };
const next = { type: 'nextQuestion' as const, now: 10 };

describe('one multiple-choice question at a time', () => {
  it('shows only the current question until the song is revealed', () => {
    const v = publicView(mcAnswering());
    expect(v.questions?.map(q => q.id)).toEqual(['band']);
    expect([v.questionNo, v.questionCount]).toEqual([1, 2]);
    const second = publicView(run(mcAnswering(), show, next));
    expect(second.questions?.map(q => q.id)).toEqual(['stad']);
    expect(second.questionNo).toBe(2);
    expect(publicView(run(mcAnswering(), show, next, show)).questions?.map(q => q.id)).toEqual(['band', 'stad']);
  });

  it('accepts only the open question', () => {
    expect(() => applyAction(mcAnswering(), pick('a', { stad: 'London' }))).toThrow('Den frågan är inte öppen');
  });

  it('locks an answer when the team taps', () => {
    const s = run(mcAnswering(), pick('a', { band: 'Keane' }));
    expect(() => applyAction(s, pick('a', { band: 'Coldplay' }))).toThrow('Svaret är låst');
  });

  it('closes the question when every connected team has answered', () => {
    const three = () => run(gameWith({ type: 'questions', items: [item('a', 2010, { questions: mc })] }, ['a', 'b', 'c']), { type: 'play' }, { type: 'openAnswers', now: 0 });
    expect(run(three(), pick('a', { band: 'Keane' }), pick('b', { band: 'Muse' })).answersClosesAt).toBe(20000);
    expect(run(three(), pick('a', { band: 'Keane' }), pick('b', { band: 'Muse' }), pick('c', { band: 'Muse' })).answersClosesAt).toBe(1);
    expect(run(three(), { type: 'setConnected', teamId: 'c', connected: false }, pick('a', { band: 'Keane' }), pick('b', { band: 'Muse' })).answersClosesAt).toBe(1);
  });

  it('closes the question when the last team still to answer disconnects', () => {
    const three = () => run(gameWith({ type: 'questions', items: [item('a', 2010, { questions: mc })] }, ['a', 'b', 'c']), { type: 'play' }, { type: 'openAnswers', now: 0 });
    const gone = run(three(), pick('a', { band: 'Keane' }), pick('b', { band: 'Muse' }), { type: 'setConnected', teamId: 'c', connected: false });
    expect([gone.phase, gone.answersClosesAt]).toEqual(['playing', undefined]);
    expect(run(three(), pick('a', { band: 'Keane' }), { type: 'setConnected', teamId: 'c', connected: false }).phase).toBe('answering');
  });

  it('shows the answer and who picked what', () => {
    const s = run(mcAnswering(), pick('a', { band: 'Keane' }), show);
    expect(s.phase).toBe('playing');
    expect(publicView(s).questionReveal).toEqual({ questionId: 'band', answer: 'Coldplay', picks: { a: 'Keane' } });
    expect(publicView(mcAnswering()).questionReveal).toBeUndefined();
    expect(() => applyAction(s, pick('b', { band: 'Coldplay' }))).toThrow(GameError);
    expect(() => applyAction(s, show)).toThrow(GameError);
  });

  it('opens the next question straight away', () => {
    expect(() => applyAction(mcAnswering(), next)).toThrow(GameError);
    const s = run(mcAnswering(), show, next);
    expect([s.questionNo, s.questionShown, s.phase, s.answersClosesAt]).toEqual([1, false, 'answering', 20010]);
    expect(publicView(s).questionReveal).toBeUndefined();
    expect(() => applyAction(run(s, show), next)).toThrow(GameError);
  });

  it("gives the song's points together with the last answer", () => {
    const first = run(mcAnswering(), pick('a', { band: 'Coldplay' }), show);
    expect([first.phase, score(first, 'a')]).toEqual(['playing', 0]);
    const last = run(first, next, pick('a', { stad: 'London' }));
    // 2 + 2 p, och alla rätt ger Fullt hus: +1 p. Samma sak vare sig quizmastern visar svaret eller tiden går ut.
    for (const end of [show, { type: 'closeAnswers', auto: true } as const]) {
      const s = run(last, end);
      expect([s.phase, s.questionShown, score(s, 'a')]).toEqual(['revealed', true, 5]);
      expect(publicView(s).reveal?.questionAnswers).toEqual({ band: 'Coldplay', stad: 'London' });
    }
  });

  it('undoes the last answer together with the points', () => {
    const last = run(mcAnswering(), pick('a', { band: 'Coldplay' }), show, next, pick('a', { stad: 'London' }));
    const back = run(last, show, { type: 'undo', now: 20 });
    expect([back.phase, back.questionNo, back.questionShown, score(back, 'a')]).toEqual(['answering', 1, false, 0]);
    expect(back.texts.a).toEqual({ band: 'Coldplay', stad: 'London' });
    expect(score(run(back, show), 'a')).toBe(5);
  });

  it('shows the song from the start, but never the answers', () => {
    const intro = mcGame();
    expect(publicView(intro).song).toBeUndefined();
    const v = publicView(run(intro, { type: 'play', now: 0 }));
    expect(v.song).toMatchObject({ year: 2010 });
    expect(v.reveal).toBeUndefined();
    expect(JSON.stringify(v)).not.toMatch(/"answer"/);
    const other = publicView(run(gameWith({ type: 'nearYear', items: [item('a', 2010)] }), { type: 'play', now: 0 }));
    expect(other.song).toBeUndefined();
  });

  it('presents the song before the first question only, without taking time from the answers', () => {
    const s = run(mcGame(), { type: 'play', now: 1000 });
    expect([publicView(s).songIntroUntil, s.answersClosesAt]).toEqual([1000 + SONG_INTRO_MS, 1000 + SONG_INTRO_MS + 20_000]);
    const second = run(s, show, next);
    expect([publicView(second).songIntroUntil, second.answersClosesAt]).toEqual([undefined, 20_010]);
  });

  it('undoes showAnswer and nextQuestion one step at a time', () => {
    const back = run(mcAnswering(), show, next, { type: 'undo', now: 20 });
    expect([back.questionNo, back.questionShown, back.phase]).toEqual([0, true, 'playing']);
    const before = run(mcAnswering(), pick('a', { band: 'Coldplay' }), show, { type: 'undo', now: 21 });
    expect([before.questionNo, before.questionShown, before.phase]).toEqual([0, false, 'answering']);
    expect(before.judgments.a).toEqual({ band: 'right' });
  });

  it('50/50 hides two wrong choices on the current question only and can be used again on the next', () => {
    const s = run(mcAnswering(), { type: 'usePowerup', teamId: 'a', kind: 'fifty' });
    s.powerups.a.fifty = 1;
    expect(() => applyAction(s, { type: 'usePowerup', teamId: 'a', kind: 'fifty' })).toThrow('Ni har redan 50/50 på den här frågan');
    const second = run(s, show, next);
    expect(teamView(second, 'a').myFifty).toBeUndefined();
    second.powerups.a.fifty = 1;
    expect(Object.keys(teamView(run(second, { type: 'usePowerup', teamId: 'a', kind: 'fifty' }), 'a').myFifty?.hidden ?? {})).toEqual(['stad']);
  });

  it('reads a saved state without questionNo as the first question', () => {
    const { questionNo: _q, ...old } = mcAnswering();
    expect(normalizeState(old as never).questionNo).toBe(0);
  });
});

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
    expect(run(mcAnswering(), pick('a', { band: 'Coldplay' })).judgments.a).toEqual({ band: 'right' });
    expect(run(mcAnswering(), pick('a', { band: 'Keane' })).judgments.a).toEqual({ band: 'wrong' });
  });

  it('refuses a text that is not one of the choices', () => {
    expect(() => applyAction(mcAnswering(), pick('a', { band: 'Abba' }))).toThrow(/Okänt alternativ/);
  });

  it('cannot be judged by the quizmaster', () => {
    const s = run(mcAnswering(), pick('a', { band: 'Keane' }));
    expect(() => applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'band', verdict: 'right' })).toThrow(GameError);
  });

  it('gives the question points for a right choice, doubled by the joker', () => {
    const s = run(mcAnswering(), pick('a', { band: 'Coldplay' }), pick('b', { band: 'Muse' }), show, next,
      pick('a', { stad: 'London' }), pick('b', { stad: 'London' }), show);
    expect(score(s, 'a')).toBe(5);
    expect(score(s, 'b')).toBe(2);
    const joker = run(mcGame(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, { type: 'play' }, { type: 'openAnswers', now: 0 }, pick('a', { band: 'Coldplay' }), { type: 'reveal' });
    expect(score(joker, 'a')).toBe(4);
  });

  it('answers in 20 seconds and gives 2 p per question by default', () => {
    const r = mcGame().quiz.rounds[0];
    expect(r.settings.answerSeconds).toBe(20);
    expect(r.items[0].questions?.[0].points).toBe(2);
  });

  it('gives a full-house bonus for every question right, doubled by the joker, and shows it at the reveal', () => {
    const all = (s: ReturnType<typeof mcGame>) => run(s, { type: 'play' }, { type: 'openAnswers', now: 0 }, pick('a', { band: 'Coldplay' }), pick('b', { band: 'Muse' }), show, next,
      pick('a', { stad: 'London' }), pick('b', { stad: 'London' }), show);
    const s = all(mcGame());
    expect(s.lastAwards).toEqual({ a: 5, b: 2 });
    expect(publicView(s).reveal?.fullHouse).toEqual(['a']);
    expect(all(run(mcGame(), { type: 'usePowerup', teamId: 'a', kind: 'joker' })).lastAwards?.a).toBe(10);
    expect(all(mcGame({ settings: { fullHouseBonus: 0 } })).lastAwards).toEqual({ a: 4, b: 2 });
    // En låt med en enda fråga har inget Fullt hus.
    const one = run(gameWith({ type: 'questions', items: [item('a', 2010, { questions: [mc[0]] })] }), { type: 'play' }, { type: 'openAnswers', now: 0 }, pick('a', { band: 'Coldplay' }), show);
    expect(one.lastAwards).toEqual({ a: 2 });
    expect(publicView(one).reveal?.fullHouse).toBeUndefined();
  });

  it('opens the first question when the song starts, unless turned off', () => {
    const s = run(mcGame(), { type: 'play', now: 1000 });
    expect([s.phase, s.questionNo, s.answersClosesAt]).toEqual(['answering', 0, 21000 + SONG_INTRO_MS]);
    expect(run(mcGame({ settings: { openOnPlay: false } }), { type: 'play', now: 1000 }).phase).toBe('playing');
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
    expect(hidden).toEqual({ band: wrongFirst });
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
