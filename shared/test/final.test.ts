import { describe, it, expect } from 'vitest';
import { applyAction, createGame, GameError } from '../src/game';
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
const showNext: Action = { type: 'revealFinalTeam' };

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

  it('reveals the teams from the lowest score, by name on a tie', () => {
    expect(revealed().finalOrder).toEqual(['b', 'c', 'a']);
  });

  it('hides wagers, answers and new scores until a team is revealed', () => {
    const s = revealed();
    const v = publicView(s);
    const text = JSON.stringify(v);
    expect(text).not.toMatch(/"wager"/);
    expect(text).not.toContain('Grinchen');
    expect(text).not.toContain('Ensam hemma');
    expect(v.teams.map(t => t.score)).toEqual([5, 2, 2]);
    expect(v.finalReveal).toEqual([]);
    expect(JSON.stringify(teamView(s, 'b'))).not.toContain('Ensam hemma');
    expect(teamView(s, 'a').myAward).toBeUndefined();
  });

  it('reveals one team at a time with answer, verdict, wager and new score', () => {
    const s = run(revealed(), showNext);
    const v = publicView(s);
    expect(v.finalReveal).toEqual([{ teamId: 'b', answer: 'Grinchen', correct: false, wager: 2, before: 2, after: 0 }]);
    expect(v.teams.find(t => t.id === 'b')!.score).toBe(0);
    expect(v.teams.find(t => t.id === 'a')!.score).toBe(5);
    expect(v.finalAnswer).toBeUndefined();
    const two = run(s, showNext);
    expect(publicView(two).finalReveal?.map(r => r.teamId)).toEqual(['b', 'c']);
    expect(publicView(two).finalReveal?.[1]).toEqual({ teamId: 'c', correct: false, wager: 1, before: 2, after: 1 });
    expect(() => applyAction(two, showNext)).toThrow(GameError);
  });

  it("keeps the last team's verdict, new score and the right answer secret until the winner is shown", () => {
    const s = run(revealed(), showNext, showNext, { type: 'revealFinalTeam', only: 'wager' }, { type: 'revealFinalTeam', only: 'answer' });
    for (const v of [publicView(s), teamView(s, 'a'), teamView(s, 'b')]) {
      expect(v.finalWager).toEqual({ teamId: 'a', wager: 3, before: 5, answer: 'Ensam hemma' });
      expect(v.finalReveal).toHaveLength(2);
      expect(v.finalAnswer).toBeUndefined();
      expect(v.reveal).toBeUndefined();
      expect(v.teams.find(t => t.id === 'a')!.score).toBe(5);
    }
    expect(teamView(s, 'a').myAward).toBeUndefined();
    const w = run(s, { type: 'next', song: true });
    expect(w.phase).toBe('finished');
    expect(publicView(w).ending).toMatchObject({ stage: 'winner', song: true, answer: 'Ensam hemma', teams: [{ id: 'a', score: 8 }] });
    expect(teamView(w, 'b').myResult).toEqual({ place: 3, score: 0 });
    expect(publicView(run(w, { type: 'undo', now: 0 })).finalWager).toEqual({ teamId: 'a', wager: 3, before: 5, answer: 'Ensam hemma' });
    expect(publicView(run(w, { type: 'nextEnding' })).ending?.stage).toBe('podium');
  });

  it('a single team goes straight to the winner', () => {
    let s = createGame('ABCD', validateQuiz({ id: 'q', title: 'Q', rounds: [finalRound()] }));
    s = open(run(s, { type: 'join', teamId: 'a', name: 'Alfa', color: 'a' }, { type: 'startRound' }));
    s = run(s, { type: 'reveal' }, { type: 'revealFinalTeam', only: 'answer' }, { type: 'next' });
    expect(s.ending?.stage).toBe('winner');
  });

  it('goes to the final standings only when every team is revealed', () => {
    expect(() => applyAction(run(revealed(), showNext), { type: 'next' })).toThrow(/Avslöja alla lag först/);
    // Sista lagets svar måste ha visats först.
    expect(() => applyAction(run(revealed(), showNext, showNext), { type: 'next' })).toThrow(/Avslöja alla lag först/);
    expect(run(revealed(), showNext, showNext, { type: 'revealFinalTeam', only: 'answer' }, { type: 'next' }).phase).toBe('finished');
  });

  it("keeps the host's team list in step with the TV until each team is revealed", () => {
    const before = hostView(revealed());
    expect(before.teams.map(t => t.score)).toEqual([5, 2, 2]);
    expect(before.awards).toEqual({});
    const one = hostView(run(revealed(), showNext));
    expect(one.teams.map(t => t.score)).toEqual([5, 0, 2]);
    expect(one.awards).toEqual({ b: -2 });
  });

  it('undoes one team reveal at a time', () => {
    const s = run(revealed(), showNext, showNext, { type: 'undo', now: 0 });
    expect(s.finalShown).toBe(1);
    expect(publicView(s).finalReveal).toHaveLength(1);
  });

  it('lets a team that joins after the wagers play on 0 and reveals it too', () => {
    const late = run(open(run(game(), wager('a', 3))), { type: 'join', teamId: 'd', name: 'Dora', color: 'd' });
    expect(() => applyAction(late, wager('d', 0))).toThrow(/Insatsen är låst/);
    const s = run(late, answer('a', 'Ensam hemma'), judge('a', 'right'), { type: 'reveal' });
    expect(s.finalOrder).toEqual(['d', 'b', 'c', 'a']);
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

  it('gives the host the reveal order and progress', () => {
    const h = hostView(run(revealed(), showNext));
    expect(h.finalOrder).toEqual(['b', 'c', 'a']);
    expect(h.finalShown).toBe(1);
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

describe('final reveal in three beats', () => {
  it('shows the next team\'s wager first, then the answer, then the verdict', () => {
    const s0 = revealed();
    const first = s0.finalOrder![0];
    const teased = run(s0, { type: 'revealFinalTeam', only: 'wager' });
    expect(teased.finalShown).toBe(0);
    const pv = publicView(teased);
    expect(pv.finalWager).toMatchObject({ teamId: first, wager: teased.wagers[first] ?? 0 });
    expect(pv.finalReveal).toHaveLength(0);
    expect(pv.finalWager?.answer).toBeUndefined();
    const answered = run(teased, { type: 'revealFinalTeam', only: 'answer' });
    const av = publicView(answered);
    expect(av.finalWager).toEqual({ teamId: 'b', wager: 2, before: 2, answer: 'Grinchen' });
    // Domen och de nya poängen väntar på nästa tryck, också i lagets egen mobil.
    expect(av.finalReveal).toHaveLength(0);
    expect(av.teams.find(t => t.id === 'b')!.score).toBe(2);
    expect(teamView(answered, 'b').myAward).toBeUndefined();
    expect(hostView(answered).awards).toEqual({});
    const shown = run(answered, { type: 'revealFinalTeam' });
    expect(shown.finalShown).toBe(1);
    // Nästa lag börjar om från insatsen.
    expect(publicView(run(shown, { type: 'revealFinalTeam', only: 'wager' })).finalWager).toEqual({ teamId: 'c', wager: 1, before: 2 });
    expect(publicView(run(shown, { type: 'revealFinalTeam', only: 'answer' })).finalWager?.answer).toBe('');
    expect(publicView(shown).finalWager).toBeUndefined();
    expect(publicView(shown).finalReveal).toHaveLength(1);
  });
  it('refuses to show the same wager twice', () => {
    const teased = run(revealed(), { type: 'revealFinalTeam', only: 'wager' });
    expect(() => run(teased, { type: 'revealFinalTeam', only: 'wager' })).toThrow();
    const answered = run(teased, { type: 'revealFinalTeam', only: 'answer' });
    expect(() => run(answered, { type: 'revealFinalTeam', only: 'answer' })).toThrow(/Svaret visas redan/);
    expect(() => run(answered, { type: 'revealFinalTeam', only: 'wager' })).toThrow(/Insatsen visas redan/);
    expect(publicView(run(answered, { type: 'undo', now: 0 })).finalWager?.answer).toBeUndefined();
  });
});
