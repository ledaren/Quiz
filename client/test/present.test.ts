import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { presentationStep, type HostView, type PresentationStep, type PublicView, type Team } from '@julquiz/shared';
import { PresentButtons, PresentPanel } from '../src/components/PresentPanel';
import { isOurTurn } from '../src/gala';
import { BuildUpScene, stompText } from '../src/components/BuildUp';
import { primaryStep, startPress } from '../src/pages/Host';

const TEAMS = [
  { id: 'a', name: 'Tomtarna', color: 'lingon', mascot: 'tomte' },
  { id: 'b', name: 'Granbarren', color: 'gran', mascot: 'gran', motto: 'Vi barrar aldrig!' },
  { id: 'c', name: 'Rävspelet', color: 'saffran', mascot: 'rav' },
] as unknown as Team[];

const lobby = (show?: string, teams = TEAMS) =>
  ({ phase: 'lobby', teams, ...(show ? { present: { show, at: 0 } } : {}) }) as unknown as HostView;

const draw = (show: string) => renderToStaticMarkup(createElement(PresentPanel, { teams: TEAMS, show }));
const drawButtons = (show: string, locked = false) =>
  renderToStaticMarkup(createElement(PresentButtons, { teams: TEAMS, show, locked, onShow: () => {}, onSkip: () => {} }));
const buttons = (html: string) => [...html.matchAll(/<button\b([^>]*)>(.*?)<\/button>/g)].map(m => ({ attrs: m[1]!, label: m[2]! }));
const labels = (show: string) => buttons(drawButtons(show)).map(b => b.label);

describe('quizmasterns presentation i mobilen', () => {
  it('stora knappen säger vad som händer', () => {
    const present = (label: string, show: string) => ({ label, action: { type: 'present', show } });
    const start = { label: 'Starta runda 1', action: { type: 'startRound' } };
    expect(primaryStep(lobby(undefined, []))).toEqual(start);
    expect(primaryStep(lobby())).toEqual(present('Presentera lagen', 'host'));
    expect(primaryStep(lobby('host'))).toEqual(present('Nästa: Tomtarna', 'a'));
    expect(primaryStep(lobby('a'))).toEqual(present('Nästa: Granbarren', 'b'));
    expect(primaryStep(lobby('c'))).toEqual(present('Visa alla lag', 'lineup'));
    expect(primaryStep(lobby('lineup'))).toEqual(start);
  });

  it('under uppladdningen hoppar stora knappen till smällen', () => {
    expect(primaryStep(lobby('host'), undefined, false, true)).toEqual({ label: 'Hoppa till smällen', action: { type: 'presentHit' }, quiet: true });
  });

  it('panelen visar vem som är framme', () => {
    const html = draw('b');
    expect(html).toContain('På TV:n nu');
    expect(html).toMatch(/class="present-name">Granbarren</);
    expect(html).toContain('”Vi barrar aldrig!”');
    expect(html).toContain('mf-gran');
    expect(html.match(/aria-current="step"/g)).toHaveLength(1);
    expect(html).toMatch(/<li aria-current="step">Granbarren/);
  });

  it('entrén och alla lag har egna rader', () => {
    expect(draw('host')).toContain('Du kör in när låten smäller på');
    expect(renderToStaticMarkup(createElement(PresentPanel, { teams: TEAMS, show: 'host', landed: true }))).toContain('Du är på scenen');
    expect(draw('host')).toContain('Du står kvar på TV:n tills du trycker.');
    expect(draw('lineup')).toContain('Alla lag tillsammans');
    expect(draw('lineup')).not.toContain('tills du trycker');
    for (const show of ['host', 'lineup']) expect(draw(show)).not.toContain('aria-current');
  });

  it('små knappar', () => {
    expect(labels('host')).toEqual(['Hoppa över']);
    expect(labels('a')).toEqual(['Tillbaka', 'Hoppa över']);
    expect(labels('lineup')).toEqual(['Tillbaka', 'Visa presentationen igen', 'Hoppa över']);
  });

  it('låsta knappar', () => {
    const locked = buttons(drawButtons('lineup', true));
    expect(locked).toHaveLength(3);
    for (const b of locked) expect(b.attrs, b.label).toContain('disabled');
    for (const b of buttons(drawButtons('lineup'))) expect(b.attrs, b.label).not.toContain('disabled');
  });

  it('småknapparna ritas i den fasta raden, ovanför musiken och stora knappen', () => {
    expect(buttons(draw('lineup'))).toHaveLength(0);
    const host = readFileSync(new URL('../src/pages/Host.tsx', import.meta.url), 'utf8');
    const sticky = host.slice(host.lastIndexOf('className="sticky-action"'));
    const at = sticky.indexOf('<PresentButtons');
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeLessThan(sticky.indexOf('{music}'));
    expect(host.match(/<PresentButtons/g)).toHaveLength(1);
  });

  it('startar runda 1, frågar om ljudkollen eller spärrar trycket', () => {
    expect(startPress({ unchecked: false, asked: false, guarded: false })).toBe('start');
    expect(startPress({ unchecked: true, asked: false, guarded: false })).toBe('ask');
    expect(startPress({ unchecked: true, asked: true, guarded: true })).toBe('blocked');
    expect(startPress({ unchecked: true, asked: true, guarded: false })).toBe('start');
    // Hann ljudkollen bli godkänd medan frågan stod uppe finns det inget att svara på.
    expect(startPress({ unchecked: false, asked: true, guarded: true })).toBe('start');
  });
});

describe('uppladdningen på TV:n', () => {
  const scene = (build: PresentationStep['build'], view: object = {}) =>
    renderToStaticMarkup(createElement(BuildUpScene, { build: build!, view: { teams: TEAMS, roundCount: 9, ...view } as unknown as PublicView, year: 2026 }));

  it('julbyn släcks en lampa i taget och strålkastaren kommer när det är mörkt', () => {
    expect(scene({ part: 'lights', n: 0 })).toContain('gala-off-0');
    expect(scene({ part: 'lights', n: 4 })).not.toContain('gala-spots');
    expect(scene({ part: 'lights', n: 5 })).toMatch(/gala-off-5.*gala-spots/);
  });

  it('orden kommer från kvällens quiz', () => {
    const word = (n: number, view?: object) => /gala-word[^>]*>([^<]*)</.exec(scene({ part: 'words', n }, view))![1];
    expect([0, 1, 2, 3].map(n => word(n))).toEqual(['Julafton 2026', '3 lag', '9 rundor', 'En vinnare']);
    expect(word(2, { roundCount: 1 })).toBe('1 runda');
  });

  it('en strålkastare per lag i lagfärgen, siluetten räknas in och sedan är det svart', () => {
    expect(scene({ part: 'crowd', n: 0 }).match(/--team/g)).toHaveLength(3);
    expect(scene({ part: 'count', n: 2 })).toContain('mf-quizmaster');
    expect(scene({ part: 'count', n: 2 }).match(/gala-digit[^>]*>2</g)).toHaveLength(2);
    expect(scene({ part: 'black', n: 0 })).not.toMatch(/gala-word|gala-spots|mf-/);
  });
});

describe('lagets mobil i presentationen', () => {
  it('blinkar och ropar med TV:n från frågan till smällen', () => {
    const text = (left: number) => stompText(presentationStep({ show: 'host', at: 0, dropAt: 30_000 }, 30_000 - left, []));
    expect([15_000, 12_000, 8000, 3000, 2000, 1000, 100, 0].map(text)).toEqual([undefined, 'Vem vinner ikväll?', 'Nu kööör vi!', '3', '2', '1', '', undefined]);
    expect(stompText(undefined)).toBeUndefined();
  });

  it('er tur börjar vid smällen', () => {
    const turn = (stage: PresentationStep['stage'], team: number) => isOurTurn({ stage, team }, TEAMS, 'a');
    expect(turn('dark', 0)).toBe(false);
    expect(turn('hit', 0)).toBe(true);
    expect(turn('motto', 0)).toBe(true);
    expect(turn('motto', 1)).toBe(false);
    expect(turn('lineup', 3)).toBe(false);
    expect(isOurTurn(undefined, TEAMS, 'a')).toBe(false);
  });
});
