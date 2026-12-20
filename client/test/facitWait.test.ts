import { describe, expect, it } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { facitWait, rollFor, omenHoldMs, UNVEIL_MS } from '../src/rounds/Grinch';

const view = (grinch?: Record<string, unknown>, roundType = 'film') => ({ roundType, reveal: { grinch } }) as unknown as PublicView;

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
  it('utan trumvirvel väntar facit bara så länge ett förebud pågår', () => {
    expect(facitWait(['tada'], view(), 1500).roll).toBe(0);
    expect(facitWait(['tada'], view(), 1500, 'hand').roll).toBe(omenHoldMs('hand', 0));
    expect(facitWait(['drumroll', 'tada'], view(), 1500, 'hand').roll).toBe(omenHoldMs('hand', 1500));
    expect(facitWait([], view(), 1500, 'hand').roll).toBe(0);
  });
  it('tidslinjen visar lagens gissningar på varje låt, även utan trumvirvel och efter ett förebud', () => {
    const line = view(undefined, 'timeline');
    expect(rollFor('questions')).toBe(1500);
    for (const cues of [['tada'], ['nobody'], ['drumroll', 'tada']] as const) {
      expect(facitWait(cues, line, rollFor('timeline')).roll).toBe(3500);
      expect(facitWait(cues, line, rollFor('timeline'), 'eyes').roll).toBe(omenHoldMs('eyes', 0) + 2000);
    }
    expect(facitWait([], line, rollFor('timeline')).roll).toBe(0);
  });
  it('en omladdning eller ändrad dom vid facit väntar inte igen', () => {
    expect(facitWait([], view({ teamId: 'a', targetId: 'b', stolen: 3 }), 1500)).toEqual({ roll: 0, unveil: 0 });
  });
});
