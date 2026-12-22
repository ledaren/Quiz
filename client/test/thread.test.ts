import { describe, it, expect } from 'vitest';
import type { HostView, PublicView } from '@julquiz/shared';
import { hasWritten } from '../src/earlyClose';
import { primaryStep, unjudged } from '../src/pages/Host';
import { CARD_GAP, PIN_IN, THREAD_WIDTH, cardWidth, hangAt, splitWord, titleSize, threadRows, yarnY } from '../src/rounds/Thread';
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
    expect(yarnY(0.5)).toBeGreaterThan(yarnY(0.3));
    expect(yarnY(xs[0].x)).toBeCloseTo(yarnY(xs[4].x));
    expect(xs[2].tilt).toBeCloseTo(0);
  });
  it('båda klämmorna sitter på tråden och kortet följer den, hur många låtar det än är', () => {
    for (const n of [1, 2, 3, 4, 5, 6, 8]) for (let i = 0; i < n; i++) {
      const { x, tilt } = hangAt(i, n);
      const mid = x * THREAD_WIDTH, rad = tilt * Math.PI / 180;
      for (const side of [-1, 1]) {
        // Klämmans punkt på tråden: kortets överkant, inflyttad från hörnet och upp till garnets mitt.
        const along = side * (cardWidth(n) / 2 - PIN_IN);
        const px = mid + along * Math.cos(rad) + CARD_GAP * Math.sin(rad);
        const py = yarnY(x) + CARD_GAP + along * Math.sin(rad) - CARD_GAP * Math.cos(rad);
        expect(Math.abs(py - yarnY(px / THREAD_WIDTH))).toBeLessThan(0.12);
      }
    }
  });
  it('titeln får aldrig fler rader än att artisten också ryms på kortet', () => {
    const rows = (text: string, size: number, width: number) => text.split(' ').reduce((r, w) => {
      const next = r.at(-1) ? `${r.at(-1)} ${w}` : w;
      return next.length * 0.56 * size <= width ? [...r.slice(0, -1), next] : [...r, w];
    }, ['']).length;
    for (const n of [4, 5, 6]) for (const title of ['Vi', 'Vi Ska Alltid Sjunga Så', 'Jag Vill Bara Dansa Hela Natten Lång']) {
      // Kortet rymmer 9,3 inuti kanterna: artistens två rader och mellanrummet tar 4,4.
      expect(rows(title, titleSize(title, n), cardWidth(n) - 1.8) * titleSize(title, n) * 1.1).toBeLessThanOrEqual(4.9);
    }
    expect(titleSize('Vi', 6)).toBe(2.2);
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
