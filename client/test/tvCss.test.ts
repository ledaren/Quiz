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
  it('släden och ljusslingan har inga filter: de animeras hela tiden och ritades om i varje bildruta', () => {
    const heavy = rules.filter(r => /sleigh|deer|garland-bulb/.test(r.sel) && /filter:/.test(r.body)).map(r => r.sel);
    expect(heavy).toEqual([]);
  });
  it('buzz-skenet gör inte scenen bredare: då krymps facit till hälften', () => {
    const body = rules.filter(r => r.sel === '.buzz-flash').map(r => r.body).join(';');
    expect(body).toMatch(/inset:\s*0;/);
    expect(body).toMatch(/border-image:/);
  });
});
