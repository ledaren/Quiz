import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MASCOTS } from '@julquiz/shared';
import { LiftFigure } from '../src/mascots/Lift';
import { MascotFigure } from '../src/mascots/MascotFigure';
import { QuizmasterFigure } from '../src/mascots/Quizmaster';

const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8');
const draw = (id: string) => renderToStaticMarkup(createElement(MascotFigure, { id }));
/** Klasserna som får en egen rörelse i ett skede av galan. */
const animated = (stage: string) => new Set([...css.matchAll(/([^{}]+)\{[^{}]*animation: mf-/g)]
  .flatMap(m => m[1]!.split(',')).filter(s => s.includes(`.${stage} `)).map(s => s.trim().split(/[ .]+/).pop()!));

describe('maskotfigurerna', () => {
  it.each(MASCOTS.map(m => m.id))('%s har en tecknad figur med lagfärg, entré och segergest', id => {
    const svg = draw(id);
    expect(svg).toContain(`mf-${id}`);
    expect(svg).toContain('var(--team)');
    const classes = [...svg.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1]!.split(' ')).filter(c => c !== 'mf-lid');
    expect(classes.some(c => animated('gala-lit').has(c))).toBe(true);
    expect(classes.some(c => animated('gala-cheer').has(c))).toBe(true);
    for (const [, ref] of svg.matchAll(/url\(#([\w-]+)\)/g)) expect(svg).toContain(`id="${ref}"`);
  });

  it.each(MASCOTS.map(m => m.id))('%s lyfter bucklan när laget vinner', id => {
    const svg = renderToStaticMarkup(createElement(LiftFigure, { id }));
    expect(svg).toContain('lift-cup');
    // Renen har inga armar och bär bucklan på hornen.
    expect(svg.match(/lift-arm/g)?.length ?? 0).toBe(id === 'ren' ? 0 : 2);
    for (const [, ref] of svg.matchAll(/url\(#([\w-]+)\)/g)) expect(svg).toContain(`id="${ref}"`);
  });

  it('två vinnare med delad seger får varsin buckla med egna toningar', () => {
    const svg = renderToStaticMarkup(createElement('div', null, createElement(LiftFigure, { id: 'rav' }), createElement(LiftFigure, { id: 'ren' })));
    const ids = [...svg.matchAll(/ id="([\w-]+)"/g)].map(x => x[1]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('toningarnas id:n krockar inte när alla står på podiet samtidigt', () => {
    const ids = MASCOTS.flatMap(m => [...draw(m.id).matchAll(/ id="([\w-]+)"/g)].map(x => x[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('quizmastern har entré, segergest och egna toningar, men går inte att välja som maskot', () => {
    const svg = renderToStaticMarkup(createElement(QuizmasterFigure));
    const classes = [...svg.matchAll(/class="([^"]*)"/g)].flatMap(m => m[1]!.split(' '));
    for (const c of ['mf-qboard', 'mf-qrider']) { expect(classes).toContain(c); expect(animated('gala-lit').has(c)).toBe(true); }
    expect(animated('gala-cheer').has('mf-qmic')).toBe(true);
    for (const [, ref] of svg.matchAll(/url\(#([\w-]+)\)/g)) expect(svg).toContain(`id="${ref}"`);
    expect(MASCOTS.some(m => (m.id as string) === 'quizmaster')).toBe(false);
  });

  it('en okänd maskot faller tillbaka på emojin', () => {
    expect(draw('dinosaurie')).toContain('mf-emoji');
  });
});
