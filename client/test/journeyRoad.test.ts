import { describe, expect, it } from 'vitest';
import { carFraction, easeInOut, pointAt, stopFractions } from '../src/rounds/journeyRoad';

describe('Vart är vi på väg – vägen på kartan', () => {
  it('starts at the start and ends at the goal', () => {
    expect(pointAt(0)).toMatchObject({ x: 70, y: 178 });
    const end = pointAt(1);
    expect(end.x).toBeCloseTo(930);
    expect(end.y).toBeCloseTo(150);
  });

  it('moves forward along the road as the fraction grows', () => {
    const xs = [0, .25, .5, .75, 1].map(f => pointAt(f).x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
  });

  it('spreads one stop per clue between start and goal', () => {
    expect(stopFractions(3)).toEqual([.25, .5, .75]);
    expect(stopFractions(5)).toHaveLength(5);
  });

  it('puts the car at the current clue, and at the goal after the reveal', () => {
    expect(carFraction(0, 3, false)).toBe(.25);
    expect(carFraction(2, 3, false)).toBe(.75);
    expect(carFraction(9, 3, false)).toBe(.75);
    expect(carFraction(1, 3, true)).toBe(1);
  });

  it('eases from 0 to 1', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(.5)).toBeCloseTo(.5);
  });
});
