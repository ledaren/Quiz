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
    expect(v.reveal!.points).toEqual({ a: 4 }); // 3 p + närmast-bonus
    expect(v.reveal!.winners).toEqual(['a']);
    expect(v.reveal!.answers).not.toHaveProperty('b');
  });

  it('joker doubles near-year points', () => {
    const s = run(near(), { type: 'usePowerup', teamId: 'a', kind: 'joker' }, ...open, guess('a', 1990), reveal);
    expect(publicView(s).reveal!.points!.a).toBe(12);
    expect(teamView(s, 'a').myAward).toBe(12);
  });

  it('public view exposes range and scale', () => {
    const v = publicView(near());
    expect(v.yearRange).toEqual({ min: 1950, max: 2025 });
    expect(v.nearScale).toHaveLength(3);
  });

  it('fifty gives the decade', () => {
    const s = run(near(), { type: 'play' }, { type: 'usePowerup', teamId: 'a', kind: 'fifty' });
    expect(teamView(s, 'a').myFifty).toEqual({ decade: 1990 });
  });

  it('scores stay hidden before intermission', () => {
    const v = publicView(run(near(), ...open, guess('a', 1990), guess('b', 1988), reveal));
    expect(v.teams.every(t => t.score === 0)).toBe(true);
  });

  it('the closest team gets the bonus on top of the scale, even outside it', () => {
    const v = publicView(run(near(), ...open, guess('a', 1978), guess('b', 1970), reveal));
    expect(v.reveal!.points).toEqual({ a: 1 });
    expect(v.reveal!.closest).toEqual(['a']);
  });

  it('a shared closest place gives every closest team the bonus', () => {
    const v = publicView(run(near(), ...open, guess('a', 1988), guess('b', 1992), reveal));
    expect(v.reveal!.points).toEqual({ a: 4, b: 4 });
    expect(v.reveal!.closest).toEqual(['a', 'b']);
  });

  it('closestBonus 0 turns the bonus off', () => {
    const s = gameWith({ type: 'nearYear', items: [item('x', 1990)], settings: { closestBonus: 0 } });
    const v = publicView(run(s, ...open, guess('a', 1991), reveal));
    expect(v.reveal!.points).toEqual({ a: 3 });
    expect(v.reveal!.closest).toEqual(['a']);
  });

  it('answers open when the song starts', () => {
    const s = run(near(), { type: 'play', now: 1000 });
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBe(31000);
  });

  it('answers open when the next song starts', () => {
    const two = gameWith({ type: 'nearYear', items: [item('x', 1990), item('y', 1970)] });
    const s = run(two, { type: 'play', now: 0 }, reveal, { type: 'next', now: 5000 });
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBe(35000);
  });

  it('play again during the song does not reopen closed answers', () => {
    const s = run(near(), { type: 'play', now: 0 }, { type: 'closeAnswers' }, { type: 'play', now: 2000 });
    expect(s.phase).toBe('revealed');
  });

  it('openOnPlay false keeps the old flow', () => {
    const s = gameWith({ type: 'nearYear', items: [item('x', 1990)], settings: { openOnPlay: false } });
    expect(run(s, { type: 'play', now: 0 }).phase).toBe('playing');
  });
});
