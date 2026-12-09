import { describe, expect, it } from 'vitest';
import { placeLabels } from '../src/yearLabels';

const overlap = (a: { c: number; w: number }, b: { c: number; w: number }) => Math.abs(a.c - b.c) < (a.w + b.w) / 2;

describe('placeLabels', () => {
  it('labels on the same row never overlap', () => {
    const pos = [0, 3, 4, 7, 9], w = [24, 22, 16, 22, 15];
    const spots = placeLabels(pos, w, 4);
    for (let i = 0; i < pos.length; i++) {
      for (let j = 0; j < i; j++) {
        if (spots[i].lane === spots[j].lane) expect(overlap({ c: spots[i].center, w: w[i] }, { c: spots[j].center, w: w[j] })).toBe(false);
      }
    }
  });
  it('keeps every label inside the line and over its own dot', () => {
    const pos = [0, 1, 50, 99, 100], w = [30, 20, 25, 20, 30];
    placeLabels(pos, w, 60).forEach((s, i) => {
      expect(s.center - w[i] / 2).toBeGreaterThanOrEqual(-1e-9);
      expect(s.center + w[i] / 2).toBeLessThanOrEqual(100 + 1e-9);
      expect(Math.abs(s.center - pos[i])).toBeLessThanOrEqual(w[i] / 2 + 1e-9);
    });
  });
  it('a label above the line never covers the correct year', () => {
    const pos = [0, 3, 4, 7, 9], w = [24, 22, 16, 22, 15], correct = 4;
    placeLabels(pos, w, correct).forEach((s, i) => {
      if (s.lane % 2 === 0) expect(s.center + w[i] / 2 < correct || s.center - w[i] / 2 > correct).toBe(true);
    });
  });
  it('a dot on the correct year goes below the line', () => {
    expect(placeLabels([50], [10], 50)[0].lane % 2).toBe(1);
  });
  it('a cluster around the correct year uses both sides of the line', () => {
    const spots = placeLabels([0, 3, 4, 7, 9], [24, 22, 16, 22, 15], 4);
    expect(spots.some(s => s.lane % 2 === 0)).toBe(true);
    expect(Math.max(...spots.map(s => Math.floor(s.lane / 2)))).toBeLessThanOrEqual(2);
  });
  it('spread labels stay next to the line', () => {
    for (const s of placeLabels([5, 30, 55, 80], [12, 12, 12, 12], 99)) expect(s.lane).toBe(0);
  });
});
