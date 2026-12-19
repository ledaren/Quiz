import { describe, expect, it } from 'vitest';
import { grinchBeat, HEART_MS } from '../src/rounds/GrinchHeist';

const v = (grinch: unknown, roundType = 'film') => ({ roundType, reveal: { grinch } }) as unknown as Parameters<typeof grinchBeat>[0];

describe('grinchBeat', () => {
  it('finns bara när Grinchen gjorde något', () => {
    expect(grinchBeat(v(undefined))).toBeUndefined();
    expect(grinchBeat(v({ teamId: 'b' }))).toBeUndefined();
  });
  it('offret får veta det i rycket, Grinchens lag när bytet landat', () => {
    const b = grinchBeat(v({ teamId: 'b', targetId: 'a', stolen: 3 }))!;
    expect(b.kind).toBe('heist');
    expect(b.at).toBeLessThan(b.taken);
    expect(b.taken).toBeLessThan(b.done);
  });
  it('en tomhänt stöld är klar direkt efter rycket', () => {
    const b = grinchBeat(v({ teamId: 'b', targetId: 'a', stolen: 0 }))!;
    expect(b.done).toBe(b.taken);
  });
  it('hjärtat har sin egen scen, och Närmast året väntar på raderna', () => {
    const b = grinchBeat(v({ teamId: 'b', heart: 3 }))!;
    expect(b).toMatchObject({ kind: 'heart', done: b.at + HEART_MS });
    expect(grinchBeat(v({ teamId: 'b', heart: 3 }, 'nearYear'))!.at).toBe(b.at + 1300);
  });
});
