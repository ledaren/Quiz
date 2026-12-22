import { describe, expect, it } from 'vitest';
import { SNOW_SPOTS, clearRide, houseXs, landings } from '../src/scene/village';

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
  it.each([2, 3, 4, 5])('%i hus: ingen plats i snön ligger mitt framför ett hus', n => {
    for (const x of houseXs(n)) for (const s of SNOW_SPOTS) expect(Math.abs(s - x)).toBeGreaterThanOrEqual(5.5);
  });
  it('facit: kälken stannar aldrig över ett tak där någon jublar', () => {
    const houses = houseXs(5);
    for (let mask = 1; mask < 32; mask++) {
      const roofs = houses.filter((_, i) => mask & (1 << i)).map(x => ({ x, half: 5 }));
      const riders = 5 - roofs.length;
      if (!riders) continue;
      const sled = (riders - 1) * 8.5 + 8.4, lo = 1 + sled / 2, hi = 72.5 - sled / 2;
      const x = clearRide(hi, riders, 8.5, roofs, lo, hi);
      expect(x).toBeGreaterThanOrEqual(lo);
      expect(x).toBeLessThanOrEqual(hi);
      for (let k = 0; k < riders; k++) for (const r of roofs)
        // Trängst är tre lag på kälken och folk på andra och tredje taket: då räcker platsen inte riktigt till.
        expect(Math.abs(x + (k - (riders - 1) / 2) * 8.5 - r.x), `${mask}`).toBeGreaterThanOrEqual(7.7);
    }
  });
  it.each([2, 3])('facit med %i hus: Quizmastern i släden göms inte heller av svaret på taket', n => {
    const roofs = houseXs(n).slice(0, 2).map(x => ({ x, half: 5 }));
    const x = clearRide(68.3, 1, 8.5, roofs, 5.2, 68.3);
    for (const r of roofs) {
      expect(Math.abs(x - r.x)).toBeGreaterThanOrEqual(9);
      expect(Math.abs(x + 12.1 - r.x)).toBeGreaterThanOrEqual(8.5);
    }
  });
  it('facit med tom kälke: Quizmastern göms inte av laget på sista taket', () =>
    expect(87 - (clearRide(68.3, 0, 8.5, [{ x: 87, half: 5 }], 5.2, 68.3) + 12.1)).toBeGreaterThanOrEqual(8.5));
  it('facit: står ingen i vägen stannar kälken där den är', () => {
    expect(clearRide(60, 1, 8.5, [{ x: 11, half: 5 }], 5, 68)).toBe(60);
    expect(clearRide(60, 0, 8.5, [{ x: 60, half: 5 }], 5, 68)).toBe(60);
  });
});
