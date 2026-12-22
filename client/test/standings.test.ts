import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StandingRow, Standings as Data } from '@julquiz/shared';
import { Standings } from '../src/components/Standings';
import { podiumColumns } from '../src/podium';
import { colorHex } from '../src/shared-ui';
import { sceneView } from './sceneView';

const COLORS = ['lingon', 'gran', 'saffran', 'frost', 'pepparkaka'];
/** Lagen med de här platserna. Femte laget har ett 24 tecken långt namn. */
const rows = (places: number[]): StandingRow[] =>
  sceneView({}, places.length).teams.map((t, i) => ({ id: t.id, name: t.name, color: COLORS[i]!, mascot: t.mascot, score: 40 - 7 * places[i]!, place: places[i]! }));
const columns = (places: number[]) => podiumColumns(rows(places)).map(c => c.team.place).join(' ');
const data = (places: number[], over: Partial<Data> = {}) => ({ teams: rows(places), final: false, ...over }) as Data;
const show = (d: Data, over: object = {}) =>
  renderToStaticMarkup(createElement(Standings, { data: d, view: sceneView({ phase: 'revealed', itemNo: 2, ...over }, d.teams.length) }));
/** Som när uppspelningen är klar: med minskad rörelse visas allt direkt. */
const calm = () => vi.stubGlobal('matchMedia', () => ({ matches: true }));
afterEach(() => vi.unstubAllGlobals());

describe('pallarnas ordning', () => {
  it('ettan står i mitten med tvåan till vänster och trean till höger, resten ytterst', () => {
    expect(columns([1, 2])).toBe('2 1');
    expect(columns([3, 1, 2])).toBe('2 1 3');
    expect(columns([4, 3, 2, 1])).toBe('2 1 3 4');
    expect(columns([5, 4, 3, 2, 1])).toBe('4 2 1 3 5');
  });
  it('lag på samma plats står bredvid varandra', () => {
    expect(columns([1, 1, 3, 4, 5])).toBe('4 3 1 1 5');
    expect(columns([1, 1, 1, 1, 1])).toBe('1 1 1 1 1');
    expect(podiumColumns([])).toEqual([]);
  });
  it('avslöjas nerifrån, och lag på samma pallplats samtidigt', () => {
    const at = (places: number[]) => Object.fromEntries(podiumColumns(rows(places)).map(c => [c.team.id, c.at]));
    expect(at([1, 2, 3, 4, 5])).toEqual({ e: 1, d: 2, c: 3, b: 4, a: 5 });
    expect(at([1, 1, 3, 4, 5])).toEqual({ e: 1, d: 2, c: 3, a: 4, b: 4 });
  });
});

describe('lagens kort i pausen', () => {
  const powerups = { a: { joker: 1, fifty: 1 }, b: { joker: 0, fifty: 1 }, c: { joker: 0, fifty: 0 } };
  const count = (html: string, kind: string) => html.split(`spelkort-${kind}"`).length - 1;
  it('varje pall visar korten laget har kvar', () => {
    calm();
    const html = show(data([1, 2, 3]), { powerups, cardRoundsLeft: 2 });
    expect(count(html, 'joker')).toBe(1);
    expect(count(html, 'fifty')).toBe(2);
    expect(html).toContain('aria-label="Kvar: joker och 50/50"');
    expect(html).toContain('aria-label="Kvar: 50/50"');
  });
  it('inte när korten inte längre går att använda: före finalen och i slutställningen', () => {
    calm();
    expect(show(data([1, 2, 3]), { powerups, cardRoundsLeft: 0 })).not.toContain('spelkort');
    expect(show(data([1, 2, 3], { final: true }), { powerups, cardRoundsLeft: 2 })).not.toContain('spelkort');
  });
});

describe('pausen på torget', () => {
  it('varje lag står på sin pall med maskot, lagfärg, namn och poäng', () => {
    calm();
    const d = data([2, 1, 3, 5, 4]);
    const html = show(d);
    expect(html.match(/<svg class="mf /g)).toHaveLength(5);
    for (const t of d.teams) {
      const own = html.split('data-team="').find(s => s.startsWith(`${t.id}"`))!;
      expect(own).toContain(`--team:${colorHex(t.color)}`);
      for (const s of [t.name, `aria-label="Plats ${t.place}"`, `>${t.score}<`]) expect(own).toContain(s);
    }
  });
  it('innan ett lag avslöjas syns inga poäng', () => {
    const d = data([1, 2, 3]);
    const html = show(d);
    for (const t of d.teams) expect(html).not.toContain(`>${t.score}<`);
    expect(html.match(/<li class="pall [^>]*aria-hidden="true"/g)).toHaveLength(3);
  });
  it('pilarna visar vem som klättrat och fallit sedan förra pausen, men inte i slutställningen', () => {
    calm();
    const d = data([1, 2, 3]);
    d.teams[0]!.prevPlace = 2; d.teams[1]!.prevPlace = 1; d.teams[2]!.prevPlace = 3;
    const html = show(d);
    expect(html.match(/Upp från plats 2/g)).toHaveLength(1);
    expect(html.match(/Ner från plats 1/g)).toHaveLength(1);
    expect(show({ ...d, final: true })).not.toContain('från plats');
  });
  it('rubriken säger var i kvällen vi är och vad som kommer', () => {
    expect(show(data([1, 2], { nextRoundTitle: 'Filmrundan' }))).toContain('Ställning efter runda 1 av 3');
    expect(show(data([1, 2], { nextRoundTitle: 'Filmrundan' }))).toContain('Nästa: Filmrundan');
    expect(show(data([1, 2]), { itemNo: 1 })).toContain('mitt i runda 1 av 3');
  });
  it('slutställningen gratulerar vinnaren och visar finalens insatser', () => {
    calm();
    const d = data([1, 2, 3], { final: true });
    d.teams[0]!.wager = 5;
    const html = show(d);
    for (const s of ['Slutställning', 'Grattis, Tomtarna!', 'satsade 5', 'confetti']) expect(html).toContain(s);
    expect(html).not.toContain('Nästa:');
  });
});
