import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import { choicesFor } from '../src/choices';
import { validateQuiz } from '../src/quiz';
import { publicView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { gameWith, run, score } from './helpers';

const q = (id: string, answer = 'Rätt') => ({ id, questions: [{ id: 'q', text: `Fråga ${id}?`, answer, wrongs: ['Fel 1', 'Fel 2', 'Fel 3'] }] });
const sack = (n = 3, settings: Record<string, unknown> = {}, teams = ['a', 'b']) =>
  gameWith({ type: 'sack', settings, items: Array.from({ length: n }, (_, i) => q(`s${i + 1}`)) }, teams);
const play = (now = 0): Action => ({ type: 'play', now });
const pick = (teamId: string, right = true): Action => ({ type: 'submitTexts', teamId, texts: { q: right ? 'Rätt' : 'Fel 1' }, now: 1 });
const choose = (teamId: string, stay: boolean): Action => ({ type: 'sackChoice', teamId, stay });
const next: Action = { type: 'next', now: 2 };
const sackOf = (s: GameState, t: string) => s.sack![t];

describe('Tomtesäcken', () => {
  it('validates: one multiple-choice question per item, song optional, at least two items', () => {
    const quiz = validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'sack', title: 'Säcken', items: [q('1'), q('2')] }] });
    expect(quiz.rounds[0].settings.sackPoints).toEqual([1, 2, 3, 4, 5]);
    expect(() => validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'sack', title: 'S', items: [q('1')] }] })).toThrow(/minst två/);
    expect(() => validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'sack', title: 'S', items: [q('1'), { id: '2', questions: [{ text: 'F?', answer: 'A' }] }] }] })).toThrow(/wrongs/);
  });

  it('answers open when the question is shown, and close when every team in the sack has answered', () => {
    let s = run(sack(), play(1000));
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBe(31000);
    s = run(s, pick('a'), pick('b', false));
    expect(s.phase).toBe('revealed');
  });

  it('a right answer fills the sack and banks it by default; a wrong answer bursts it', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false));
    expect(sackOf(s, 'a')).toMatchObject({ pot: 1, status: 'stayed' });
    expect(sackOf(s, 'b')).toMatchObject({ pot: 0, status: 'bust', lost: 0 });
    expect(score(s, 'a')).toBe(1);
    expect(s.lastAwards).toEqual({ a: 1 });
  });

  it('continuing puts the pot back at stake, and the next right answer grows it', () => {
    let s = run(sack(), play(), pick('a'), pick('b'), choose('a', false));
    expect(sackOf(s, 'a').status).toBe('in');
    expect(score(s, 'a')).toBe(0);
    expect(s.lastAwards).toEqual({ b: 1 });
    s = run(s, next);
    // b stannade: bara a svarar, och frågan stängs när a har svarat.
    expect(() => applyAction(s, pick('b'))).toThrow(/inte med i säcken/);
    s = run(s, pick('a'));
    expect(s.phase).toBe('revealed');
    expect(sackOf(s, 'a')).toMatchObject({ pot: 3, status: 'stayed' });
    expect(score(s, 'a')).toBe(3);
    expect(score(s, 'b')).toBe(1);
  });

  it('a wrong answer after continuing loses the whole pot', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false), choose('a', false), next, pick('a', false));
    expect(sackOf(s, 'a')).toMatchObject({ pot: 0, status: 'bust', lost: 1 });
    expect(score(s, 'a')).toBe(0);
  });

  it('the team can change its mind until the next question', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false), choose('a', false), choose('a', true));
    expect(sackOf(s, 'a').status).toBe('stayed');
    expect(score(s, 'a')).toBe(1);
  });

  it('only a team that was right on this question can choose, and not on the last question', () => {
    const s = run(sack(2), play(), pick('a'), pick('b', false));
    expect(() => applyAction(s, choose('b', false))).toThrow(GameError);
    const last = run(s, choose('a', false), next, pick('a'));
    expect(sackOf(last, 'a')).toMatchObject({ pot: 3, status: 'stayed' });
    expect(() => applyAction(last, choose('a', false))).toThrow(/sista/);
  });

  it('no answer counts as wrong', () => {
    const s = run(sack(), play(), pick('a'), { type: 'closeAnswers' });
    expect(sackOf(s, 'b').status).toBe('bust');
  });

  it('when nobody is left in the sack, next skips the rest of the round', () => {
    const quiz = validateQuiz({ id: 'x', title: 'X', rounds: [
      { id: 'r', type: 'sack', title: 'Säcken', items: [q('1'), q('2'), q('3')] },
      { id: 'r2', type: 'nearYear', title: 'År', items: [{ id: 'y', spotifyUri: 'spotify:track:y', title: 'T', artist: 'A', year: 1990 }] },
    ] });
    let s = gameWith({ type: 'sack', items: [q('1'), q('2')] });
    s = { ...s, quiz: { ...s.quiz, rounds: quiz.rounds } };
    s = run(s, play(), pick('a'), pick('b', false), next);
    expect(s.roundIndex).toBe(1);
    expect(s.phase).toBe('roundIntro');
  });

  it('the ladder follows sackPoints, and the last value repeats', () => {
    let s = run(sack(3, { sackPoints: [2, 5] }, ['a']), play(), pick('a'), choose('a', false), next, pick('a'), choose('a', false), next, pick('a'));
    expect(sackOf(s, 'a').pot).toBe(12);
    expect(score(s, 'a')).toBe(12);
    s = run(sack(3, {}, ['a']), play());
    expect(publicView(s).sackLadder).toEqual([1, 2, 3]);
  });

  it('joker doubles what is banked, and continuing takes the doubled amount back', () => {
    let s = run(sack(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, play(), pick('a'), pick('b'));
    expect(score(s, 'a')).toBe(2);
    s = run(s, choose('a', false));
    expect(score(s, 'a')).toBe(0);
  });

  it('a blocked team sits the question out and keeps its pot', () => {
    let s = run(sack(), play(), pick('a'), pick('b'), choose('a', false), choose('b', false), next,
      { type: 'usePowerup', teamId: 'a', kind: 'blocker', targetId: 'b' }, pick('a'));
    expect(s.phase).toBe('revealed');
    expect(sackOf(s, 'b')).toMatchObject({ pot: 1, status: 'in' });
    expect(() => applyAction(s, choose('b', false))).toThrow(GameError);
    s = run(s, choose('a', false), next, pick('a'), pick('b'));
    // Sista frågan: allt som är kvar i säcken tas hem.
    expect(sackOf(s, 'b')).toMatchObject({ pot: 4, status: 'stayed' });
  });

  it('a team out of the sack can still block those inside, but not take 50/50 or block other leavers', () => {
    const s = run(sack(3, {}, ['a', 'b', 'c']), play(), pick('a'), pick('b'), pick('c', false), choose('b', false), next);
    expect(() => applyAction(s, { type: 'usePowerup', teamId: 'a', kind: 'fifty' })).toThrow(/inte med i säcken/);
    expect(() => applyAction(s, { type: 'usePowerup', teamId: 'a', kind: 'blocker', targetId: 'c' })).toThrow(/inte med i säcken/);
    const blocked = run(s, { type: 'usePowerup', teamId: 'a', kind: 'blocker', targetId: 'b' });
    expect(blocked.blocked.b).toBe('a');
  });

  it('shows the choices, the ladder and every team’s sack on the TV', () => {
    const s = run(sack(), play(), pick('a'), pick('b', false));
    const v = publicView(s);
    expect(v.questions?.[0].choices).toEqual(choicesFor('s1', s.quiz.rounds[0].items[0].questions![0]));
    expect(v.sack).toEqual({ a: { pot: 1, status: 'stayed', canChoose: true }, b: { pot: 0, status: 'bust', lost: 0 } });
    expect(v.sackValue).toBe(1);
  });

});
