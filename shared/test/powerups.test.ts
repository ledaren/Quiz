import { describe, it, expect } from 'vitest';
import { applyAction, createGame, GameError, normalizeState } from '../src/game';
import { validateQuiz } from '../src/quiz';
import type { Action, GameState } from '../src/types';
import { publicView, teamView } from '../src/views';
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
const yearRound = { type: 'nearYear', settings: { closestBonus: 0 }, items: [item('y1', 1984), item('y2', 1990)] };
const toNextRound = (s: GameState) => {
  while (s.phase !== 'roundIntro' || s.itemIndex !== 0 || s.roundIndex === 0) {
    s = s.phase === 'roundIntro' ? applyAction(s, { type: 'play' }) : s.phase === 'revealed' ? applyAction(s, { type: 'next' }) : applyAction(s, { type: 'reveal' });
  }
  return s;
};

describe('powerup inventory and joker', () => {
  it('a new team gets the quiz inventory', () => {
    const s = multi([yearRound], { joker: 2, fifty: 0 });
    expect(s.powerups.a).toEqual({ joker: 2, fifty: 0 });
  });

  it('jokern tas innan låten börjar, inte medan den spelar', () => {
    const s = applyAction(gameWith(yearRound), { type: 'play' });
    expect(() => applyAction(s, joker())).toThrow('Jokern tas innan låten börjar');
  });

  const answer = (year: number): Action[] => [{ type: 'openAnswers', now: 0 }, { type: 'submitYear', teamId: 'a', year, now: 1 }, { type: 'reveal' }];

  it('jokern i rundintrot dubblar bara första låten', () => {
    const s = run(gameWith(yearRound), joker(), { type: 'play' }, ...answer(1984));
    expect(score(s, 'a')).toBe(10);
    const after = run(s, { type: 'next' }, ...answer(1990));
    expect(after.jokers).toEqual([]);
    expect(after.lastAwards).toEqual({ a: 5 });
  });

  it('jokern vid facit dubblar nästa låt, inte den som just visats', () => {
    let s = run(multi([yearRound], { joker: 2 }), { type: 'play' }, ...answer(1984), joker());
    expect(score(s, 'a')).toBe(5);
    expect(s.jokers).toEqual([]);
    expect(s.nextJokers).toEqual(['a']);
    expect(publicView(s).nextJokers).toEqual(['a']);
    expect(() => applyAction(s, joker())).toThrow('Ni har redan joker på nästa låt');
    s = run(s, { type: 'next' });
    expect(s.jokers).toEqual(['a']);
    expect(s.nextJokers).toBeUndefined();
    s = run(s, ...answer(1990));
    expect(s.lastAwards).toEqual({ a: 10 });
  });

  it('efter rundans sista låt finns ingen nästa låt att satsa på', () => {
    const s = run(multi([yearRound, yearRound]), { type: 'play' }, { type: 'reveal' }, { type: 'next' }, { type: 'reveal' });
    expect(teamView(s, 'a').jokerOff).toBe('Rundan är slut. Vänta till nästa runda');
    expect(() => applyAction(s, joker())).toThrow('Vänta till nästa runda');
    expect(s.powerups.a.joker).toBe(1);
  });

  it('Ångra: en joker på nästa låt följer med när steget tas tillbaka', () => {
    const taken = run(gameWith(yearRound), { type: 'play' }, ...answer(1984), joker());
    const back = run(taken, { type: 'next' }, { type: 'undo', now: 5 });
    expect(back.nextJokers).toEqual(['a']);
    expect(back.jokers).toEqual([]);
    expect(back.powerups.a.joker).toBe(0);
    const s = run(taken, { type: 'undo', now: 6 }, { type: 'reveal' });
    expect(score(s, 'a')).toBe(5);
    expect(s.nextJokers).toEqual(['a']);
  });

  it('en joker per låt', () => {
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
    expect(score(s, 'a')).toBe(10);
    expect(score(s, 'b')).toBe(5);
    expect(s.lastAwards).toEqual({ a: 10, b: 5 });
  });

  it('joker doubles intro points at judgeBuzz', () => {
    const s = run(gameWith({ type: 'intro', items: [item('i')] }), joker(), { type: 'play' }, { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: true });
    expect(score(s, 'a')).toBe(6);
    expect(s.lastAwards).toEqual({ a: 6 });
  });

  it('joker: judgeText after reveal adjusts by the doubled difference', () => {
    let s = run(gameWith({ type: 'film', items: [film('q', [{ text: 'F?', answer: 'X', points: 1 }])] }),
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

  it('a powerup use is announced as an effect', () => {
    const s = applyAction(gameWith(yearRound), joker('b'));
    expect(s.effect).toMatchObject({ kind: 'joker', teamId: 'b' });
    expect(s.effect!.id).toBeGreaterThan(0);
  });

  it('normalizeState gives old teams a full inventory', () => {
    const s = gameWith(yearRound) as Partial<GameState>;
    delete s.powerups; delete s.jokers; delete s.fifty; delete s.wagers;
    const n = normalizeState(s as GameState);
    expect(n.powerups.a).toEqual({ joker: 1, fifty: 1 });
    expect(n.jokers).toEqual([]);
    expect(applyAction(n, joker()).jokers).toEqual(['a']);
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

describe('removed powerups', () => {
  it('a blocker left in an old room cannot be used', () => {
    const s = run(gameWith(yearRound), { type: 'play' }, { type: 'openAnswers', now: 0 });
    (s.powerups.a as Record<string, number>).blocker = 1;
    expect(() => applyAction(s, { type: 'usePowerup', teamId: 'a', kind: 'blocker' as never })).toThrow('Okänd power-up');
    expect(s.fifty).toEqual([]);
  });
  it('normalizeState drops the blocker from an old room', () => {
    const old = { ...gameWith(yearRound), blocked: { b: 'a' } } as GameState & { blocked: unknown };
    (old.powerups.a as Record<string, number>).blocker = 1;
    const n = normalizeState(old);
    expect(n.powerups.a).toEqual({ joker: 1, fifty: 1 });
    expect('blocked' in n).toBe(false);
  });
});

describe('cardRoundsLeft – rundor där korten går att använda', () => {
  const final = { type: 'final', category: 'Jul', items: [{ ...item('f1', 1990), questions: [{ id: 'q', text: 'Vad heter det?', answer: 'Svar' }] }] };
  const left = (s: GameState) => publicView(s).cardRoundsLeft;
  it('räknar den här rundan tills dess sista facit, och aldrig finalen', () => {
    let s = multi([yearRound, yearRound, final]);
    expect(left(s)).toBe(2);
    s = toNextRound(s);
    expect(left(s)).toBe(1);
    s = run(s, { type: 'play' }, { type: 'reveal' });
    expect(left(s)).toBe(1);
    s = run(s, { type: 'next' }, { type: 'play' }, { type: 'reveal' });
    expect(left(s)).toBe(0);
    expect(left(run(s, { type: 'next' }))).toBe(0);
  });
  it('i lobbyn räknas alla rundor', () => {
    expect(left(createGame('ABCD', multi([yearRound, yearRound]).quiz))).toBe(2);
  });
});
