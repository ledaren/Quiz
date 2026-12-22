import { describe, expect, it } from 'vitest';
import { SNOW_SPOTS, houseXs, landings } from '../src/scene/village';

describe('byn i Resan', () => {
  it('har ett hus per ledtråd', () => {
    expect(houseXs(5)).toEqual([11, 30, 49, 68, 87]);
    for (const n of [2, 3, 4]) {
      const xs = houseXs(n);
      expect(xs).toHaveLength(n);
      // Husen är 17 breda: de får inte gå i varandra eller utanför bilden.
      xs.slice(1).forEach((x, i) => expect(x - xs[i]!).toBeGreaterThanOrEqual(17));
      expect(xs[0]! - 8.5).toBeGreaterThanOrEqual(0);
      expect(xs[n - 1]! + 8.5).toBeLessThanOrEqual(100);
    }
  });
  it('fem lag som ramlar från samma tak får varsin plats i snön', () => {
    const l = landings([49, 49, 49, 49, 49]);
    expect(new Set(l).size).toBe(5);
    for (const x of l) expect(SNOW_SPOTS).toContain(x);
  });
  it('ett ensamt lag ramlar ner bredvid sitt hus', () => expect(landings([30])).toEqual([20.5]));
  it('platserna är så glesa att figurerna inte täcker varandra', () =>
    SNOW_SPOTS.slice(1).forEach((x, i) => expect(x - SNOW_SPOTS[i]!).toBeGreaterThanOrEqual(14)));
});
