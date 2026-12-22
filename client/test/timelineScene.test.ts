import { describe, expect, it } from 'vitest';
import { TimelineScene } from '../src/scene/TimelineScene';
import { slotXs } from '../src/scene/place';
import { draw, pills, sceneView } from './sceneView';

const reveal = { title: 'Testlåten', artist: 'Testkören', year: 1987, winners: ['a'], answers: {}, points: { a: 3 }, placements: { a: 1, b: 0, c: 2, d: 1 } };
const timelines = (years: number[]) => Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map(id => [id, years]));
const view = (over: object) => sceneView({ roundType: 'timeline', timelines: timelines([1975, 1994]), ...over } as never);
const facit = (over: object = {}) => view({ phase: 'revealed', timelines: timelines([1975, 1987, 1994]), reveal: { ...reveal, ...over } });
const strokes = (html: string) => html.match(/class="rum-stroke"/g) ?? [];

describe('Tidslinjen', () => {
  it('luckorna ligger där ljusslingan ritar dem', () => {
    const xs = slotXs(3);
    expect(xs).toHaveLength(4);
    expect((xs[0]! + xs[3]!) / 2).toBeCloseTo(50);
    expect(xs[1]! - xs[0]!).toBeCloseTo(1.25 * 14);
    expect(slotXs(8, 2)).toHaveLength(9);
  });
  it('medan låten går syns linjen och bara att laget har valt', () => {
    const html = draw(TimelineScene, view({ phase: 'answering', answeredTeamIds: ['a'], myPlacement: 1 }));
    for (const s of ['1975', '1994', 'Var hör låten hemma?', 'Har valt ✓', 'Väljer …']) expect(html).toContain(s);
    expect(strokes(html)).toHaveLength(0);
    expect(pills(html)).toEqual([]);
  });
  it('trumvirveln visar var lagen gissade men inte året', () => {
    const html = draw(TimelineScene, facit(), true);
    expect(html).toContain('Så gissade lagen');
    for (const s of ['1987', 'Testlåten', 'Testkören', 'rb-pill', '✓', '✗', 'lamp-new', 'gala-cheer', 'rum-shine']) expect(html).not.toContain(s);
    expect(strokes(html)).toHaveLength(4);
  });
  it('fem lag i samma lucka får varsin plats och ett streck', () => {
    for (const slot of [0, 2]) {
      const html = draw(TimelineScene, facit({ placements: { a: slot, b: slot, c: slot, d: slot, e: slot } }));
      expect(strokes(html)).toHaveLength(5);
      expect(pills(html)).toHaveLength(5);
      expect(new Set([...html.matchAll(/<line x1="([^"]+)"/g)].map(m => m[1])).size).toBe(5);
    }
  });
  it('facit tänder lampan och lag utan svar har också piller', () => {
    const html = draw(TimelineScene, facit());
    for (const s of ['lamp-new', '1987', 'Testlåten, Testkören', 'Inget svar', '✓', '✗']) expect(html).toContain(s);
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
  });
  it('laget som Grinchen tog från blir mindre, så att raden om stölden ryms under slingan', () => {
    const y1 = (html: string) => Number(html.match(/y1="([^"]+)"/)![1]);
    const plain = facit({ placements: { a: 0 } });
    const robbed = { ...plain, reveal: { ...plain.reveal!, grinch: { teamId: 'c', targetId: 'a', stolen: 0 } } };
    expect(y1(draw(TimelineScene, robbed))).toBeGreaterThan(y1(draw(TimelineScene, plain)) + 3);
  });
});
