import { describe, it, expect } from 'vitest';
import { applyAction, createGame, GameError, normalizeState } from '../src/game';
import { validateQuiz } from '../src/quiz';
import type { Action, GameState } from '../src/types';
import { gameWith, item, run, score } from './helpers';

const joker = (teamId = 'a'): Action => ({ type: 'usePowerup', teamId, kind: 'joker' });
// Fritt svar med dömning: Gissa julfilmen (Låt + följdfrågor är flerval och rättas själv).
const IMG = `/media/${'a'.repeat(64)}.png`;
const film = (id: string, questions: Record<string, unknown>[]) => ({ id, title: `Film ${id}`, image: IMG, questions });

/** Spel med flera rundor, efter startRound. */
function multi(rounds: Record<string, unknown>[], powerups?: Record<string, number>): GameState {
  const quiz = validateQuiz({ id: 'q', title: 'Q', powerups, rounds: rounds.map((r, i) => ({ id: `r${i}`, title: `R${i}`, ...r })) });
  let s = createGame('ABCD', quiz);
  for (const t of ['a', 'b']) s = applyAction(s, { type: 'join', teamId: t, name: t, color: 'lingon' });
  return applyAction(s, { type: 'startRound' });
}
const yearRound = { type: 'year', items: [item('y1', 1984), item('y2', 1990)] };
const toNextRound = (s: GameState) => {
  while (s.phase !== 'roundIntro' || s.itemIndex !== 0 || s.roundIndex === 0) {
    s = s.phase === 'roundIntro' ? applyAction(s, { type: 'play' }) : s.phase === 'revealed' ? applyAction(s, { type: 'next' }) : applyAction(s, { type: 'reveal' });
  }
  return s;
};

describe('powerup inventory and joker', () => {
  it('a new team gets the quiz inventory', () => {
    const s = multi([yearRound], { joker: 2, blocker: 0 });
    expect(s.powerups.a).toEqual({ joker: 2, blocker: 0, fifty: 1 });
  });

  it('joker only in roundIntro', () => {
    const s = applyAction(gameWith(yearRound), { type: 'play' });
    expect(() => applyAction(s, joker())).toThrow(GameError);
  });

  it('joker once per round', () => {
    const s = applyAction(multi([yearRound], { joker: 2 }), joker());
    expect(() => applyAction(s, joker())).toThrow(GameError);
  });

  it('joker uses up inventory', () => {
    let s = applyAction(multi([yearRound, yearRound]), joker());
    expect(s.powerups.a.joker).toBe(0);
    s = toNextRound(s);
    expect(() => applyAction(s, joker())).toThrow('Ni har inga jokrar kvar');
  });

  it('joker doubles year points at reveal', () => {
    const s = run(gameWith(yearRound), joker(), { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitYear', teamId: 'a', year: 1984, now: 1 }, { type: 'submitYear', teamId: 'b', year: 1984, now: 1 }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(6);
    expect(score(s, 'b')).toBe(3);
    expect(s.lastAwards).toEqual({ a: 6, b: 3 });
  });

  it('joker doubles intro points at judgeBuzz', () => {
    const s = run(gameWith({ type: 'intro', items: [item('i')] }), joker(), { type: 'play' }, { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: true });
    expect(score(s, 'a')).toBe(4);
    expect(s.lastAwards).toEqual({ a: 4 });
  });

  it('joker doubles thread points and stores guess.points', () => {
    const s = run(gameWith({ type: 'thread', thread: 'X', items: ['1', '2', '3', '4', '5'].map(x => item(x)) }),
      joker(), { type: 'play' }, { type: 'guessThread', teamId: 'a', text: 'X' }, { type: 'judgeThread', guessIndex: 0, correct: true });
    expect(score(s, 'a')).toBe(10);
    expect(s.threadGuesses[0].points).toBe(10);
  });

  it('joker: judgeText after reveal adjusts by the doubled difference', () => {
    let s = run(gameWith({ type: 'film', items: [film('q', [{ text: 'F?', answer: 'X' }])] }),
      joker(), { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'submitTexts', teamId: 'a', texts: { q1: 'x' }, now: 1 },
      { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'half' }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(1);
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'right' });
    expect(score(s, 'a')).toBe(2);
    expect(s.lastAwards).toEqual({ a: 2 });
    s = applyAction(s, { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'wrong' });
    expect(score(s, 'a')).toBe(0);
    expect(s.lastAwards).toEqual({});
  });

  it('joker is cleared when the next round starts', () => {
    let s = applyAction(multi([yearRound, yearRound]), joker());
    expect(s.jokers).toEqual(['a']);
    s = toNextRound(s);
    expect(s.jokers).toEqual([]);
  });

  it('joker is rejected in a final round', () => {
    const s = gameWith({ ...yearRound, final: true });
    expect(() => applyAction(s, joker())).toThrow(GameError);
  });

  it('a powerup use is announced as an effect', () => {
    const s = applyAction(gameWith(yearRound), joker('b'));
    expect(s.effect).toMatchObject({ kind: 'joker', teamId: 'b' });
    expect(s.effect!.id).toBeGreaterThan(0);
  });

  it('normalizeState gives old teams a full inventory', () => {
    const s = gameWith(yearRound) as Partial<GameState>;
    delete s.powerups; delete s.jokers; delete s.blocked; delete s.fifty; delete s.wagers;
    const n = normalizeState(s as GameState);
    expect(n.powerups.a).toEqual({ joker: 1, blocker: 1, fifty: 1 });
    expect(n.jokers).toEqual([]);
    expect(applyAction(n, joker()).jokers).toEqual(['a']);
  });
});

describe('blocker', () => {
  const block = (teamId = 'a', targetId = 'b'): Action => ({ type: 'usePowerup', teamId, kind: 'blocker', targetId });
  const qRound = { type: 'film', items: [film('q', [{ text: 'F?', answer: 'X' }]), film('q2', [{ text: 'G?', answer: 'Y' }])] };
  const open = (s: GameState) => run(s, { type: 'play' }, { type: 'openAnswers', now: 0 });

  it('removes the target year answer', () => {
    const s = run(open(gameWith(yearRound)), { type: 'submitYear', teamId: 'b', year: 1984, now: 1 }, block());
    expect(s.answers.b).toBeUndefined();
    expect(s.blocked).toEqual({ b: 'a' });
    expect(s.powerups.a.blocker).toBe(0);
    expect(s.effect).toMatchObject({ kind: 'blocker', teamId: 'a', targetId: 'b' });
  });

  it('removes the target texts, judgments and placement', () => {
    let s = run(open(gameWith(qRound)), { type: 'submitTexts', teamId: 'b', texts: { q1: 'X' }, now: 1 },
      { type: 'judgeText', teamId: 'b', questionId: 'q1', verdict: 'right' }, block());
    expect(s.texts.b).toBeUndefined();
    expect(s.judgments.b).toBeUndefined();
    s = run(open(gameWith({ type: 'timeline', items: [item('t0', 1950), item('t1', 1980)] })), { type: 'place', teamId: 'b', slot: 1, now: 1 }, block());
    expect(s.placements.b).toBeUndefined();
  });

  it('blocked team cannot answer until next song', () => {
    let s = run(open(gameWith(qRound)), block());
    expect(() => applyAction(s, { type: 'submitTexts', teamId: 'b', texts: { q1: 'X' }, now: 1 })).toThrow('Ni är blockerade på den här låten');
    s = run(s, { type: 'reveal' }, { type: 'next' }, { type: 'openAnswers', now: 0 });
    expect(applyAction(s, { type: 'submitTexts', teamId: 'b', texts: { q1: 'Y' }, now: 1 }).texts.b).toEqual({ q1: 'Y' });
  });

  it('removes points of a thread guess already judged right, joker included', () => {
    const s = run(gameWith({ type: 'thread', thread: 'X', items: ['1', '2', '3', '4', '5'].map(x => item(x)) }),
      joker('b'), { type: 'play' }, { type: 'guessThread', teamId: 'b', text: 'X' }, { type: 'judgeThread', guessIndex: 0, correct: true }, block());
    expect(score(s, 'b')).toBe(0);
    expect(s.threadGuesses[0].verdict).toBe('wrong');
    expect(s.threadGuesses[0].points).toBeUndefined();
    expect(() => applyAction(s, { type: 'guessThread', teamId: 'b', text: 'Y' })).toThrow(GameError);
  });

  it('locks the target out in intro', () => {
    const s = run(gameWith({ type: 'intro', items: [item('i')] }), { type: 'play' }, block());
    expect(s.buzz.lockedOut).toContain('b');
    expect(() => applyAction(s, { type: 'buzz', teamId: 'b', now: 1 })).toThrow(GameError);
  });

  it('not while buzzed, not on yourself, not twice on the same target, not in revealed', () => {
    const intro = run(gameWith({ type: 'intro', items: [item('i')] }), { type: 'play' }, { type: 'buzz', teamId: 'b', now: 1 });
    expect(() => applyAction(intro, block())).toThrow(GameError);
    const s = open(multi([yearRound], { blocker: 2 }));
    expect(() => applyAction(s, block('a', 'a'))).toThrow(GameError);
    expect(() => applyAction(s, block('a', 'zz'))).toThrow(GameError);
    expect(() => applyAction(applyAction(s, block()), block())).toThrow(GameError);
    expect(() => applyAction(applyAction(s, { type: 'reveal' }), block())).toThrow(GameError);
  });

  it('a failed blocker keeps the inventory', () => {
    const s = open(gameWith(yearRound));
    expect(() => applyAction(s, block('a', 'a'))).toThrow();
    expect(s.powerups.a.blocker).toBe(1);
  });
});

describe('fifty-fifty', () => {
  const fifty = (teamId = 'a'): Action => ({ type: 'usePowerup', teamId, kind: 'fifty' });
  const qs = (wrong?: string) => ({ type: 'film', items: [film('q', [{ text: 'F?', answer: 'Love Actually', ...(wrong ? { wrong } : {}) }, { text: 'G?', answer: 'X' }])] });

  it('marks the team for the current song and uses up inventory', () => {
    const s = run(gameWith(qs('Titanic')), { type: 'play' }, fifty());
    expect(s.fifty).toEqual(['a']);
    expect(s.powerups.a.fifty).toBe(0);
  });
  it('rejected in thread', () => {
    const s = run(gameWith({ type: 'thread', thread: 'X', items: [item('1'), item('2')] }), { type: 'play' });
    expect(() => applyAction(s, fifty())).toThrow(GameError);
  });
  it('rejected when no question has wrong', () => {
    expect(() => run(gameWith(qs()), { type: 'play' }, fifty())).toThrow(GameError);
  });
  it('rejected in roundIntro and revealed, and twice on one song', () => {
    expect(() => applyAction(gameWith(yearRound), fifty())).toThrow(GameError);
    const s = run(multi([yearRound], { fifty: 2 }), { type: 'play' }, fifty());
    expect(() => applyAction(s, fifty())).toThrow(GameError);
    expect(() => run(s, { type: 'reveal' }, fifty('b'))).toThrow(GameError);
  });
});

describe('blocked team and powerups', () => {
  it('a blocked team cannot use powerups on that song', () => {
    const s = run(gameWith(yearRound), { type: 'play' }, { type: 'usePowerup', teamId: 'a', kind: 'blocker', targetId: 'b' });
    expect(() => applyAction(s, { type: 'usePowerup', teamId: 'b', kind: 'fifty' })).toThrow('Ni är blockerade på den här låten');
    expect(() => applyAction(s, { type: 'usePowerup', teamId: 'b', kind: 'blocker', targetId: 'a' })).toThrow(GameError);
    expect(s.powerups.b).toEqual({ joker: 1, blocker: 1, fifty: 1 });
  });
});

