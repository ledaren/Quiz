import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import { gameWith, item, run, score } from './helpers';

const playing = () => run(gameWith({ type: 'intro', items: [item('a'), item('b')] }), { type: 'play' });

describe('intro buzzer', () => {
  it('first buzz wins and the next is rejected', () => {
    const s = applyAction(playing(), { type: 'buzz', teamId: 'a', now: 1 });
    expect(s.phase).toBe('buzzed');
    expect(s.buzz.teamId).toBe('a');
    expect(() => applyAction(s, { type: 'buzz', teamId: 'b', now: 2 })).toThrow(/hann före/);
  });

  it('a wrong answer locks the team out and reopens for others', () => {
    const s = run(playing(), { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false });
    expect(s.phase).toBe('playing');
    expect(s.buzz).toEqual({ teamId: undefined, lockedOut: ['a'] });
    expect(() => applyAction(s, { type: 'buzz', teamId: 'a', now: 2 })).toThrow(GameError);
    expect(applyAction(s, { type: 'buzz', teamId: 'b', now: 3 }).buzz.teamId).toBe('b');
  });

  it('a correct answer gives correctPoints and reveals', () => {
    const s = run(playing(), { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: true });
    expect(s.phase).toBe('revealed');
    expect(s.lastAwards).toEqual({ a: 2 });
    expect(score(s, 'a')).toBe(2);
  });

  it('reveal without a buzz gives no points', () => {
    const s = applyAction(playing(), { type: 'reveal' });
    expect(s.lastAwards).toEqual({});
  });

  it('has no answer window', () => {
    expect(() => applyAction(playing(), { type: 'openAnswers', now: 0 })).toThrow(GameError);
  });

  it('judgeBuzz needs a buzz', () => {
    expect(() => applyAction(playing(), { type: 'judgeBuzz', correct: true })).toThrow(GameError);
  });

  it('the lockout is cleared on the next song', () => {
    const s = run(playing(), { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false }, { type: 'reveal' }, { type: 'next' });
    expect(s.buzz.lockedOut).toEqual([]);
  });
});
