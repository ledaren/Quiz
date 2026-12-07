import { describe, it, expect } from 'vitest';
import { createGame, applyAction } from '../src/game';
import { publicView, teamView, hostView } from '../src/views';
import type { Action, GameState, Quiz } from '../src/types';

const quiz: Quiz = {
  id: 'q', title: 'Julquiz', powerups: { joker: 1, blocker: 1, fifty: 1 },
  rounds: [{ id: 'r1', type: 'year', title: 'Årtal', settings: { closestPoints: 1, exactBonus: 2, answerSeconds: 30, correctPoints: 2, maxPoints: 5, cardPoints: 1, yearTolerance: 0, nearScale: [], sliderMin: 1950, sliderMax: 2025, cluePoints: [10, 8, 6, 4, 2] },
    items: [{ id: 'i1', spotifyUri: 'spotify:track:x', title: 'Hemligtitel', artist: 'Hemligartist', year: 1777, startMs: 0 }] }],
};
const run = (s: GameState, ...as: Action[]) => as.reduce(applyAction, s);
const answering = () => run(createGame('ABCD', quiz),
  { type: 'join', teamId: 'a', name: 'Tomtarna', color: 'red' },
  { type: 'join', teamId: 'b', name: 'Renarna', color: 'green' },
  { type: 'startRound' }, { type: 'play' }, { type: 'openAnswers', now: 0 },
  { type: 'submitYear', teamId: 'a', year: 1911, now: 1 },
  { type: 'submitYear', teamId: 'b', year: 1922, now: 1 });

const leaks = (v: unknown, ...secrets: string[]) => secrets.filter(x => JSON.stringify(v).includes(x));

describe('views while answering', () => {
  it('public view hides the answer key and all answers', () => {
    const v = publicView(answering());
    expect(leaks(v, 'Hemligtitel', 'Hemligartist', '1777', '1911', '1922')).toEqual([]);
    expect(v.answeredTeamIds.sort()).toEqual(['a', 'b']);
    expect(v.reveal).toBeUndefined();
  });

  it('team view shows only its own answer', () => {
    const v = teamView(answering(), 'a');
    expect(leaks(v, 'Hemligtitel', 'Hemligartist', '1777', '1922')).toEqual([]);
    expect(v.myAnswer).toBe(1911);
    expect(v.me.name).toBe('Tomtarna');
  });

  it('host view always has the item and all answers', () => {
    const v = hostView(answering());
    expect(v.item?.title).toBe('Hemligtitel');
    expect(v.answers).toEqual({ a: 1911, b: 1922 });
  });
});

describe('views after reveal', () => {
  it('public view includes the answer key, answers and who scored (no amounts)', () => {
    const v = publicView(applyAction(answering(), { type: 'reveal' }));
    expect(v.reveal).toEqual({ title: 'Hemligtitel', artist: 'Hemligartist', year: 1777, answers: { a: 1911, b: 1922 }, winners: ['a'] });
  });
});

describe('progress numbers', () => {
  it('reports 1-based round and item numbers', () => {
    const v = publicView(answering());
    expect([v.roundNo, v.roundCount, v.itemNo, v.itemCount, v.roundTitle]).toEqual([1, 1, 1, 1, 'Årtal']);
  });
});

import { gameWith, item, run as runH } from './helpers';

describe('phase 2 views', () => {
  // Fritt svar med dömning (Gissa julfilmen); flervalet testas i questions.test.ts.
  const qs = [{ id: 'film', text: 'Vilken film?', answer: 'Hemligfilm' }];
  const IMG = `/media/${'a'.repeat(64)}.png`;
  const questionsAnswering = () => runH(gameWith({ type: 'film', items: [{ id: 'x', title: 'Hemligtitel', image: IMG, questions: qs }] }),
    { type: 'play' }, { type: 'openAnswers', now: 0 },
    { type: 'submitTexts', teamId: 'a', texts: { film: 'Svar-A' }, now: 1 },
    { type: 'submitTexts', teamId: 'b', texts: { film: 'Svar-B' }, now: 1 });

  it('questions: shows question texts but no answer key or other teams answers', () => {
    const s = questionsAnswering();
    const pub = publicView(s);
    expect(pub.roundType).toBe('film');
    expect(pub.questions).toEqual([{ id: 'film', text: 'Vilken film?', points: 1 }]);
    expect(leaks(pub, 'Hemligfilm', 'Svar-A', 'Svar-B', 'Hemligtitel')).toEqual([]);
    const ta = teamView(s, 'a');
    expect(ta.myTexts).toEqual({ film: 'Svar-A' });
    expect(leaks(ta, 'Hemligfilm', 'Svar-B', 'Hemligtitel')).toEqual([]);
    expect(hostView(s).texts).toEqual({ a: { film: 'Svar-A' }, b: { film: 'Svar-B' } });
  });

  it('questions: reveal includes answer key, texts and judgments', () => {
    const s = runH(questionsAnswering(), { type: 'judgeText', teamId: 'a', questionId: 'film', verdict: 'right' }, { type: 'reveal' });
    const r = publicView(s).reveal!;
    expect(r.questionAnswers).toEqual({ film: 'Hemligfilm' });
    expect(r.texts).toEqual({ a: { film: 'Svar-A' }, b: { film: 'Svar-B' } });
    expect(r.judgments).toEqual({ a: { film: 'right' } });
  });

  it('intro: shows who buzzed and who is locked out', () => {
    const s = runH(gameWith({ type: 'intro', items: [item('x')] }), { type: 'play' }, { type: 'buzz', teamId: 'b', now: 1 });
    expect(publicView(s).buzzTeamId).toBe('b');
    const s2 = runH(s, { type: 'judgeBuzz', correct: false });
    expect(publicView(s2).lockedOut).toEqual(['b']);
  });

  it('thread: hides the thread and others guesses until revealed', () => {
    const s = runH(gameWith({ type: 'thread', thread: 'Hemligtråd', items: [item('x'), item('y')] }), { type: 'play' },
      { type: 'guessThread', teamId: 'a', text: 'Gissning-A' }, { type: 'guessThread', teamId: 'b', text: 'Gissning-B' });
    const pub = publicView(s);
    expect(pub.threadGuessedTeamIds.sort()).toEqual(['a', 'b']);
    expect(leaks(pub, 'Hemligtråd', 'Gissning-A', 'Gissning-B')).toEqual([]);
    const ta = teamView(s, 'a');
    expect(ta.myThreadGuesses.map(g => g.text)).toEqual(['Gissning-A']);
    expect(leaks(ta, 'Hemligtråd', 'Gissning-B')).toEqual([]);
    expect(hostView(s).allThreadGuesses).toHaveLength(2);
    expect(hostView(s).threadAnswer).toBe('Hemligtråd');
    const done = runH(s, { type: 'reveal' }, { type: 'next' }, { type: 'reveal' });
    expect(publicView(done).thread).toBe('Hemligtråd');
    expect(publicView(done).threadGuesses).toHaveLength(2);
  });

  it('timeline: shows timelines and start year but not the current year or others placements', () => {
    const s = runH(gameWith({ type: 'timeline', items: [item('start', 1950), item('x', 1777)] }), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'place', teamId: 'a', slot: 0, now: 1 }, { type: 'place', teamId: 'b', slot: 1, now: 1 });
    const pub = publicView(s);
    expect(pub.timelines).toEqual({ a: [1950], b: [1950] });
    expect(pub.startYear).toBe(1950);
    expect(leaks(pub, '1777')).toEqual([]);
    expect(teamView(s, 'a').myPlacement).toBe(0);
    expect(JSON.stringify(teamView(s, 'a'))).not.toContain('"placements"');
    expect(hostView(s).placements).toEqual({ a: 0, b: 1 });
    expect(publicView(runH(s, { type: 'reveal' })).reveal!.placements).toEqual({ a: 0, b: 1 });
  });
});

describe('views – powerups', () => {
  const qs = { type: 'film', items: [{ id: 'q', title: 'Film', image: `/media/${'a'.repeat(64)}.png`, questions: [{ text: 'F?', answer: 'Love Actually', wrong: 'Titanic' }, { text: 'G?', answer: 'X' }] }] };
  const fifty = (teamId = 'a'): Action => ({ type: 'usePowerup', teamId, kind: 'fifty' });

  it('teamView shows myFifty only for the team that used it', () => {
    const s = runH(gameWith(qs), { type: 'play' }, fifty());
    expect(teamView(s, 'a').myFifty).toEqual({ options: { q1: ['Love Actually', 'Titanic'] } });
    expect(teamView(s, 'b').myFifty).toBeUndefined();
  });
  it('publicView never contains fifty hints', () => {
    const s = runH(gameWith(qs), { type: 'play' }, fifty());
    expect(leaks(publicView(s), 'Titanic', 'Love Actually')).toEqual([]);
    expect(leaks(teamView(s, 'b'), 'Titanic', 'Love Actually')).toEqual([]);
  });
  it('year and timeline fifty give the decade', () => {
    const y = runH(gameWith({ type: 'year', items: [item('y', 1984)] }), { type: 'play' }, fifty());
    expect(teamView(y, 'a').myFifty).toEqual({ decade: 1980 });
    const t = runH(gameWith({ type: 'timeline', items: [item('t0', 1950), item('t1', 1979)] }), { type: 'play' }, fifty());
    expect(teamView(t, 'a').myFifty).toEqual({ decade: 1970 });
  });
  it('intro fifty gives initials', () => {
    const s = runH(gameWith({ type: 'intro', items: [item('i', 1984, { artist: 'Wham!', title: 'Last Christmas' })] }), { type: 'play' }, fifty());
    expect(teamView(s, 'a').myFifty).toEqual({ initials: { artist: 'W', title: 'L' } });
  });
  it('public view has inventories, jokers, blocked and effect', () => {
    const s = runH(gameWith({ type: 'year', items: [item('y', 1984)] }), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, { type: 'play' },
      { type: 'usePowerup', teamId: 'b', kind: 'blocker', targetId: 'a' });
    const v = publicView(s);
    expect(v.powerups.a).toEqual({ joker: 0, blocker: 1, fifty: 1 });
    expect(v.jokers).toEqual(['a']);
    expect(v.blocked).toEqual({ a: 'b' });
    expect(v.effect).toMatchObject({ kind: 'blocker', teamId: 'b', targetId: 'a' });
    expect(v.final).toBe(false);
  });
});

describe('host view at the end', () => {
  it('hostView standings at finished include all tied winners with place 1', () => {
    const s = runH(gameWith({ type: 'year', items: [item('x', 1990)] }),
      { type: 'adjustScore', teamId: 'a', delta: 4 }, { type: 'adjustScore', teamId: 'b', delta: 4 },
      { type: 'play' }, { type: 'reveal' }, { type: 'next' });
    expect(s.phase).toBe('finished');
    const v = hostView(s);
    expect(v.standings?.teams.filter(t => t.place === 1).map(t => t.id).sort()).toEqual(['a', 'b']);
  });
});
