import { describe, it, expect } from 'vitest';
import { applyAction, createGame, GameError, normalizeState } from '../src/game';
import { validateQuiz } from '../src/quiz';
import { hostView, publicView, teamView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { run, score } from './helpers';

const finalRound = (over: Record<string, unknown> = {}) => ({
  id: 'f', type: 'final', title: 'Finalen', category: 'Julfilmer på 90-talet',
  items: [{ id: 'fi', spotifyUri: 'spotify:track:f', title: 'Låten', artist: 'Artisten', year: 1990, questions: [{ id: 'q', text: 'Vilken film?', answer: 'Ensam hemma' }] }],
  ...over,
});

/** Finalen med lagen Alfa (5 p), Beta (2 p) och Cesar (2 p), efter startRound. */
function game(): GameState {
  const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [finalRound()] });
  let s = createGame('ABCD', quiz);
  for (const [id, name] of [['a', 'Alfa'], ['b', 'Beta'], ['c', 'Cesar']]) s = applyAction(s, { type: 'join', teamId: id, name, color: id });
  s = run(s, { type: 'adjustScore', teamId: 'a', delta: 5 }, { type: 'adjustScore', teamId: 'b', delta: 2 }, { type: 'adjustScore', teamId: 'c', delta: 2 });
  return applyAction(s, { type: 'startRound' });
}
const wager = (teamId: string, amount: number): Action => ({ type: 'placeWager', teamId, amount });
const answer = (teamId: string, text: string): Action => ({ type: 'submitTexts', teamId, texts: { q: text }, now: 1 });
const judge = (teamId: string, verdict: 'right' | 'wrong' | 'half'): Action => ({ type: 'judgeText', teamId, questionId: 'q', verdict });
const open = (s: GameState) => run(s, { type: 'play' }, { type: 'openAnswers', now: 0 });
const showNext: Action = { type: 'nextFinal' };

/** Alfa satsar 3 och svarar rätt, Beta satsar 2 och svarar fel, Cesar satsar 1 och svarar inte. */
const revealed = () => run(open(run(game(), wager('a', 3), wager('b', 2), wager('c', 1))),
  answer('a', 'Ensam hemma'), answer('b', 'Grinchen'), judge('a', 'right'), judge('b', 'wrong'), { type: 'reveal' });

describe('Finalen', () => {
  it('takes wagers at the round intro and locks them when the question is shown', () => {
    const s = applyAction(game(), wager('a', 4));
    expect(s.wagers).toEqual({ a: 4 });
    expect(() => applyAction(applyAction(s, { type: 'play' }), wager('a', 1))).toThrow(/Insatsen är låst/);
  });

  it('judges the answers automatically, with accepted answers, so the reveal can start at once', () => {
    const quiz = validateQuiz({ id: 'q', title: 'Q', rounds: [finalRound({ items: [{ id: 'fi', questions: [{ id: 'q', text: 'Vilken film?', answer: 'Ensam hemma' }], accept: ['Home Alone'] }] })] });
    let s = createGame('ABCD', quiz);
    for (const id of ['a', 'b', 'c']) s = applyAction(s, { type: 'join', teamId: id, name: id, color: id });
    s = run(s, { type: 'startRound' }, { type: 'play' }, { type: 'openAnswers', now: 0 }, answer('a', 'home alone'), answer('b', 'Ensam hema'), answer('c', 'Grinchen'));
    expect(s.judgments).toEqual({ a: { q: 'right' }, b: { q: 'right' }, c: { q: 'wrong' } });
    // Quizmastern kan ändra innan avslöjandet.
    expect(run(s, judge('b', 'wrong'), { type: 'reveal' }).judgments.b).toEqual({ q: 'wrong' });
  });

  it('lets every team wager at least the floor, also with fewer points (and lose below zero)', () => {
    // Beta har 2 p men får satsa upp till 5.
    const s = run(open(run(game(), wager('b', 5))), answer('b', 'Fel film'), { type: 'reveal' });
    expect(score(s, 'b')).toBe(-3);
    expect(() => applyAction(game(), wager('b', 6))).toThrow(/mellan 0 och 5/);
    expect(() => applyAction(game(), wager('a', 6))).toThrow(/mellan 0 och 5/);
    const strict = validateQuiz({ id: 'q', title: 'Q', rounds: [finalRound({ settings: { wagerFloor: 0 } })] });
    let j = createGame('ABCD', strict);
    j = run(j, { type: 'join', teamId: 'b', name: 'B', color: 'b' }, { type: 'adjustScore', teamId: 'b', delta: 2 }, { type: 'startRound' });
    expect(() => applyAction(j, wager('b', 3))).toThrow(/mellan 0 och 2/);
  });

  it('judges right or wrong, never half', () => {
    const s = run(open(game()), answer('a', 'Ensam hemma'));
    expect(() => applyAction(s, judge('a', 'half'))).toThrow(GameError);
  });

  it('wins the wager when right and loses it when wrong or silent', () => {
    const s = revealed();
    expect(score(s, 'a')).toBe(8);
    expect(score(s, 'b')).toBe(0);
    expect(score(s, 'c')).toBe(1);
  });

  it('shows every answer first, but no verdict, wager, right answer or new score', () => {
    const s = revealed();
    for (const v of [publicView(s), teamView(s, 'a'), teamView(s, 'b')]) {
      // Från lägst poäng före finalen, och i namnordning vid lika.
      expect(v.finalReveal).toEqual({ stage: 'answers', teams: [{ teamId: 'b', answer: 'Grinchen' }, { teamId: 'c', answer: '' }, { teamId: 'a', answer: 'Ensam hemma' }] });
      expect(v.finalAnswer).toBeUndefined();
      expect(v.reveal).toBeUndefined();
      expect(v.teams.map(t => t.score)).toEqual([5, 2, 2]);
    }
    expect(JSON.stringify(publicView(s).finalReveal)).not.toMatch(/"(wager|before|after|place|correct)"/);
    expect(teamView(s, 'a').myAward).toBeUndefined();
  });

  it('then the right answer and the closed envelopes, still without wagers or new scores', () => {
    const facit = run(revealed(), showNext);
    expect(publicView(facit).finalAnswer).toBe('Ensam hemma');
    expect(publicView(facit).finalReveal).toMatchObject({ stage: 'facit', teams: [{ correct: false }, { correct: false }, { teamId: 'a', correct: true }] });
    const closed = run(facit, showNext);
    expect(publicView(closed).finalReveal?.stage).toBe('wagers');
    for (const s of [facit, closed]) {
      expect(JSON.stringify(publicView(s))).not.toMatch(/"(wager|before|after)"/);
      expect(publicView(s).teams.map(t => t.score)).toEqual([5, 2, 2]);
      expect(teamView(s, 'a').myAward).toBeUndefined();
      expect(hostView(s).awards).toEqual({});
    }
  });

  it('opens one envelope at a time from last place and keeps the last two secret', () => {
    const open1 = run(revealed(), showNext, showNext, showNext);
    const v = publicView(open1);
    expect(v.finalReveal).toMatchObject({ stage: 'open', now: 'b' });
    expect(v.finalReveal!.teams).toEqual([
      { teamId: 'b', answer: 'Grinchen', correct: false, opened: { wager: 2, before: 2, after: 0, place: 3 } },
      { teamId: 'c', answer: '', correct: false },
      { teamId: 'a', answer: 'Ensam hemma', correct: true },
    ]);
    expect(v.teams.map(t => t.score)).toEqual([5, 0, 2]);
    expect(teamView(open1, 'b').myAward).toBe(-2);
    expect(teamView(open1, 'a').myAward).toBeUndefined();
    expect(hostView(open1).awards).toEqual({ b: -2 });
    const duel = run(open1, showNext);
    expect(publicView(duel).finalReveal).toMatchObject({ stage: 'duel', left: ['a', 'c'] });
    expect(publicView(duel).finalReveal!.teams.filter(t => t.opened)).toHaveLength(1);
    expect(publicView(duel).teams.map(t => t.score)).toEqual([5, 0, 2]);
    expect(() => applyAction(duel, showNext)).toThrow(/Bara vinnaren/);
  });

  it('shows the winner only after the last two, and undo goes back to them', () => {
    const steps = [revealed()];
    for (let i = 0; i < 4; i++) {
      expect(() => applyAction(steps[i], { type: 'next' })).toThrow(/Avslöja alla lag först/);
      steps.push(run(steps[i], showNext));
    }
    const w = run(steps[4], { type: 'next', song: true });
    expect(w.phase).toBe('finished');
    expect(publicView(w).ending).toMatchObject({ stage: 'winner', song: true, answer: 'Ensam hemma', teams: [{ id: 'a', score: 8 }] });
    expect(publicView(w).finalReveal).toBeUndefined();
    expect(teamView(w, 'b').myResult).toEqual({ place: 3, score: 0 });
    expect(publicView(run(w, { type: 'undo', now: 0 })).finalReveal?.stage).toBe('duel');
    expect(publicView(run(w, { type: 'nextEnding' })).ending?.stage).toBe('podium');
  });

  it('a single team goes straight from the envelope to the winner', () => {
    let s = createGame('ABCD', validateQuiz({ id: 'q', title: 'Q', rounds: [finalRound()] }));
    s = open(run(s, { type: 'join', teamId: 'a', name: 'Alfa', color: 'a' }, { type: 'startRound' }));
    s = run(s, { type: 'reveal' }, showNext, showNext);
    expect(hostView(s).finalNext).toEqual({ stage: 'winner' });
    expect(run(s, { type: 'next' }).ending?.stage).toBe('winner');
  });

  it('keeps every tied team for the last step', () => {
    // b och c slutar lika på andra plats: ingen av dem får ett eget kuvert.
    let s = run(open(run(game(), wager('a', 0), wager('b', 0), wager('c', 0))), { type: 'reveal' });
    s = run(s, showNext, showNext, showNext);
    expect(publicView(s).finalReveal).toMatchObject({ stage: 'duel', left: ['a', 'b', 'c'] });
  });

  it('follows a corrected score when the next envelope is picked', () => {
    const s = run(revealed(), showNext, showNext, { type: 'adjustScore', teamId: 'b', delta: 4 }, showNext);
    expect(publicView(s).finalReveal).toMatchObject({ stage: 'open', now: 'c' });
  });

  it('undoes one step at a time', () => {
    const s = run(revealed(), showNext, showNext, showNext, { type: 'undo', now: 0 });
    expect(publicView(s).finalReveal?.stage).toBe('wagers');
    expect(JSON.stringify(publicView(s))).not.toContain('"wager"');
  });

  it('tells the host what the next press shows, never which team', () => {
    let s = revealed();
    const next = [];
    for (let i = 0; i < 4; i++) { next.push(hostView(s).finalNext); s = run(s, showNext); }
    expect([...next, hostView(s).finalNext]).toEqual([{ stage: 'facit' }, { stage: 'wagers' }, { stage: 'open', place: 3 }, { stage: 'duel' }, { stage: 'winner' }]);
  });

  it('can be loaded again after a server restart, in the middle of the final', () => {
    const s = run(revealed(), showNext);
    expect(normalizeState(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });

  it('restarts the reveal in a room saved by the older version', () => {
    const { finalStep: _f, ...old } = revealed();
    expect(normalizeState({ ...old, finalOrder: ['b', 'c', 'a'], finalShown: 1 } as never).finalStep).toEqual({ stage: 'answers', placed: [] });
  });

  it('lets a team that joins after the wagers play on 0 and reveals it too', () => {
    const late = run(open(run(game(), wager('a', 3))), { type: 'join', teamId: 'd', name: 'Dora', color: 'd' });
    expect(() => applyAction(late, wager('d', 0))).toThrow(/Insatsen är låst/);
    const s = run(late, answer('a', 'Ensam hemma'), judge('a', 'right'), { type: 'reveal' });
    expect(publicView(s).finalReveal!.teams.map(t => t.teamId)).toEqual(['d', 'b', 'c', 'a']);
    expect(score(s, 'd')).toBe(0);
  });

  it('shows the category and the standings at the round intro', () => {
    const v = publicView(game());
    expect(v.category).toBe('Julfilmer på 90-talet');
    expect(v.standings?.teams.map(t => t.score)).toEqual([5, 2, 2]);
  });

  it('allows no power-ups', () => {
    expect(() => applyAction(game(), { type: 'usePowerup', teamId: 'a', kind: 'joker' })).toThrow('Inga power-ups i finalen');
  });
});

describe('Finalen – format', () => {
  const quiz = (...rounds: unknown[]) => ({ id: 'q', title: 'Q', rounds });
  const intro = { id: 'i', type: 'intro', title: 'Intro', items: [{ id: 'x', spotifyUri: 'spotify:track:x', title: 'T', artist: 'A', year: 1990 }] };

  it('answers in 45 seconds by default and keeps the category', () => {
    const r = validateQuiz(quiz(finalRound())).rounds[0];
    expect(r.settings.answerSeconds).toBe(45);
    expect(r.category).toBe('Julfilmer på 90-talet');
  });

  it('must be the last round, and only one', () => {
    expect(() => validateQuiz(quiz(finalRound(), intro))).toThrow(/sista/);
    expect(() => validateQuiz(quiz(finalRound({ id: 'f1' }), finalRound({ id: 'f2' })))).toThrow(/sista/);
  });

  it('needs a category of at most 80 characters', () => {
    expect(() => validateQuiz(quiz(finalRound({ category: '' })))).toThrow(/kategori/);
    expect(() => validateQuiz(quiz(finalRound({ category: 'x'.repeat(81) })))).toThrow(/80 tecken/);
  });

  it('has exactly one item with one question', () => {
    const it0 = finalRound().items[0];
    expect(() => validateQuiz(quiz(finalRound({ items: [it0, { ...it0, id: 'fj' }] })))).toThrow(/en fråga/);
    expect(() => validateQuiz(quiz(finalRound({ items: [{ ...it0, questions: [it0.questions[0], { id: 'q2', text: 'x', answer: 'y' }] }] })))).toThrow(/en fråga/);
  });

  it('can be played without a song', () => {
    const { spotifyUri: _s, ...noSong } = finalRound().items[0];
    expect(validateQuiz(quiz(finalRound({ items: [noSong] }))).rounds[0].items[0].spotifyUri).toBeUndefined();
  });
});
