import { describe, expect, it } from 'vitest';
import { cueFor } from '../src/countdown';

describe('cueFor', () => {
  it('fires at 10 when the time passes it', () => expect(cueFor(11, 10)).toBe(10));
  it('does not fire between thresholds', () => expect(cueFor(10, 9)).toBeUndefined());
  it('fires at 5', () => expect(cueFor(6, 5)).toBe(5));
  it('fires at 3', () => expect(cueFor(4, 3)).toBe(3));
  it('a jump past several thresholds gives the smallest', () => expect(cueFor(12, 4)).toBe(5));
  it('fires on the first value when it is a threshold', () => expect(cueFor(undefined, 10)).toBe(10));
  it('fires at 1 when jumping to 0', () => expect(cueFor(2, 0)).toBe(1));
  it('nothing without a time', () => expect(cueFor(undefined, undefined)).toBeUndefined());
});
