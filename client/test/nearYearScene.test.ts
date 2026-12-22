import { describe, expect, it } from 'vitest';
import { NearYearScene } from '../src/scene/NearYearScene';
import { yearSpots } from '../src/scene/place';
import { draw, pills, sceneView } from './sceneView';

const r = { min: 1950, max: 2020 };
const reveal = { title: 'Testlåten', artist: 'Testkören', year: 1987, winners: ['a'], closest: ['a'], answers: { a: 1985, b: 1979, c: 1979, d: 2010 }, points: { a: 4 } };
const view = (over: object) => sceneView({ roundType: 'nearYear', yearRange: r, ...over } as never);

describe('Närmast året', () => {
  it('lagen står i årsordning med strecket till rätt år', () => {
    const s = yearSpots([1990, 1960, 1990], r);
    expect(s[1]!.x).toBeLessThan(s[0]!.x);
    expect(s[0]!.point).toBe(s[2]!.point);
    expect(Math.abs(s[0]!.x - s[2]!.x)).toBeGreaterThanOrEqual(13.99);
  });
  it('fem lag på samma år ryms på isen i båda ändarna', () => {
    for (const y of [1950, 2020]) {
      const xs = yearSpots([y, y, y, y, y], r).map(s => s.x);
      expect(new Set(xs).size).toBe(5);
      for (const x of xs) { expect(x).toBeGreaterThanOrEqual(7); expect(x).toBeLessThanOrEqual(93); }
    }
  });
  it('ett lag utan svar har ingen plats på linjen och de andra står till vänster om det', () => {
    const s = yearSpots([2020, undefined, 2020], r);
    expect(s[1]).toEqual({ point: NaN, x: NaN });
    expect(Math.max(s[0]!.x, s[2]!.x, s[0]!.point)).toBeLessThanOrEqual(82);
  });
  it('medan låten går syns bara att laget har svarat', () => {
    const html = draw(NearYearScene, view({ phase: 'answering', answeredTeamIds: ['a'], myAnswer: 1987 }));
    expect(html.match(/har svarat/gi)).toHaveLength(1);
    expect(html.match(/Gissar …/g)).toHaveLength(4);
    expect(html).not.toMatch(/1987/);
  });
  it('trumvirveln visar gissningarna men inte rätt år eller poäng', () => {
    const hold = draw(NearYearScene, view({ phase: 'revealed', reveal }), true);
    expect(hold).toContain('1979');
    for (const s of ['1987', 'Testlåten', 'rb-pill', '✓', '✗']) expect(hold).not.toContain(s);
  });
  it('facit tänder året och visar poängen för alla, den som inte svarat står vid sidan', () => {
    const html = draw(NearYearScene, view({ phase: 'revealed', reveal }));
    for (const s of ['1987', 'Testlåten', 'Inget svar', 'Närmast!']) expect(html).toContain(s);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('laget som Grinchen tog från blir mindre, så att raden om stölden ryms under låtens titel', () => {
    const size = (over: object) => Number(/width:calc\(var\(--u\) \* ([\d.]+)\)/.exec(draw(NearYearScene, view({ phase: 'revealed', reveal: { ...reveal, ...over } })).split('rum-team').slice(1)[0]!)![1]);
    expect(size({ grinch: { teamId: 'c', targetId: 'a', stolen: 4 } })).toBeLessThan(size({}) - 2);
  });
});
