import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { earlyCloseLabel, stillWaiting } from '../src/earlyClose';

const team = (id: string, connected = true) => ({ id, name: id, color: 'red', score: 0, connected });
const v = (over: Partial<HostView>): HostView => ({
  phase: 'answering', roundType: 'nearYear', answeredTeamIds: [], blocked: {},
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
  it('does not wait for disconnected or blocked teams', () => {
    expect(stillWaiting(v({ teams: [team('a'), team('b', false), team('c')], blocked: { c: 'a' } } as Partial<HostView>))).toEqual(['a']);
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
