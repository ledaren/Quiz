import { describe, expect, it } from 'vitest';
import { fitZoom } from '../src/fitZoom';

/** Räknar mätningarna: varje mätning är en hel omlayout, och sex i rad gav ett synligt hack på TV:n vid ny runda. */
const run = (box: number, natural: number, at: (z: number) => number, width = 1) => {
  let n = 0;
  const z = fitZoom(box, natural, width, x => { n++; return at(x); });
  return { z, n, height: at(z) };
};

describe('fitZoom', () => {
  it('rör inte en scen som får plats', () => {
    expect(run(900, 900, z => 900 * z)).toMatchObject({ z: 1, n: 0 });
  });
  it('text som radbryts om fyller skärmen, med få mätningar', () => {
    const r = run(900, 1500, z => 1500 * z * z);
    expect(r.height).toBeLessThanOrEqual(901);
    expect(r.height).toBeGreaterThan(850);
    expect(r.n).toBeLessThanOrEqual(3);
  });
  it('innehåll som inte radbryts om krymps i proportion', () => {
    const r = run(900, 1500, z => 1500 * z);
    expect(r.z).toBeCloseTo(.6, 1);
    expect(r.height).toBeLessThanOrEqual(901);
    expect(r.n).toBeLessThanOrEqual(3);
  });
  it('blir aldrig bredare än skärmen', () => {
    expect(run(900, 1000, z => 1000 * z * z, .7).z).toBeLessThanOrEqual(.7);
  });
  it('krymper inte under hälften', () => {
    expect(run(100, 5000, z => 5000 * z).z).toBe(.5);
  });
});
