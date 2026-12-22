import { describe, expect, it } from 'vitest';
import { secs } from '../src/rounds/Snippet';
import { stairs } from '../src/scene/place';
import { SnippetScene } from '../src/scene/SnippetScene';
import { draw, pills, sceneView } from './sceneView';

const base = { roundType: 'snippet', roundTitle: 'Steg-intro', snippetSteps: [1000, 3000, 6000, 12000], cluePoints: [3, 2, 1, 1], clueCount: 4, clueStep: 0, cluePointsNow: 3, clueGuessedTeamIds: [], clueGuessSteps: {} };
const playing = (over: object = {}) => sceneView({ ...base, ...over });
const guess = (step: number, verdict: string, text: string) => ({ step, verdict, text });
const facit = (clueGuesses: object, over: object = {}) => sceneView({
  ...base, phase: 'revealed', clueStep: 3, clueGuessSteps: Object.fromEntries(Object.entries(clueGuesses).map(([t, g]) => [t, g.step])),
  reveal: { title: 'Testlåten', artist: 'Testkören', year: 1987, winners: [], answers: {}, points: { a: 3 }, clueGuesses }, ...over,
});
/** Var ett lag står, i u från vänster och från botten. */
const place = (html: string, name: string) => {
  const at = html.lastIndexOf('class="rum-team', html.indexOf(`>${name}</b>`));
  const [, left, bottom, width] = /left:calc\(var\(--u\) \* ([-\d.]+)\);bottom:calc\(var\(--u\) \* ([-\d.]+)\);width:calc\(var\(--u\) \* ([-\d.]+)\)/.exec(html.slice(at))!;
  return { x: +left! + +width! / 2, bottom: +bottom! };
};

describe('trappan', () => {
  it('har ett steg per klipp och går nedåt', () => {
    expect(stairs(4).map(s => s.height)).toEqual([19, 15, 11, 7]);
    for (const n of [2, 3, 4, 5, 6]) {
      const s = stairs(n);
      expect(s).toHaveLength(n);
      expect(s[0]!.x - s[0]!.width / 2).toBeCloseTo(3);
      expect(s[n - 1]!.x + s[n - 1]!.width / 2).toBeCloseTo(97);
      expect([s[0]!.height, s[n - 1]!.height]).toEqual([19, 7]);
    }
  });
  it('trappan blir bredare där många står, så att alla får plats bredvid varandra', () => {
    for (const n of [2, 3, 4, 5, 6]) for (let on = 0; on < n; on++) for (const count of [1, 2, 3, 4, 5]) {
      const crowd = Array.from({ length: n }, (_, i) => (i === on ? count : 0));
      const s = stairs(n, crowd, 11);
      expect(s[on]!.width / count).toBeGreaterThanOrEqual(9.7);
      s.forEach((step, i) => {
        expect(step.width).toBeGreaterThanOrEqual(8.99);
        const before = s[i - 1];
        expect(step.x - step.width / 2).toBeCloseTo(before ? before.x + before.width / 2 : 3);
      });
      expect(s[n - 1]!.x + s[n - 1]!.width / 2).toBeCloseTo(97);
    }
  });
  it('stegen är lika breda så länge alla får plats ändå', () => {
    expect(stairs(4, [1, 2, 1, 1], 9.4).map(s => s.width)).toEqual([23.5, 23.5, 23.5, 23.5]);
  });
});

describe('Steg-intro på TV:n', () => {
  it('varje steg visar längd och poäng, och klippet som spelas står i rubriken', () => {
    const html = draw(SnippetScene, playing());
    for (const ms of base.snippetSteps) expect(html).toContain(`>${secs(ms)}<`);
    expect([...html.matchAll(/class="rum-step[^"]*"[^>]*><b>(\d) p/g)].map(m => m[1])).toEqual(['3', '2', '1', '1']);
    for (const s of ['Vilken låt är det?', 'Klippet är 1 sekund, värt 3 p']) expect(html).toContain(s);
  });
  it('laget som gissat står låst på sitt steg och de andra har gått vidare', () => {
    const html = draw(SnippetScene, playing({ clueStep: 2, cluePointsNow: 1, clueGuessSteps: { a: 0 } }));
    expect(html.match(/Låst/g)).toHaveLength(1);
    expect(html).toContain('Klippet är 6 sekunder, värt 1 p');
    const steps = stairs(4, [1, 0, 4, 0], 9.4);
    expect(place(html, 'Tomtarna').x).toBeCloseTo(steps[0]!.x);
    expect(place(html, 'Tomtarna').bottom).toBe(19);
    expect(Math.abs(place(html, 'Granbarren').x - steps[2]!.x)).toBeLessThan(steps[2]!.width / 2);
    expect(place(html, 'Granbarren').bottom).toBe(11);
  });
  it('fem lag på samma steg syns alla', () => {
    const all = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map(t => [t, guess(1, t === 'a' ? 'right' : 'wrong', `Gissning ${t}`)]));
    const html = draw(SnippetScene, facit(all));
    expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
    for (const s of ['Gissning b', 'Gissning e', 'Testlåten', 'Testkören, 1987']) expect(html).toContain(s);
  });
  it('trumvirveln avslöjar inget', () => {
    const html = draw(SnippetScene, facit({ a: guess(0, 'right', 'Testlåten'), b: guess(1, 'wrong', 'Annan låt') }), true);
    for (const s of ['Testlåten', 'Annan låt', 'rb-pill', '✗', 'gala-cheer', 'Inget svar']) expect(html).not.toContain(s);
  });
  it('laget som aldrig gissat står på sista steget, även om facit kom tidigare', () => {
    const html = draw(SnippetScene, facit({ a: guess(0, 'right', 'Testlåten') }, { clueStep: 1 }));
    expect(html.match(/Inget svar/g)).toHaveLength(4);
    expect(place(html, 'Granbarren').bottom).toBe(7);
  });
  it('en mycket lång gissning kortas av så att den inte växer över rubriken', () => {
    const html = draw(SnippetScene, facit({ a: guess(0, 'wrong', 'Lång '.repeat(24)) }));
    expect(html.match(/Lång /g)!.length).toBeLessThan(14);
    expect(html).toContain('…');
  });
  it('laget som Grinchen tog av får bredare plats på ett trångt steg, så att hans rad får rum', () => {
    const all = Object.fromEntries(['a', 'b', 'c', 'd', 'e'].map(t => [t, guess(0, 'right', 'Testlåten')]));
    const view = facit(all);
    const html = draw(SnippetScene, { ...view, reveal: { ...view.reveal!, grinch: { teamId: 'e', targetId: 'a', stolen: 3 } } } as typeof view);
    const [a, b, c, d] = ['Tomtarna', 'Granbarren', 'Pepparkakorna', 'Snöflingorna'].map(n => place(html, n).x);
    const row = html.match(/--loot:calc\(var\(--u\) \* ([\d.]+)\)/)!;
    expect(Number(row[1])).toBeGreaterThan(14);
    expect(a! - Number(row[1]) / 2).toBeGreaterThanOrEqual(3);
    expect(b! - a!).toBeGreaterThan(1.25 * (d! - c!));
  });
});
