import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MASCOTS } from '@julquiz/shared';
import { MascotFigure } from '../src/mascots/MascotFigure';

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

  it('toningarnas id:n krockar inte när alla står på podiet samtidigt', () => {
    const ids = MASCOTS.flatMap(m => [...draw(m.id).matchAll(/ id="([\w-]+)"/g)].map(x => x[1]));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('en okänd maskot faller tillbaka på emojin', () => {
    expect(draw('dinosaurie')).toContain('mf-emoji');
  });
});
