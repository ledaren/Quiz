import { describe, it, expect } from 'vitest';
import { onlyHalf } from '../src/rounds/TeamRound';

describe('onlyHalf – "Halvrätt!" i stället för "Rätt!"', () => {
  it('bara halvrätt', () => {
    expect(onlyHalf({ q: 'half' })).toBe(true);
    expect(onlyHalf({ q1: 'half', q2: 'wrong' })).toBe(true);
  });
  it('något helt rätt eller inget halvt', () => {
    expect(onlyHalf({ q1: 'half', q2: 'right' })).toBe(false);
    expect(onlyHalf({ q: 'right' })).toBe(false);
    expect(onlyHalf({ q: 'wrong' })).toBe(false);
    expect(onlyHalf(undefined)).toBe(false);
  });
});
