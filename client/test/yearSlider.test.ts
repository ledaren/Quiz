import { describe, expect, it } from 'vitest';
import { clampYear, crossedDecade, rangeFor, scaleText, startYear } from '../src/yearSlider';

describe('yearSlider', () => {
  it('rangeFor defaults to 1950–2025', () => expect(rangeFor(undefined)).toEqual({ min: 1950, max: 2025 }));
  it('rangeFor locks to the fifty decade', () => expect(rangeFor({ min: 1950, max: 2025 }, 1980)).toEqual({ min: 1980, max: 1989 }));
  it('rangeFor clamps the fifty decade to the round range', () => {
    expect(rangeFor({ min: 1945, max: 2025 }, 1940)).toEqual({ min: 1945, max: 1949 });
    expect(rangeFor({ min: 1950, max: 2025 }, 1930)).toEqual({ min: 1950, max: 2025 });
  });
  it('startYear uses the middle or the earlier answer', () => {
    expect(startYear({ min: 1950, max: 2025 })).toBe(1988);
    expect(startYear({ min: 1950, max: 2025 }, 1999)).toBe(1999);
    expect(startYear({ min: 1950, max: 2025 }, 1900)).toBe(1988);
  });
  it('clampYear and crossedDecade', () => {
    expect(clampYear(2030, { min: 1950, max: 2025 })).toBe(2025);
    expect(crossedDecade(1989, 1990)).toBe(true);
    expect(crossedDecade(1990, 1999)).toBe(false);
  });
  it('scaleText formats the default scale', () => {
    expect(scaleText([{ within: 0, points: 5 }, { within: 2, points: 3 }, { within: 5, points: 1 }])).toBe('Exakt 5 p · ±2 år 3 p · ±5 år 1 p');
  });
});

import { linePos } from '../src/yearSlider';
describe('linePos', () => {
  it('linePos maps and clamps', () => {
    const r = { min: 1950, max: 2025 };
    expect(linePos(1950, r)).toBe(0);
    expect(linePos(2025, r)).toBe(100);
    expect(linePos(1900, r)).toBe(0);
    expect(linePos(1987.5, r)).toBe(50);
  });
});
