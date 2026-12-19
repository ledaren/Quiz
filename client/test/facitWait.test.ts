import { describe, expect, it } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { facitWait, UNVEIL_MS } from '../src/rounds/Grinch';

const view = (grinch?: Record<string, unknown>) => ({ reveal: { grinch } }) as unknown as PublicView;

describe('facitWait', () => {
  it('trumvirvel och sedan Grinchens helskärm när den slog till', () => {
    expect(facitWait(['drumroll', 'tada'], view({ teamId: 'a', targetId: 'b', stolen: 3 }), 1500)).toEqual({ roll: 1500, unveil: UNVEIL_MS });
  });
  it('utan stöld är det bara trumvirveln, även när hjärtat växte', () => {
    expect(facitWait(['drumroll', 'nobody'], view(), 1500)).toEqual({ roll: 1500, unveil: 0 });
    expect(facitWait(['drumroll', 'tada'], view({ teamId: 'a', heart: 3 }), 1500).unveil).toBe(0);
  });
  it('en buzz som dömts rätt har ingen trumvirvel men ändå Grinchens helskärm', () => {
    expect(facitWait(['tada'], view({ teamId: 'a', targetId: 'b', stolen: 3 }), 1500)).toEqual({ roll: 0, unveil: UNVEIL_MS });
  });
  it('en omladdning eller ändrad dom vid facit väntar inte igen', () => {
    expect(facitWait([], view({ teamId: 'a', targetId: 'b', stolen: 3 }), 1500)).toEqual({ roll: 0, unveil: 0 });
  });
});
