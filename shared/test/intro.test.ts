import { describe, it, expect } from 'vitest';
import { applyAction, GameError } from '../src/game';
import { teamView } from '../src/views';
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
    expect(s.buzz).toEqual({ teamId: undefined, lockedOut: ['a'], wrong: ['a'] });
    expect(() => applyAction(s, { type: 'buzz', teamId: 'a', now: 2 })).toThrow(GameError);
    expect(applyAction(s, { type: 'buzz', teamId: 'b', now: 3 }).buzz.teamId).toBe('b');
  });

  it('a correct title gives 3 p by default and reveals', () => {
    const s = run(playing(), { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: true });
    expect(s.phase).toBe('revealed');
    expect(s.lastAwards).toEqual({ a: 3 });
    expect(score(s, 'a')).toBe(3);
  });

  it('title and artist gives the artist bonus on top', () => {
    const s = run(playing(), { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: true, artist: true });
    expect(s.lastAwards).toEqual({ a: 4 });
    expect(s.buzz.artist).toBe(true);
  });

  it('settings change the points, and an artist bonus of 0 gives nothing extra', () => {
    const s = run(gameWith({ type: 'intro', items: [item('a')], settings: { correctPoints: 2, artistBonus: 0 } }), { type: 'play' },
      { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: true, artist: true });
    expect(s.lastAwards).toEqual({ a: 2 });
  });

  it('a wrong buzz costs 1 p at the reveal, and the winner still scores', () => {
    let s = run(playing(), { type: 'adjustScore', teamId: 'a', delta: 5 }, { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false });
    expect(score(s, 'a')).toBe(5); // dolt till facit
    s = run(s, { type: 'buzz', teamId: 'b', now: 2 }, { type: 'judgeBuzz', correct: true });
    expect(s.lastAwards).toEqual({ a: -1, b: 3 });
    expect(score(s, 'a')).toBe(4);
  });

  it('a wrong buzz costs 1 p also when nobody gets it', () => {
    const s = run(playing(), { type: 'adjustScore', teamId: 'a', delta: 5 }, { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false }, { type: 'reveal' });
    expect(s.lastAwards).toEqual({ a: -1 });
    expect(score(s, 'a')).toBe(4);
  });

  it('a wrong buzz never takes a team below 0', () => {
    const s = run(playing(), { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false }, { type: 'reveal' });
    expect(s.lastAwards).toEqual({});
    expect(score(s, 'a')).toBe(0);
  });

  it('the phone is told what the wrong buzz really costs: 0 for a team without points', () => {
    const wrong = (s: ReturnType<typeof playing>) => run(s, { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false });
    expect(teamView(wrong(playing()), 'a')).toMatchObject({ myWrongBuzz: true, myWrongCost: 0 });
    expect(teamView(wrong(run(playing(), { type: 'adjustScore', teamId: 'a', delta: 5 })), 'a')).toMatchObject({ myWrongBuzz: true, myWrongCost: 1 });
    expect(teamView(wrong(playing()), 'b').myWrongCost).toBeUndefined();
  });

  it('wrongPenalty 0 turns the cost off', () => {
    const s = run(gameWith({ type: 'intro', items: [item('a')], settings: { wrongPenalty: 0 } }), { type: 'adjustScore', teamId: 'a', delta: 5 }, { type: 'play' },
      { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(5);
  });

  it('undo after a wrong judgment takes the cost back', () => {
    const s = run(playing(), { type: 'adjustScore', teamId: 'a', delta: 5 }, { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false }, { type: 'undo', now: 3 });
    expect(s.phase).toBe('buzzed');
    expect(s.buzz.wrong ?? []).toEqual([]);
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
