import { describe, expect, it } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { guessLine, rightSlot, slotLabel, slotLetter } from '../src/timeline';
import { placementLine } from '../src/rounds/Timeline';

const view = (line: number[], year: number, placements: Record<string, number>, winners: string[] = []) =>
  ({ phase: 'revealed', timelines: { a: line, b: line }, reveal: { year, placements, winners } }) as unknown as PublicView;

describe('tidslinjens luckor', () => {
  it('bokstäver och år', () => {
    expect([0, 1, 2].map(i => `${slotLetter(i)} ${slotLabel([1968, 1984], i)}`)).toEqual(['A Före 1968', 'B 1968 – 1984', 'C Efter 1984']);
    expect(slotLabel([1984, 1984], 1)).toBe('1984');
  });
  it('vid facit räknas luckorna på linjen som lagen gissade på, utan låtens eget år', () => {
    expect(guessLine(view([1968, 1982, 1984], 1982, {}))).toEqual([1968, 1984]);
    expect(guessLine(view([1984, 1984], 1984, {}))).toEqual([1984]);
    expect(guessLine({ ...view([1968, 1984], 1984, {}), phase: 'answering' })).toEqual([1968, 1984]);
  });
  it('rätt lucka', () => {
    expect([1950, 1975, 2000].map(y => rightSlot([1968, 1984], y))).toEqual([0, 1, 2]);
  });
  it('mobilens rad säger vad laget valde och vad som var rätt', () => {
    const v = view([1968, 1982, 1984], 1982, { a: 1, b: 2 }, ['a']);
    expect(placementLine(v, 'a')).toBe('Ni valde B: 1968 – 1984. Rätt plats!');
    expect(placementLine(v, 'b')).toBe('Ni valde C: Efter 1984. Rätt var B.');
    expect(placementLine(v, 'c')).toBe('Ni valde ingen lucka.');
  });
});
