import { describe, it, expect } from 'vitest';
import { scoreYear } from '../src/score';

const settings = { closestPoints: 1, exactBonus: 2, answerSeconds: 30 };

describe('scoreYear', () => {
  it('gives closest points to all teams tied for closest', () => {
    expect(scoreYear({ a: 1984, b: 1990, c: 1986 }, 1985, settings)).toEqual({ a: 1, c: 1 });
  });

  it('adds the exact bonus for an exact guess', () => {
    expect(scoreYear({ a: 1985, b: 1990 }, 1985, settings)).toEqual({ a: 3 });
  });

  it('returns no awards when nobody answered', () => {
    expect(scoreYear({}, 1985, settings)).toEqual({});
  });
});

import { scoreNearYear } from '../src/score';
import { DEFAULT_NEAR_SCALE } from '../src/quiz';
describe('scoreNearYear', () => {
  it('scoreNearYear uses the first matching step', () => {
    expect(scoreNearYear({ a: 1990, b: 1992, c: 1995, d: 1996, e: 1984 }, 1990, DEFAULT_NEAR_SCALE)).toEqual({ a: 5, b: 3, c: 1 });
  });
});
