import { describe, it, expect } from 'vitest';
import { applyAction } from '../src/game';
import { validateQuiz } from '../src/quiz';
import { publicView, teamView, hostView } from '../src/views';
import { scoringText } from '../src/rules';
import { lineVerdict, titleMatches } from '../src/titleMatch';
import type { Action, GameState } from '../src/types';
import { gameWith, item, run, score } from './helpers';

const song = (id: string, title: string, extra: Record<string, unknown> = {}) => item(id, 1984, { title, ...extra });
const snippet = (settings: Record<string, unknown> = {}, teams = ['a', 'b']) =>
  gameWith({ type: 'snippet', settings, items: [song('s1', 'Last Christmas', { accept: ['Sista julen'] }), song('s2', 'Jul, jul, strålande jul')] }, teams);
const play: Action = { type: 'play', now: 0 };
const guess = (teamId: string, text: string): Action => ({ type: 'guessClue', teamId, text });
const step: Action = { type: 'nextClue' };
const judge = (teamId: string, correct: boolean): Action => ({ type: 'judgeClue', teamId, correct });

describe('titleMatches', () => {
  it('ignores case, accents, punctuation, a leading "the" and version suffixes', () => {
    expect(titleMatches('last christmas', 'Last Christmas')).toBe(true);
    expect(titleMatches('LAST CHRISTMAS!', 'Last Christmas - Remastered 2006')).toBe(true);
    expect(titleMatches('Christmas Song', 'The Christmas Song (Merry Christmas to You)')).toBe(true);
    expect(titleMatches('jul jul stralande jul', 'Jul, jul, strålande jul')).toBe(true);
    expect(titleMatches('Rock n roll', "Rock 'n' Roll")).toBe(true);
    expect(titleMatches('Rockin around the christmas tree', "Rockin' Around the Christmas Tree")).toBe(true);
  });

  it('forgives small typos in proportion to the length of the title', () => {
    expect(titleMatches('Last Chrismas', 'Last Christmas')).toBe(true);
    expect(titleMatches('Jingle Bels', 'Jingle Bells')).toBe(true);
    expect(titleMatches('Fairytale of New Yrok', 'Fairytale of New York')).toBe(true);
    expect(titleMatches('Last Summer', 'Last Christmas')).toBe(false);
    expect(titleMatches('Hej', 'Ja')).toBe(false);
  });

  it('accepts the whole title inside a longer guess, and alternative titles', () => {
    expect(titleMatches('Last Christmas med Wham', 'Last Christmas')).toBe(true);
    expect(titleMatches('Christmas', 'Last Christmas')).toBe(false);
    expect(titleMatches('Sista julen', 'Last Christmas', ['Sista julen'])).toBe(true);
    expect(titleMatches('', 'Last Christmas')).toBe(false);
  });
});

describe('lineVerdict', () => {
  it('suggests right for the whole line despite spelling, half for about half, wrong otherwise', () => {
    expect(lineVerdict('på jordens mörka rund', 'på jordens mörka rund')).toBe('right');
    expect(lineVerdict('PA JORDENS MÖRKA RUNT!', 'på jordens mörka rund')).toBe('right');
    expect(lineVerdict('jordens mörka rund', 'på jordens mörka rund')).toBe('right');
    expect(lineVerdict('jordens rund', 'på jordens mörka rund')).toBe('half');
    expect(lineVerdict('i stugan varm och god', 'på jordens mörka rund')).toBe('wrong');
    expect(lineVerdict('på jordens mörka rund och lite till här också', 'på jordens mörka rund')).toBe('half');
    expect(lineVerdict('', 'på jordens mörka rund')).toBe('wrong');
  });
});

describe('Steg-intro', () => {
  it('validates steps and points, with 1/3/6/12 s and 4/3/2/1 p as defaults', () => {
    const quiz = validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'snippet', title: 'S', items: [song('1', 'A', { accept: [' B ', ''] })] }] });
    expect(quiz.rounds[0].settings.snippetSteps).toEqual([1000, 3000, 6000, 12000]);
    expect(quiz.rounds[0].settings.snippetPoints).toEqual([4, 3, 2, 1]);
    expect(quiz.rounds[0].items[0].accept).toEqual(['B']);
    const bad = (settings: Record<string, unknown>) => () => validateQuiz({ id: 'x', title: 'X', rounds: [{ id: 'r', type: 'snippet', title: 'S', settings, items: [song('1', 'A')] }] });
    expect(bad({ snippetSteps: [3000, 1000] })).toThrow(/allt längre/);
    expect(bad({ snippetSteps: [1000] })).toThrow(/snippetSteps/);
    expect(bad({ snippetPoints: [0] })).toThrow(/snippetPoints/);
  });

  it('locks a guess at the current step, auto-judges it, and reveals once every team has guessed', () => {
    let s = run(snippet(), play, guess('a', 'Last Chrismas'), step, step);
    expect(s.clueGuesses.a).toMatchObject({ step: 0, verdict: 'right', auto: true });
    expect(s.phase).toBe('playing');
    expect(() => applyAction(s, guess('a', 'Igen'))).toThrow(/redan gissat/);
    s = run(s, guess('b', 'Wham'));
    expect(s.phase).toBe('revealed');
    expect(score(s, 'a')).toBe(4);
    expect(score(s, 'b')).toBe(0);
    expect(s.lastAwards).toEqual({ a: 4 });
  });

  it('keeps the verdict hidden from teams until the reveal, but shows it to the quizmaster', () => {
    const s = run(snippet(), play, guess('a', 'Wham'));
    expect(teamView(s, 'a').myClueGuess).toEqual({ text: 'Wham', step: 0 });
    expect(hostView(s).allClueGuesses.a).toMatchObject({ verdict: 'wrong', auto: true });
    expect(publicView(s).clueGuessedTeamIds).toEqual(['a']);
  });

  it('lets the quizmaster overrule the automatic verdict, before and after the reveal', () => {
    let s = run(snippet(), play, guess('a', 'Last Xmas'), judge('a', true), step, guess('b', 'Last Christmas'));
    expect(score(s, 'a')).toBe(4);
    expect(score(s, 'b')).toBe(3);
    s = run(s, judge('b', false));
    expect(score(s, 'b')).toBe(0);
    expect(s.clueGuesses.b.auto).toBeUndefined();
  });

  it('stops at the last step, and the quizmaster can reveal with teams still waiting', () => {
    let s = run(snippet(), play, step, step, step);
    expect(() => applyAction(s, step)).toThrow(/sista steget/);
    s = run(s, guess('a', 'Sista julen'), { type: 'reveal' });
    expect(score(s, 'a')).toBe(1);
  });

  it('blocks per step, never on the last step or against a team that has guessed', () => {
    let s = run(snippet(), play, { type: 'usePowerup', teamId: 'a', kind: 'blocker', targetId: 'b' });
    expect(() => applyAction(s, guess('b', 'Last Christmas'))).toThrow(/det här steget/);
    s = run(s, step, guess('b', 'Last Christmas'));
    expect(s.clueGuesses.b.step).toBe(1);
    const last = run(snippet({}, ['a', 'b', 'c']), play, step, step, step);
    expect(() => applyAction(last, { type: 'usePowerup', teamId: 'a', kind: 'blocker', targetId: 'b' })).toThrow(/sista steget/);
  });

  it('joker doubles, and 50/50 gives the first letter and word count', () => {
    let s = run(snippet(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, play, { type: 'usePowerup', teamId: 'a', kind: 'fifty' });
    expect(teamView(s, 'a').myFifty).toEqual({ initials: { title: 'L', words: 2 } });
    s = run(s, guess('a', 'last christmas'), guess('b', 'nej'));
    expect(score(s, 'a')).toBe(8);
  });

  it('shows steps, points and clip lengths, and every guess at the reveal', () => {
    let s = run(snippet(), play, step);
    const v = publicView(s);
    expect(v).toMatchObject({ clueStep: 1, clueCount: 4, cluePointsNow: 3, cluePoints: [4, 3, 2, 1], snippetSteps: [1000, 3000, 6000, 12000] });
    s = run(s, guess('a', 'Last Christmas'), guess('b', 'Nej'));
    expect(publicView(s).reveal?.clueGuesses).toMatchObject({ a: { verdict: 'right', step: 1 }, b: { verdict: 'wrong' } });
    expect(publicView(s).reveal?.points).toEqual({ a: 3 });
    expect(scoringText(s.quiz.rounds[0])).toBe('1 s: 4 p · 3 s: 3 p · 6 s: 2 p · 12 s: 1 p · En gissning per låt');
  });

  it('starts the next song at step one with fresh guesses', () => {
    const s: GameState = run(snippet(), play, guess('a', 'x'), guess('b', 'y'), { type: 'next', now: 1 });
    expect(s).toMatchObject({ itemIndex: 1, phase: 'playing', clueStep: 0, clueGuesses: {} });
  });
});
