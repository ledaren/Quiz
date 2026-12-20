import { describe, it, expect } from 'vitest';
import type { HostView, PublicView } from '@julquiz/shared';
import { hasWritten } from '../src/earlyClose';
import { primaryStep, unjudged } from '../src/pages/Host';
import { hangAt, splitWord, threadRows } from '../src/rounds/Thread';
import { sfxCues } from '../src/sfx';

const team = (id: string) => ({ id, name: id, color: 'lingon', score: 0, connected: true });
const view = (over: object = {}) => ({
  code: 'ABCD', phase: 'playing', roundType: 'thread', roundNo: 1, roundCount: 2, itemNo: 5, itemCount: 5,
  teams: [team('a'), team('b'), team('c')], answeredTeamIds: [], lockedOut: [], timelines: {}, clueGuessedTeamIds: [], powerups: {}, jokers: [],
  final: false, answersOpened: true, intermission: false, scoring: '', wageredTeamIds: [], sfx: { on: true, volume: 2 }, undoCount: 0,
  texts: {}, judgments: {}, thread: { cards: [], points: 3 }, ...over,
}) as unknown as HostView;
const guess = (guesses: object, phase = 'playing') => view({ phase, thread: { cards: [], points: 3, step: 'guess' }, threadKey: { answer: 'Färger', guesses } });

describe('Röda trådens utseende', () => {
  it('korten hänger jämnt fördelade, lägst på mitten', () => {
    const xs = [0, 1, 2, 3, 4].map(i => hangAt(i, 5));
    expect(xs.map(p => Number(p.x.toFixed(1)))).toEqual([0.1, 0.3, 0.5, 0.7, 0.9]);
    expect(xs[2].y).toBe(1);
    expect(xs[0].y).toBeCloseTo(xs[4].y);
  });
  it('ordet som avslöjar tråden hittas oavsett stora bokstäver', () => {
    expect(splitWord('Purple Rain', 'purple')).toEqual(['', 'Purple', ' Rain']);
    expect(splitWord('Purple Rain', 'blå')).toEqual(['Purple Rain', '', '']);
    expect(splitWord('Purple Rain')).toEqual(['Purple Rain', '', '']);
  });
  it('trådens facit visar varje lags gissning och bonus', () => {
    const v = view({ thread: { cards: [], points: 3, step: 'shown', reveal: { answer: 'Färger', guesses: { a: 'färg', b: 'djur' }, right: ['a'] } } });
    expect(threadRows(v as unknown as PublicView).map(r => [r.answer, r.verdict, r.pill])).toEqual([['färg', 'right', '✓ +3'], ['djur', 'wrong', '✗ 0'], ['Ingen gissning', 'none', '0']]);
  });
});

describe('Röda tråden hos quizmastern', () => {
  it('sista låtens facit leder till tråden, tidigare låtar till nästa låt', () => {
    expect(primaryStep(view({ phase: 'revealed' }))).toMatchObject({ label: 'Till röda tråden', action: { type: 'next' } });
    expect(primaryStep(view({ phase: 'revealed', itemNo: 2 })).label).not.toBe('Till röda tråden');
  });
  it('gissningarna stängs, döms och sedan visas tråden', () => {
    expect(primaryStep(guess({ a: { text: 'x' } }, 'answering'))).toMatchObject({ action: { type: 'closeAnswers' } });
    const open = guess({ a: { text: 'x' }, b: { text: 'färg', verdict: 'right' } });
    expect(unjudged(open)).toBe(1);
    expect(primaryStep(open).disabled).toBe(true);
    expect(primaryStep(guess({ a: { text: 'x', verdict: 'wrong' } }))).toEqual({ label: 'Visa röda tråden', action: { type: 'reveal' } });
  });
  it('ett lag som bara skrev en låttitel räknas inte som klart med tråden', () => {
    expect(hasWritten({ ...guess({}), texts: { a: { titel: 'Purple Rain' } } } as HostView, 'a')).toBe(false);
    expect(hasWritten(guess({ a: { text: 'färg' } }), 'a')).toBe(true);
  });
});

describe('Röda trådens ljud', () => {
  const shown = (right: string[]) => view({ phase: 'revealed', thread: { cards: [], points: 3, step: 'shown', reveal: { answer: 'Färger', guesses: {}, right } } });
  it('trumvirveln kommer vid tråden, inte vid sista låten', () => {
    expect(sfxCues(view(), view({ phase: 'revealed', reveal: { winners: ['a'] } }))).not.toContain('drumroll');
    expect(sfxCues(guess({}), shown(['a']))).toContain('drumroll');
  });
});
