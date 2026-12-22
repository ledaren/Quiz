import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { arrivals, SquareBack, SquareFront } from '../src/scene/Square';
import { colorHex } from '../src/shared-ui';
import { sceneView } from './sceneView';

const COLORS = ['lingon', 'gran', 'saffran', 'frost', 'pepparkaka'];
const lobby = (teams = 5, over: object = {}): PublicView => {
  const view = sceneView({ phase: 'lobby', roundType: undefined, ...over }, teams);
  return { ...view, teams: view.teams.map((t, i) => ({ ...t, color: COLORS[i]! })) };
};
const front = (view: PublicView, joinBase = 'https://julquiz.example') => renderToStaticMarkup(createElement(SquareFront, { view, joinBase }));
/** Teckenstorleken på elementet som innehåller texten. */
const sizeOf = (html: string, text: string) => {
  const before = html.slice(0, html.indexOf(`>${text}<`));
  return Number(/font-size:calc\(var\(--u\) \* ([\d.]+)\)/.exec(before.slice(before.lastIndexOf('<')))![1]);
};

describe('torget i julbyn', () => {
  it('skylten säger vart man går och vilken kod man skriver', () => {
    const html = front(lobby());
    for (const s of ['Testquiz', 'Skanna och var med!', '>julquiz.example<wbr/>/join<', '>TEST<']) expect(html).toContain(s);
    expect(html).not.toContain('https://');
  });
  it('utan lag väntar torget på dem', () => {
    const html = front(lobby(0));
    expect(html).toContain('Väntar på lagen…');
    expect(html).toContain('(högst 5 lag)');
  });
  it.each([1, 3, 5])('%i lag står på torget i den ordning de gick med, med lagfärgen på maskoten och runt namnet', n => {
    const view = lobby(n);
    const html = front(view);
    const places = [...html.matchAll(/<li class="rum-team[^"]*" style="([^"]*)"/g)];
    const plates = [...html.matchAll(/<b class="rum-name[^"]*" style="([^"]*)">([^<]*)<\/b>/g)];
    expect(plates.map(p => p[2])).toEqual(view.teams.map(t => t.name));
    view.teams.forEach((t, i) => {
      expect(html.split(t.name)).toHaveLength(2);
      // Vantar, halsduk och fluga hämtar färgen ur --team, och det gör ramen i theme.css också.
      expect(places[i]![1]).toContain(`--team:${colorHex(t.color)}`);
    });
    expect(html.match(/<svg class="mf /g)).toHaveLength(n);
    expect(html).not.toContain('Väntar på lagen');
  });
  it('ett lag utan maskot får ett frågetecken', () => {
    const view = lobby(2);
    const html = front({ ...view, teams: [{ ...view.teams[0]!, mascot: undefined }, view.teams[1]!] });
    expect(html.match(/>\?</g)).toHaveLength(1);
    expect(html.match(/<svg class="mf /g)).toHaveLength(1);
  });
  it('ett frånkopplat lag tonas ned', () => {
    const view = lobby(2);
    expect(front(view)).not.toContain('rum-dim');
    expect(front({ ...view, teams: [{ ...view.teams[0]!, connected: false }, view.teams[1]!] }).match(/rum-dim/g)).toHaveLength(1);
  });
  it('laddas TV:n om står alla redan på plats', () => {
    expect(arrivals(undefined, ['a', 'b'])).toEqual([]);
    // Egen kod: en omladdad sida minns inga tidigare platser.
    expect(front(lobby(5, { code: 'NYSS' }))).not.toMatch(/rum-arrives|rum-moves/);
  });
  it('bara ett nytt lag kliver in', () => {
    expect(arrivals(new Set(['a']), ['a', 'b'])).toEqual(['b']);
    expect(arrivals(new Set(), ['a'])).toEqual(['a']);
  });
  it('långa texter får mindre bokstäver', () => {
    const [title, host, name] = ['Familjens stora julquiz '.repeat(3).slice(0, 60).trim().padEnd(60, 'a'), `${'a'.repeat(32)}.example`, 'W'.repeat(24)];
    expect([title.length, `${host}/join`.length]).toEqual([60, 45]);
    const short = front(lobby(5, { quizTitle: 'Julquiz' }));
    const view = lobby(5, { quizTitle: title });
    const long = front({ ...view, teams: [{ ...view.teams[0]!, name }, ...view.teams.slice(1)] }, `https://${host}`);
    expect(sizeOf(long, title)).toBeLessThan(sizeOf(short, 'Julquiz'));
    expect(sizeOf(long, host)).toBeLessThan(sizeOf(short, 'julquiz.example'));
    expect(sizeOf(long, name)).toBeLessThan(sizeOf(short, 'Tomtarna'));
  });
  it('en adress med IP-nummer ryms på en rad', () => {
    const host = '192.168.100.123:3000';
    // Siffror är ungefär halva teckenstorleken breda och skylten har 22 u för texten.
    expect(sizeOf(front(lobby(), `http://${host}`), host) * `${host}/join`.length * .5).toBeLessThanOrEqual(22);
  });
  it('en rumskod med breda bokstäver ryms också på skylten', () => {
    expect(sizeOf(front(lobby(1, { code: 'MWMW' })), 'MWMW')).toBeLessThan(sizeOf(front(lobby(1, { code: 'GRAN' })), 'GRAN'));
  });
  // Bredder i em för Rammetto One, mätta i webbläsaren. Skylten har 22,5 u för koden och bokstäverna har .04 em emellan.
  it.each([
    ['AAAA', 4 * 1.039], ['QAAA', .984 + 3 * 1.039], ['AAAK', 3 * 1.039 + .955], ['AKQA', 2 * 1.039 + .955 + .984],
    ['MWMW', 2 * (1.104 + 1.301)], ['WWWW', 4 * 1.301],
  ] as const)('den breda rumskoden %s slutar innanför skyltens marginal', (code, em) => {
    expect(sizeOf(front(lobby(1, { code })), code) * (em + 4 * .04)).toBeLessThanOrEqual(22.5);
  });
  it('en vanlig rumskod behåller sin storlek', () => {
    for (const code of ['GRAN', 'TEST', 'BDHP']) expect(sizeOf(front(lobby(1, { code })), code)).toBeGreaterThanOrEqual(5.7);
  });
  it('ett långt lagnamn på flera ord får två rader i stället för pyttesmå bokstäver', () => {
    const view = lobby();
    const name = 'Farmors goda pepparkakor';
    expect(sizeOf(front({ ...view, teams: [{ ...view.teams[0]!, name }, ...view.teams.slice(1)] }), name)).toBeGreaterThanOrEqual(1.5);
  });
  it('byn är bara bakgrund för skärmläsaren', () => {
    const html = renderToStaticMarkup(createElement(SquareBack));
    expect(html).toMatch(/^<div[^>]*aria-hidden="true"/);
    expect(html.match(/rum-cottage/g)).toHaveLength(4);
  });
});
