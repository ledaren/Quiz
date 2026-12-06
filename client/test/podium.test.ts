import { describe, it, expect } from 'vitest';
import type { StandingRow } from '@julquiz/shared';
import { labelLanes, podium, winnersText } from '../src/podium';

const row = (name: string, place: number): StandingRow => ({ id: name, name, color: 'lingon', score: 10 - place, place });

describe('podium', () => {
  it('podium groups ties', () => {
    const [a, b, c, d] = [row('A', 1), row('B', 1), row('C', 3), row('D', 4)];
    expect(podium([a, b, c, d])).toEqual({ steps: [{ place: 1, teams: [a, b] }, { place: 3, teams: [c] }], rest: [d] });
  });
  it('podium with two teams', () => {
    const [a, b] = [row('A', 1), row('B', 2)];
    expect(podium([a, b])).toEqual({ steps: [{ place: 1, teams: [a] }, { place: 2, teams: [b] }], rest: [] });
  });
});

describe('winnersText', () => {
  it('names every winner', () => {
    expect(winnersText([row('Tomtarna', 1), row('Renarna', 2)])).toBe('Tomtarna');
    expect(winnersText([row('Tomtarna', 1), row('Renarna', 1), row('X', 3)])).toBe('Tomtarna och Renarna');
    expect(winnersText([row('A', 1), row('B', 1), row('C', 1)])).toBe('A, B och C');
  });
});

describe('labelLanes', () => {
  it('close dots never share a lane', () => {
    const l = labelLanes([10, 12, 50], 80);
    expect(l).toHaveLength(3);
    expect(l[0]).not.toBe(l[1]);
  });
  it('a dot next to the correct year leaves lane 0 to the bar', () => {
    expect(labelLanes([50], 51)[0]).not.toBe(0);
  });
  it('dots next to the correct year all go below the line', () => {
    for (const lane of labelLanes([49, 50, 51], 50)) expect(lane % 2).toBe(1);
  });
  it('spread dots stay close to the line', () => {
    for (const lane of labelLanes([5, 30, 55, 80], 99)) expect(lane).toBeLessThanOrEqual(1);
  });
  it('many close dots get distinct lanes', () => {
    expect(new Set(labelLanes([40, 42, 44, 46, 48], 10)).size).toBe(5);
  });
});

describe('labelLanes with label widths', () => {
  it('long labels further apart than gap still get their own lanes', () => {
    // 1960, 1969, 1978 på 1950–2025: 12 % isär, men etiketterna är ~20 % breda.
    const pos = [13, 25, 37], w = [20, 18, 23];
    const l = labelLanes(pos, 49, 9, w);
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < i; j++) if (l[i] === l[j]) expect(Math.abs(pos[i] - pos[j])).toBeGreaterThanOrEqual((w[i] + w[j]) / 2);
    }
    expect(l[0]).not.toBe(l[1]);
  });
  it('short labels far apart share the line', () => {
    expect(labelLanes([10, 50, 90], 0.1, 9, [10, 10, 10]).every(x => x <= 1)).toBe(true);
  });
});
