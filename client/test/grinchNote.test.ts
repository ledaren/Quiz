import { describe, it, expect } from 'vitest';
import { holdGrinchNote, NOTE_AT_S, OMEN_START_MS, omenAt, omenHoldMs } from '../src/rounds/Grinch';

describe('holdGrinchNote', () => {
  it('the phone waits for the build-up only at the first entrance it saw happen', () => {
    expect(holdGrinchNote(0, 1, false)).toBe(true);
    expect(holdGrinchNote(0, 2, false)).toBe(false); // senare entréer är korta
    expect(holdGrinchNote(1, 1, false)).toBe(false); // sidan laddades efter entrén
    expect(holdGrinchNote(0, undefined, false)).toBe(false);
  });
  it('without motion the TV skips the build-up, so the phone does too', () => {
    expect(holdGrinchNote(0, 1, true)).toBe(false);
  });
  it('the phone tells the team only after the TV has stamped its name (5.5 s build-up + 6.2 s + stamp)', () => {
    expect(NOTE_AT_S).toBeGreaterThanOrEqual(5.5 + 6.2 + 0.4);
  });
});

describe('omenAt', () => {
  it('the omens before the first Grinch grow clearer: flicker, eyes, then a hand every other reveal', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(omenAt)).toEqual([undefined, 'flicker', 'eyes', undefined, 'hand', undefined, 'hand']);
  });
});

describe('omenHoldMs', () => {
  it('"Och svaret är…" stays until the omen in it is over, and is untouched without one', () => {
    expect(omenHoldMs(undefined, 1500)).toBe(1500);
    expect(omenHoldMs('eyes', 1500)).toBe(OMEN_START_MS + 3000);
    expect(omenHoldMs('flicker', 1500)).toBe(OMEN_START_MS + 1800);
    expect(omenHoldMs('hand', 5000)).toBe(5000);
  });
});
