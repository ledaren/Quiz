import { expect, it } from 'vitest';
import { moveFrom, type Memory } from '../src/scene/motion';
import { groupSpots, spaceOut, teamXs } from '../src/scene/place';

it('fem lag står på skissens platser, färre lag står jämnt runt mitten', () => {
  expect(teamXs(5)).toEqual([12, 31, 50, 69, 88]);
  for (const n of [1, 2, 3, 4]) { const xs = teamXs(n); expect(xs).toHaveLength(n); expect((xs[0]! + xs[n - 1]!) / 2).toBe(50); }
});
it('spaceOut håller ordning, avstånd och kanter', () => {
  expect(spaceOut([20, 60], 14, 8, 92)).toEqual([20, 60]);            // rymligt: ingen flyttas
  const same = spaceOut([90, 90, 90, 90, 90], 14, 8, 92);             // fem på samma år, längst ut
  same.slice(1).forEach((x, i) => expect(x - same[i]!).toBeGreaterThanOrEqual(13.99));
  expect(same[0]!).toBeGreaterThanOrEqual(8); expect(same[4]!).toBeLessThanOrEqual(92);
  expect(spaceOut([50, 50], 14, 8, 92)).toEqual([43, 57]);
});
it('spaceOut svarar i lagens ordning och minskar avståndet när alla inte ryms', () => {
  const xs = spaceOut([60, 20], 14, 8, 92);
  expect(xs).toEqual([60, 20]);
  expect(spaceOut([1, 1, 1], 60, 0, 100)).toEqual([0, 50, 100]);
});
it('fem lag på samma ställe står i två rader utan att täcka varandra', () => {
  const s = groupSpots(50, 5, 19, 10.5);
  expect(s.filter(p => p.rise === 0)).toHaveLength(3);
  expect(s.filter(p => p.rise > 0)).toHaveLength(2);
  for (const a of s) for (const b of s) if (a !== b) expect(Math.abs(a.x - b.x) >= a.size * .95 || Math.abs(a.rise - b.rise) >= a.size).toBe(true);
  expect(Math.min(...s.map(p => p.x - p.size / 2))).toBeGreaterThanOrEqual(50 - 9.5 - .01);
  expect(groupSpots(30, 1, 19, 10.5)).toEqual([{ x: 30, rise: 0, size: 10.5 }]);
});

const at = (x: number) => ({ x, bottom: 4, size: 13 });
it('flyttar bara framåt: omladdad sida och ångra ställer figuren rätt direkt', () => {
  const mem: Memory = new Map();
  expect(moveFrom(mem, 'r1i1-a', 2, at(50))).toBeUndefined();     // omladdad mitt i låten
  expect(moveFrom(mem, 'r1i1-a', 3, at(80))).toMatchObject(at(50)); // nästa steg: rör sig därifrån
  expect(moveFrom(mem, 'r1i1-a', 3, at(80))).toBeUndefined();     // samma steg ritas om
  expect(moveFrom(mem, 'r1i1-a', 2, at(50))).toBeUndefined();     // ångra
  expect(moveFrom(mem, 'r1i1-a', 3, at(80))).toMatchObject(at(50)); // och framåt igen
  expect(moveFrom(mem, 'r1i2-a', 0, at(20))).toBeUndefined();     // ny låt
});
it('varannan flytt är märkt, så att figuren glider även när den flyttar sig flera steg i rad', () => {
  const mem: Memory = new Map();
  const marks = [10, 20, 30, 30, 40].map((x, step) => moveFrom(mem, 'r1i1-a', step, at(x))).map(from => from && !!from.again);
  expect(marks).toEqual([undefined, false, true, undefined, false]);
});
