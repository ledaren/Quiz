import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { earlyCloseLabel, notWagered, notWageredLabel, skipLabel, stillWaiting } from '../src/earlyClose';

const team = (id: string, connected = true) => ({ id, name: id, color: 'red', score: 0, connected });
const v = (over: Partial<HostView>): HostView => ({
  phase: 'answering', roundType: 'nearYear', answeredTeamIds: [],
  teams: [team('a'), team('b'), team('c')], ...over,
} as unknown as HostView);

describe('stillWaiting', () => {
  it('lists connected teams that have not answered while answers are open', () => {
    expect(stillWaiting(v({ answeredTeamIds: ['a'] }))).toEqual(['b', 'c']);
  });
  it('is empty when everyone has answered or answers are not open', () => {
    expect(stillWaiting(v({ answeredTeamIds: ['a', 'b', 'c'] }))).toEqual([]);
    expect(stillWaiting(v({ phase: 'playing' }))).toEqual([]);
    expect(stillWaiting(v({ phase: 'revealed' }))).toEqual([]);
  });
  it('does not wait for disconnected teams', () => {
    expect(stillWaiting(v({ teams: [team('a'), team('b', false)] } as Partial<HostView>))).toEqual(['a']);
  });
  it('in the sack only waits for teams still in it', () => {
    const sack = { a: { pot: 1, status: 'in' }, b: { pot: 0, status: 'bust' }, c: { pot: 2, status: 'stayed' } };
    expect(stillWaiting(v({ roundType: 'sack', sack } as Partial<HostView>))).toEqual(['a']);
  });
});

describe('earlyCloseLabel', () => {
  it('says how many teams are missing', () => {
    expect(earlyCloseLabel(v({ answeredTeamIds: ['a', 'b'] }))).toBe('Säker? 1 lag har inte svarat. Tryck igen');
    expect(earlyCloseLabel(v({}))).toBe('Säker? 3 lag har inte svarat. Tryck igen');
  });
  it('warns that the sack bursts', () => {
    const sack = { a: { pot: 1, status: 'in' }, b: { pot: 1, status: 'in' }, c: { pot: 1, status: 'in' } };
    expect(earlyCloseLabel(v({ roundType: 'sack', sack } as Partial<HostView>))).toBe('Säker? 3 lag har inte svarat – deras säck spricker. Tryck igen');
  });
});

describe('notWagered – finalen låses inte i tysthet', () => {
  const fin = (wagers: Record<string, number>) => v({ phase: 'roundIntro', roundType: 'final', wagers } as Partial<HostView>);
  it('lists teams that have not wagered themselves; a wager of 0 counts as a choice', () => {
    expect(notWagered(fin({ a: 0 }))).toEqual(['b', 'c']);
    expect(notWagered(fin({ a: 0, b: 3, c: 10 }))).toEqual([]);
  });
  it('only before the final question', () => {
    expect(notWagered(v({ phase: 'playing', roundType: 'final', wagers: {} } as Partial<HostView>))).toEqual([]);
    expect(notWagered(v({ phase: 'roundIntro', roundType: 'nearYear', wagers: {} } as Partial<HostView>))).toEqual([]);
  });
  it('names them in the confirm text', () => {
    expect(notWageredLabel(fin({ a: 5, b: 1 }))).toBe('c har inte satsat – insatsen blir 0. Tryck igen');
    expect(notWageredLabel(fin({}))).toBe('a, b och c har inte satsat – insatsen blir 0. Tryck igen');
  });
});

describe('earlyCloseLabel i fritext – skrivit eller klara', () => {
  const lyr = (over: Partial<HostView>) => v({ roundType: 'lyrics', texts: {}, ...over } as Partial<HostView>);
  it('lag som har skrivit men inte tryckt Klara kallas inte "inte svarat"', () => {
    expect(earlyCloseLabel(lyr({ texts: { a: { q: 'x' }, b: { q: 'y' }, c: { q: 'z' } } } as Partial<HostView>))).toBe('Säker? 3 lag har skrivit men inte tryckt Klara. Tryck igen');
  });
  it('blandat: några skrivit, några inget', () => {
    expect(earlyCloseLabel(lyr({ answeredTeamIds: ['a'], texts: { a: { q: 'x' }, b: { q: 'y' }, c: { q: ' ' } } } as Partial<HostView>))).toBe('Säker? 1 lag har skrivit men inte tryckt Klara, 1 lag har inte svarat. Tryck igen');
  });
});

describe('skipLabel – Visa facit direkt mitt i resan', () => {
  it('säger hur mycket som hoppas över', () => {
    expect(skipLabel({ roundType: 'journey', clueStep: 1, clueCount: 5 } as HostView)).toBe('Hoppa över 3 ledtrådar? Tryck igen');
    expect(skipLabel({ roundType: 'journey', clueStep: 3, clueCount: 5 } as HostView)).toBe('Hoppa över 1 ledtråd? Tryck igen');
    expect(skipLabel({ roundType: 'snippet', clueStep: 0, clueCount: 4 } as HostView)).toBe('Hoppa över 3 klipp? Tryck igen');
  });
  it('inget att hoppa över eller annan rundtyp: ett tryck räcker', () => {
    expect(skipLabel({ roundType: 'journey', clueStep: 4, clueCount: 5 } as HostView)).toBe('');
    expect(skipLabel({ roundType: 'nearYear' } as HostView)).toBe('');
  });
});

describe('facitJustArrived', () => {
  it('is true only when the main button has turned from next step into the answer', async () => {
    const { facitJustArrived } = await import('../src/earlyClose');
    const v = (p: object) => ({ roundType: 'snippet', phase: 'playing', intermission: false, clueStep: 3, clueCount: 4, ...p }) as never;
    expect(facitJustArrived(v({}))).toBe(true);
    expect(facitJustArrived(v({ clueStep: 2 }))).toBe(false);
    expect(facitJustArrived(v({ phase: 'revealed' }))).toBe(false);
    for (const roundType of ['lyrics', 'film']) {
      expect(facitJustArrived(v({ roundType }))).toBe(false);
      expect(facitJustArrived(v({ roundType, answersOpened: true }))).toBe(true);
    }
    expect(facitJustArrived(v({ roundType: 'nearYear', answersOpened: true }))).toBe(false);
  });
});
