import { describe, it, expect } from 'vitest';
import { applyAction } from '../src/game';
import { hostView, publicView } from '../src/views';
import type { Action } from '../src/types';
import { gameWith, item, run, score } from './helpers';

const yearGame = () => gameWith({ type: 'year', items: [item('x', 1990), item('y', 2000)] });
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

  it('undo keeps sfx and video', () => {
    const g = gameWith({ type: 'year', items: [item('x', 1990, { video: 'https://youtu.be/dQw4w9WgXcQ' })] });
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

  it('undo works during and of the intermission', () => {
    expect(run(yearGame(), { type: 'startIntermission' }, undo()).intermission).toBeUndefined();
    expect(run(yearGame(), { type: 'startIntermission' }, { type: 'endIntermission' }, undo()).intermission).toBe(true);
  });

  it('auto closeAnswers keeps the snapshot', () => {
    const u = run(yearGame(), { type: 'play' }, open, { type: 'closeAnswers', auto: true }, undo());
    expect(u.phase).toBe('playing');
    expect(u.answersOpened).toBeFalsy();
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

  it('undo of a judgment keeps thread guesses and power-ups used after it', () => {
    const g = gameWith({ type: 'thread', thread: 'Kalle', items: [item('x'), item('y')] });
    let s = run(g, { type: 'play' }, { type: 'guessThread', teamId: 'a', text: 'Kalle' });
    s = run(s, { type: 'judgeThread', guessIndex: 0, correct: true },
      { type: 'guessThread', teamId: 'b', text: 'Musse' }, { type: 'usePowerup', teamId: 'b', kind: 'blocker', targetId: 'a' });
    const u = applyAction(s, undo());
    expect(u.threadGuesses.map(x => [x.teamId, x.verdict])).toEqual([['a', undefined], ['b', undefined]]);
    expect(u.blocked).toEqual({ a: 'b' });
    expect(u.powerups.b.blocker).toBe(s.powerups.b.blocker);
  });
});
