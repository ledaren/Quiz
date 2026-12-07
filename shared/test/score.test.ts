import { describe, it, expect } from 'vitest';
import { scoreNearYear } from '../src/score';
import { DEFAULT_NEAR_SCALE } from '../src/quiz';

describe('scoreNearYear', () => {
  it('scoreNearYear uses the first matching step', () => {
    expect(scoreNearYear({ a: 1990, b: 1992, c: 1995, d: 1996, e: 1984 }, 1990, DEFAULT_NEAR_SCALE)).toEqual({ a: 5, b: 3, c: 1 });
  });

  it('returns no awards when nobody answered', () => {
    expect(scoreNearYear({}, 1985, DEFAULT_NEAR_SCALE)).toEqual({});
  });
});
