import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../src/theme.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m => ({ sel: m[1]!.trim(), body: m[2]! }));

describe('TV-sidans ram', () => {
  it('täcker alltid hela skärmen utan dvh, som äldre TV-webbläsare inte förstår', () => {
    const own = rules.filter(r => r.sel.split(',').some(s => s.trim() === '.screen')).map(r => r.body).join(';');
    expect(own).toMatch(/position:\s*fixed/);
    expect(own).not.toMatch(/position:\s*relative/);
    expect(own).not.toMatch(/dvh/);
  });
  it('figurerna och ljusslingan har inga filter: de rör sig och ritades om i varje bildruta', () => {
    const moving = /\.mf\b|\.rum-|\.gala|sleigh|deer|santa|gnome|garland-bulb|grinch-(sneak|scene-figure|arm|hand|fur|hat|head|sack|squash|grin\b|lid|wink|brow|thigh|shin)/;
    const heavy = rules.filter(r => moving.test(r.sel) && /filter:(?!\s*none)/.test(r.body)).map(r => r.sel);
    expect(heavy).toEqual([]);
  });
  it('figurernas rörelser ändrar bara transform och opacity, som TV:n klarar utan att rita om', () => {
    const frames = [...css.matchAll(/@keyframes ((?:mf-|rum-|gala-|deer|sleigh|santa|grinch-(?:thigh|shin|head|hat|sack|fur|arm|squash|look|lid|wink|brow|grin|hand|reach|yank|squeeze|tiptoe|rise))[\w-]*)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)];
    expect(frames.length).toBeGreaterThan(20);
    const props = frames.flatMap(([, name, body]) => [...body!.matchAll(/([\w-]+):/g)].map(m => `${name}: ${m[1]}`));
    expect(props.filter(p => !/: (transform|opacity|animation-timing-function)$/.test(p))).toEqual([]);
  });
  it('minskad rörelse visar lagpresentationens steg färdigt: inget blir kvar osynligt och blixten ligger inte kvar', () => {
    const block = [...css.matchAll(/@media \(prefers-reduced-motion: reduce\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].find(m => m[1]!.includes('.gala, .gala *'))!;
    const calm = (sel: string) => [...block[1]!.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(m => m[1]!.split(',').some(s => s.trim() === sel)).map(m => m[2]).join(';');
    for (const sel of ['.gala-host.gala-cheer .gala-kicker', '.gala-host.gala-cheer .gala-name', '.gala-cheer .gala-motto']) expect(calm(sel), sel).toMatch(/opacity:\s*1/);
    for (const sel of ['.gala-flash', '.gala-thump', '.gala-fire']) expect(calm(sel), sel).toMatch(/display:\s*none/);
    // Lika hög specificitet som grundreglerna: blocket måste komma efter dem.
    expect(block.index).toBeGreaterThan(css.indexOf('.gala .gala-motto'));
  });
  it('en rundas mått på raden om Grinchen gäller bara den rundan', () => {
    const own = rules.map(r => r.sel).filter(s => s.endsWith('.rb-loot') && s.startsWith('.rum-') && s !== '.rum-pill .rb-loot');
    expect(own.length).toBeGreaterThan(1);
    expect(own.filter(s => !/^\.rum-(intro|nearYear|film|lyrics|questions|snippet|timeline|thread|journey) /.test(s))).toEqual([]);
  });
  it('en ny flytt byter till en likadan animation med eget namn, annars startar den inte om', () => {
    const frame = (name: string) => css.match(new RegExp(`@keyframes ${name}\\s*\\{((?:[^{}]*\\{[^{}]*\\})*)`))?.[1];
    expect(frame('rum-move-again')).toBe(frame('rum-move'));
    expect(rules.find(r => r.sel === '.rum .rum-moves.rum-again')?.body).toContain('animation-name: rum-move-again');
  });
  it('ett långt ord i lagnamnet trycker inte ut quizmasterns laglista', () => {
    // break-word räcker inte: det minskar inte ordets minsta bredd, så rutnätet blir ändå lika brett som ordet.
    expect(rules.find(r => r.sel === '.team-list .team-name')?.body).toMatch(/overflow-wrap:\s*anywhere/);
  });
  it('ett långt ord i lagnamnet trycker inte ut sidhuvudet på lagets mobil', () => {
    const body = rules.filter(r => r.sel === '.team-bar .team-name').map(r => r.body).join(';');
    expect(body).toMatch(/overflow-wrap:\s*anywhere/);
    expect(body).toMatch(/min-width:\s*0/);
  });
  it('i väntrummet far snön och släden framför byn men bakom skylten och lagen', () => {
    const z = (sel: string) => Number(/z-index:\s*(\d+)/.exec(rules.filter(r => r.sel === sel).map(r => r.body).join(';'))![1]);
    // Lika z-index avgörs av ordningen i sidan: byn, snön, ljusslingan, skylten.
    expect(z('.rum.rum-square-back')).toBeLessThanOrEqual(z('.festive'));
    expect(z('.rum.rum-square-front')).toBeGreaterThanOrEqual(z('.garland'));
  });
  it('varje animation har sina keyframes', () => {
    const defined = new Set([...css.matchAll(/@keyframes ([\w-]+)/g)].map(m => m[1]));
    const used = rules.flatMap(r => [...r.body.matchAll(/animation(?:-name)?:([^;]*)/g)].flatMap(m => [...m[1]!.matchAll(/(?:mf|rum|gala|grinch|santa|deer|sleigh)-[\w-]+/g)].map(n => n[0])));
    expect(used.filter(n => !defined.has(n))).toEqual([]);
  });
  it.each([
    ['intro', '#b02a3c #4f1220 #190a10'], ['nearYear', '#5ea3d0 #1c4f80 #0a1833'], ['film', '#7a3aa0 #321650 #110818'],
    ['lyrics', '#c9781f #5b2d2c #16132e'], ['questions', '#3fa068 #145038 #081d17'], ['snippet', '#3aa7a6 #14525f #081c2a'],
    ['timeline', '#c98a24 #543612 #1a110a'], ['thread', '#c23a3f #5f1622 #1e080e'], ['journey', '#4f8fc0 #1d3f6b #0b1530'],
  ])('varje runda har sin egen bakgrund: %s', (type, colors) => {
    const body = rules.filter(r => r.sel === `.rum-bg-${type}`).map(r => r.body).join(';');
    for (const c of colors.split(' ')) expect(body).toContain(c);
  });
});
