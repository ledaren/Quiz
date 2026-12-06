import { describe, it, expect } from 'vitest';
import { publicView, teamView } from '../src/views';
import type { Action } from '../src/types';
import { gameWith, item, run } from './helpers';

const near = () => gameWith({ type: 'nearYear', items: [item('x', 1990)] });
const open: Action[] = [{ type: 'play' }, { type: 'openAnswers', now: 0 }];
const guess = (teamId: string, year: number): Action => ({ type: 'submitYear', teamId, year, now: 1 });
const reveal: Action = { type: 'reveal' };

describe('nearYear', () => {
  it('points only for teams that answered', () => {
    const v = publicView(run(near(), ...open, guess('a', 1991), reveal));
    expect(v.reveal!.points).toEqual({ a: 3 });
    expect(v.reveal!.winners).toEqual(['a']);
    expect(v.reveal!.answers).not.toHaveProperty('b');
  });

  it('joker doubles near-year points', () => {
    const s = run(near(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, ...open, guess('a', 1990), reveal);
    expect(publicView(s).reveal!.points!.a).toBe(10);
    expect(teamView(s, 'a').myAward).toBe(10);
  });

  it('public view exposes range and scale', () => {
    const v = publicView(near());
    expect(v.yearRange).toEqual({ min: 1950, max: 2025 });
    expect(v.nearScale).toHaveLength(3);
    const y = gameWith({ type: 'year', items: [item('x', 1990)] });
    expect(publicView(y).yearRange).toEqual({ min: 1950, max: 2025 });
    expect(publicView(y).nearScale).toBeUndefined();
    expect(publicView(run(y, ...open, guess('a', 1990), reveal)).reveal!.points).toBeUndefined();
  });

  it('fifty gives the decade', () => {
    const s = run(near(), { type: 'play' }, { type: 'usePowerup', teamId: 'a', kind: 'fifty' });
    expect(teamView(s, 'a').myFifty).toEqual({ decade: 1990 });
  });

  it('scores stay hidden before intermission', () => {
    const v = publicView(run(near(), ...open, guess('a', 1990), guess('b', 1988), reveal));
    expect(v.teams.every(t => t.score === 0)).toBe(true);
  });
});
