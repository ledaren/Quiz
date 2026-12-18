import { describe, it, expect } from 'vitest';
import { applyAction } from '../src/game';
import { hostView, publicView } from '../src/views';
import type { Action } from '../src/types';
import { gameWith, item, run, score } from './helpers';

const yearGame = () => gameWith({ type: 'nearYear', items: [item('x', 1990), item('y', 2000)] });
const undo = (now = 1): Action => ({ type: 'undo', now });
const open: Action = { type: 'openAnswers', now: 0 };
/** a gissar exakt, b långt fel; svaren stänger vid 30 000. */
const answered = () => run(yearGame(), { type: 'play' }, open,
  { type: 'submitYear', teamId: 'a', year: 1990, now: 1 }, { type: 'submitYear', teamId: 'b', year: 1950, now: 1 });

describe('undo', () => {
  it('undo restores the state before reveal', () => {
    const s = run(answered(), { type: 'reveal' });
    expect(score(s, 'a')).toBeGreaterThan(0);
    const u = applyAction(s, undo());
    expect(u.phase).toBe('answering');
    expect(score(u, 'a')).toBe(0);
    expect(u.answers).toEqual({ a: 1990, b: 1950 });
    expect(hostView(u).canUndo).toBe(false);
  });

  it('undo twice throws', () => {
    const u = run(answered(), { type: 'reveal' }, undo());
    expect(() => applyAction(u, undo())).toThrow(/Inget att ångra/);
  });

  it('undo keeps new teams and connections', () => {
    const s = run(answered(), { type: 'reveal' },
      { type: 'join', teamId: 'c', name: 'C', color: 'lingon' },
      { type: 'setConnected', teamId: 'a', connected: false });
    const u = applyAction(s, undo());
    expect(u.teams.map(t => t.id)).toEqual(['a', 'b', 'c']);
    expect(u.powerups.c).toBeDefined();
    expect(u.teams.find(t => t.id === 'a')!.connected).toBe(false);
  });

  it('undo keeps mascot and motto chosen after the step', () => {
    const join = (extra: object): Action => ({ type: 'join', teamId: 'a', name: 'A', color: 'lingon', ...extra });
    const u = run(answered(), { type: 'reveal' }, join({ mascot: 'ren', motto: 'Hej' }), undo());
    expect(u.teams[0]).toMatchObject({ mascot: 'ren', motto: 'Hej' });
    expect(run(answered(), join({ motto: 'Hej' }), { type: 'reveal' }, join({}), undo()).teams[0].motto).toBeUndefined();
  });

  it('a team that joined after the step gets its start card and sack', () => {
    const c: Action = { type: 'join', teamId: 'c', name: 'C', color: 'gran' };
    const tl = gameWith({ type: 'timeline', items: [item('s', 1990), item('x', 1984), item('y', 2000)] });
    expect(run(tl, { type: 'play', now: 0 }, c, undo()).timelines.c).toEqual([1990]);
    const q = (id: string) => ({ id, questions: [{ id: 'q', text: 'F?', answer: 'R', wrongs: ['1', '2', '3'] }] });
    const sack = run(gameWith({ type: 'sack', items: [q('1'), q('2')] }), { type: 'play', now: 0 }, c, undo());
    expect(sack.sack!.c).toEqual({ pot: 0, status: 'in' });
    expect(() => run(sack, { type: 'play', now: 2 }, { type: 'submitTexts', teamId: 'c', texts: { q: 'R' }, now: 3 })).not.toThrow();
  });

  it('undo keeps sfx and video', () => {
    const g = gameWith({ type: 'nearYear', items: [item('x', 1990, { video: 'https://youtu.be/dQw4w9WgXcQ' })] });
    const s = run(g, { type: 'play' }, { type: 'setSfx', on: false, volume: 3 }, { type: 'showVideo' });
    const u = applyAction(s, undo());
    expect(u.phase).toBe('roundIntro');
    expect(u.sfx).toEqual({ on: false, volume: 3 });
    expect(u.video?.youtubeId).toBe('dQw4w9WgXcQ');
  });

  it('undo of openAnswers removes answers', () => {
    const u = applyAction(answered(), undo());
    expect(u.phase).toBe('playing');
    expect(u.answers).toEqual({});
  });

  it('restored answering past the deadline closes', () => {
    const u = run(answered(), { type: 'reveal' }, undo(999_999));
    expect(u.phase).toBe('playing');
    expect(u.answersClosesAt).toBeUndefined();
    expect(u.answers).toEqual({ a: 1990, b: 1950 });
  });

  it('restored answering gets at least 10 s left', () => {
    // Bara a har svarat, så svaren stänger vid 30 000; facit kom för tidigt och ångras vid 25 000.
    const early = () => run(yearGame(), { type: 'play' }, open, { type: 'submitYear', teamId: 'a', year: 1990, now: 1 }, { type: 'reveal' });
    const u = applyAction(early(), undo(25_000));
    expect(u.phase).toBe('answering');
    expect(u.answersClosesAt).toBe(35_000);
    // Med gott om tid kvar ändras inget.
    expect(applyAction(early(), undo(1)).answersClosesAt).toBe(30_000);
  });

  it('undo works during and of the intermission', () => {
    expect(run(yearGame(), { type: 'startIntermission' }, undo()).intermission).toBeUndefined();
    expect(run(yearGame(), { type: 'startIntermission' }, { type: 'endIntermission' }, undo()).intermission).toBe(true);
  });

  it('an auto close that only closes (free text) keeps the snapshot from before Öppna för svar', () => {
    const lyrics = gameWith({ type: 'lyrics', items: [item('x', 1990, { pauseMs: 5000, questions: [{ id: 'q1', text: 'Hur?', answer: 'a', points: 1 }] })] });
    const u = run(lyrics, { type: 'play' }, open, { type: 'closeAnswers', auto: true }, undo());
    expect(u.phase).toBe('playing');
    expect(u.answersOpened).toBeFalsy();
  });

  it('an auto close that goes on to the reveal can be undone back to the closed answers', () => {
    const s = run(yearGame(), { type: 'play' }, open, { type: 'submitYear', teamId: 'a', year: 1990, now: 1 }, { type: 'closeAnswers', auto: true });
    expect(s.phase).toBe('revealed');
    const u = applyAction(s, undo(60_000)); // efter att tiden gått ut
    expect(u.phase).toBe('playing');
    expect(u.answersOpened).toBe(true);
    expect(u.answers).toEqual({ a: 1990 });
    expect(u.teams.find(t => t.id === 'a')!.score).toBe(0);
  });

  it('undoCount increases', () => {
    const s = run(answered(), { type: 'reveal' });
    expect(publicView(s).undoCount).toBe(0);
    const u = applyAction(s, undo());
    expect(publicView(u).undoCount).toBe(1);
    expect(hostView(u).undoCount).toBe(1);
  });

  it('saved snapshot has no nested undo', () => {
    const s = run(answered(), { type: 'reveal' }, { type: 'next' });
    expect(s.undo).toBeDefined();
    expect(s.undo!.undo).toBeUndefined();
  });

  it('team actions do not replace the snapshot', () => {
    const s = run(yearGame(), { type: 'play' }, open, { type: 'submitYear', teamId: 'a', year: 1990, now: 1 });
    expect(applyAction(s, undo()).phase).toBe('playing');
  });

  it('undo of a score adjustment keeps answers sent after it', () => {
    const s = run(yearGame(), { type: 'play' }, open, { type: 'adjustScore', teamId: 'a', delta: 1 },
      { type: 'submitYear', teamId: 'b', year: 1984, now: 2 });
    const u = applyAction(s, undo(3));
    expect(score(u, 'a')).toBe(0);
    expect(u.answers).toEqual({ b: 1984 });
    expect(u.phase).toBe('answering');
  });

  it('Spela igen does not replace the snapshot', () => {
    const s = run(answered(), { type: 'reveal' }, { type: 'play' });
    const u = applyAction(s, undo());
    expect(u.phase).toBe('answering');
    expect(score(u, 'a')).toBe(0);
  });

});
