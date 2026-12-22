import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MASCOTS } from '@julquiz/shared';
import { Sleigh } from '../src/components/Sleigh';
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

  const qm = (pose?: 'skate' | 'mic' | 'pen') => renderToStaticMarkup(createElement(QuizmasterFigure, { pose }));
  it('quizmastern åker, intervjuar eller rättar', () => {
    expect(qm()).toContain('mf-qboard'); expect(qm()).toContain('mf-qmic');
    expect(qm('mic')).not.toContain('mf-qboard'); expect(qm('mic')).toContain('mf-qmic');
    expect(qm('pen')).toContain('mf-qpen'); expect(qm('pen')).not.toContain('mf-qmic'); expect(qm('pen')).not.toContain('mf-qboard');
  });

  it('quizmastern lever i varje scen där han syns, inte bara i entrén', () => {
    const moves: Record<string, string[]> = {
      'rum-host': ['mf-body', 'mf-qrider', 'mf-qboard', 'mf-qwheel', 'mf-qmic', 'mf-qarm', 'mf-qmouth'],
      'rum-mic': ['mf-qrider', 'mf-qmic', 'mf-head', 'mf-qmouth'],
      'rum-judge': ['mf-head', 'mf-qarm', 'mf-qpen'],
      'rum-knitter': ['mf-head', 'mf-qarm', 'mf-qpen'],
      'rum-sleigh': ['mf-qrider', 'mf-qarm', 'mf-qmic'],
      'gala-cheer': ['mf-qrider', 'mf-qboard', 'mf-qarm', 'mf-qmouth'],
    };
    for (const [stage, parts] of Object.entries(moves)) expect([...animated(stage)], stage).toEqual(expect.arrayContaining(parts));
    // Blinkar och minspel följer med överallt, även i släden.
    expect([...animated('mf-qrider')]).toEqual(expect.arrayContaining(['mf-lid', 'mf-head', 'mf-qbrows', 'mf-qowl']));
    for (const pose of ['skate', 'mic', 'pen'] as const) for (const part of ['mf-qowl', 'mf-qbrows', 'mf-qmouth']) expect(qm(pose)).toContain(part);
  });

  const idle = 'mf-live:not(.gala-cheer)';
  it.each(MASCOTS.map(m => m.id))('%s har egna småliv medan laget väntar, inte bara när det jublar', id => {
    const svg = draw(id);
    const parts = [...animated(`${idle} .mf-${id}`)];
    expect(parts.length).toBeGreaterThanOrEqual(2);
    for (const p of parts) expect(svg, p).toMatch(new RegExp(`class="[^"]*\\b${p}\\b`));
  });

  it('lagen rör sig i otakt: ingen figur delar periodtid med en annan', () => {
    const beat = MASCOTS.map(m => css.match(new RegExp(`\\.mf-live \\.mf-${m.id} \\.mf-lid \\{ animation-duration: ([\\d.]+)s`))?.[1]);
    expect(beat).not.toContain(undefined);
    expect(new Set(beat).size).toBe(MASCOTS.length);
    const body = [...css.matchAll(/\.mf-live:not\(\.gala-cheer\) \.mf-(\w+) [^{]*\{ animation: mf-\S+ ([\d.]+)s/g)];
    const owner = new Map<string, string>();
    for (const [, id, s] of body) { expect(owner.get(s!) ?? id, `${s} s`).toBe(id); owner.set(s!, id!); }
  });

  it('figurerna blinkar även när de jublar, och står stilla vid minskad rörelse', () => {
    expect(css).toMatch(/\n\.mf-live \.mf-lid \{ animation: mf-blink /);
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .mf-live * { animation: none !important; } }');
  });

  it.each(['scene/parts.tsx', 'scene/Square.tsx', 'components/Standings.tsx', 'components/Final.tsx', 'components/Ending.tsx', 'components/TeamPresentation.tsx', 'components/PrizeCeremony.tsx'])('figurerna lever i %s', file => {
    expect(readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8')).toMatch(/className=(\{`|")[^"`]*\bmf-live\b/);
  });

  it('quizmastern kör släden i Resan, tomten på övriga ställen', () => {
    expect(renderToStaticMarkup(createElement(Sleigh))).not.toContain('mf-qrider');
    expect(renderToStaticMarkup(createElement(Sleigh))).toContain('sleigh-beard');
    const own = renderToStaticMarkup(createElement(Sleigh, { driver: 'quizmaster' }));
    expect(own).toContain('mf-qrider');
    expect(own).not.toContain('sleigh-beard');
  });

  it('alla poser och släden kan synas samtidigt utan krockande toningar', () => {
    const svg = renderToStaticMarkup(createElement('div', null,
      ...(['skate', 'mic', 'pen'] as const).map(pose => createElement(QuizmasterFigure, { key: pose, pose })),
      createElement(Sleigh), createElement(Sleigh, { driver: 'quizmaster' })));
    const ids = [...svg.matchAll(/ id="([^"]+)"/g)].map(x => x[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, ref] of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(ref);
  });

  it('en okänd maskot faller tillbaka på emojin', () => {
    expect(draw('dinosaurie')).toContain('mf-emoji');
  });
});
