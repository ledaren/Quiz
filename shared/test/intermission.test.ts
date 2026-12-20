import { describe, it, expect } from 'vitest';
import { applyAction, normalizeState } from '../src/game';
import { hostView, places, publicView, teamView } from '../src/views';
import type { Action, GameState } from '../src/types';
import { gameWith, item, run } from './helpers';

const adj = (teamId: string, delta: number): Action => ({ type: 'adjustScore', teamId, delta });
const yearGame = () => gameWith({ type: 'nearYear', settings: { closestBonus: 0 }, items: [item('x', 1990), item('y', 2000)] });
const start: Action = { type: 'startIntermission' };
const end: Action = { type: 'endIntermission' };
/** Låt x: a gissar exakt (5 p), b gissar långt fel. */
const revealed = () => run(yearGame(), { type: 'play' }, { type: 'openAnswers', now: 0 },
  { type: 'submitYear', teamId: 'a', year: 1990, now: 1 }, { type: 'submitYear', teamId: 'b', year: 1950, now: 1 }, { type: 'reveal' });

describe('intermission', () => {
  it('startIntermission only between songs', () => {
    expect(run(yearGame(), start).intermission).toBe(true); // roundIntro
    expect(run(yearGame(), { type: 'play' }, start).intermission).toBe(true);
    expect(run(revealed(), start).intermission).toBe(true);
    expect(() => run(yearGame(), { type: 'play' }, { type: 'openAnswers', now: 0 }, start)).toThrow();
    const lobby = applyAction(yearGame(), adj('a', 0));
    expect(() => run({ ...lobby, phase: 'lobby' }, start)).toThrow();
  });

  it('actions are blocked during intermission', () => {
    const s = run(revealed(), start);
    expect(() => applyAction(s, { type: 'next' })).toThrow(/Pausen pågår/);
    expect(() => applyAction(run(yearGame(), start), { type: 'play' })).toThrow(/Pausen pågår/);
    expect(applyAction(s, adj('a', 1)).teams[0].score).toBe(6);
  });

  it('endIntermission stores places for the arrows', () => {
    let s = run(yearGame(), adj('a', 5), adj('b', 3), start, end);
    expect(s.intermission).toBeUndefined();
    expect(s.lastPausePlaces).toEqual({ a: 1, b: 2 });
    s = run(s, adj('b', 4), start);
    const st = publicView(s).standings!;
    expect(st.teams.map(t => [t.id, t.place, t.prevPlace])).toEqual([['b', 1, 2], ['a', 2, 1]]);
  });

  it('ties share a place', () => {
    expect(places([{ id: 'a', score: 4 }, { id: 'b', score: 4 }, { id: 'c', score: 1 }] as any)).toEqual({ a: 1, b: 1, c: 3 });
  });

  it('intermission survives normalizeState', () => {
    const s = normalizeState(run(yearGame(), adj('a', 2), start, end, start));
    expect(s.intermission).toBe(true);
    expect(s.lastPausePlaces).toEqual({ a: 1, b: 2 });
  });

  it('standings name the next round', () => {
    const quiz = { type: 'nearYear', items: [item('x')] };
    const s = gameWith(quiz);
    expect(publicView(run(s, start)).standings!.nextRoundTitle).toBe('Runda');
  });
});

describe('hidden scores', () => {
  it('publicView hides scores outside intermission', () => {
    const v = publicView(revealed());
    expect(v.teams.every(t => t.score === 0)).toBe(true);
    expect(v.standings).toBeUndefined();
    expect(v.intermission).toBe(false);
  });

  it('publicView hides award amounts', () => {
    const v = publicView(revealed());
    expect(v.reveal!.winners).toEqual(['a']);
    expect(v.reveal).not.toHaveProperty('awards');
    expect(v.reveal).not.toHaveProperty('wagers');
    expect(JSON.stringify(v)).not.toContain('"score":5');
  });

  it('teamView shows own award but not total', () => {
    const v = teamView(revealed(), 'a');
    expect(v.myAward).toBe(5);
    expect(v.me.score).toBe(0);
    expect(teamView(revealed(), 'b').myAward).toBeUndefined();
  });

  it('teamView in intermission shows own place and score', () => {
    const v = teamView(run(revealed(), start), 'a');
    expect(v.me.score).toBe(5);
    expect(v.intermission).toBe(true);
    expect(v.standings!.teams[0]).toMatchObject({ id: 'a', place: 1, score: 5 });
  });

  it('final: myMaxWager is own score; wagers only in final standings', () => {
    const fin = { type: 'final', category: 'Jul', items: [item('f', 1984, { questions: [{ id: 'q', text: 'Vem?', answer: 'Tomten' }] })] };
    let s: GameState = run(gameWith(fin), adj('a', 6), adj('b', 2));
    expect(teamView(s, 'a').myMaxWager).toBe(6);
    expect(teamView(s, 'b').myMaxWager).toBe(5); // alla får satsa minst 5
    s = run(s, { type: 'placeWager', teamId: 'a', amount: 4 }, { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitTexts', teamId: 'a', texts: { q: 'Tomten' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'q', verdict: 'right' }, { type: 'reveal' });
    // Vilka lag som satsat syns (wageredTeamIds), men aldrig beloppen.
    expect(JSON.stringify(publicView(s))).not.toMatch(/"(wager|wagers|myWager|myMaxWager)"/);
    s = run(s, { type: 'revealFinalTeam' }, { type: 'revealFinalTeam', only: 'answer' });
    expect(teamView(s, 'a').myAward).toBeUndefined();
    s = run(s, { type: 'next' });
    expect(s.phase).toBe('finished');
    while (s.ending?.stage !== 'podium') s = run(s, { type: 'nextEnding' });
    const st = publicView(s).standings!;
    expect(st.final).toBe(true);
    expect(st.teams.find(t => t.id === 'a')).toMatchObject({ score: 10, wager: 4, place: 1 });
  });

  it('hostView keeps real scores and awards', () => {
    const h = hostView(revealed());
    expect(h.teams.find(t => t.id === 'a')!.score).toBe(5);
    expect(h.awards).toEqual({ a: 5 });
  });
});
