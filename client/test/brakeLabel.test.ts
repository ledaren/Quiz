import { describe, it, expect } from 'vitest';
import { brakeLabel } from '../src/rounds/TeamRound';

describe('brakeLabel – jokern syns i bromsknappen', () => {
  it('utan och med joker', () => {
    expect(brakeLabel(10, false)).toBe('Dra i bromsen! (10 p)');
    expect(brakeLabel(10, true)).toBe('Dra i bromsen! (20 p med joker)');
  });
});
