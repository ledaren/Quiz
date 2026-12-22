import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { HostView, PresentationStep, Team } from '@julquiz/shared';
import { PresentPanel } from '../src/components/PresentPanel';
import { isOurTurn } from '../src/gala';
import { primaryStep } from '../src/pages/Host';

const TEAMS = [
  { id: 'a', name: 'Tomtarna', color: 'lingon', mascot: 'tomte' },
  { id: 'b', name: 'Granbarren', color: 'gran', mascot: 'gran', motto: 'Vi barrar aldrig!' },
  { id: 'c', name: 'Rävspelet', color: 'saffran', mascot: 'rav' },
] as unknown as Team[];

const lobby = (show?: string, teams = TEAMS) =>
  ({ phase: 'lobby', teams, ...(show ? { present: { show, at: 0 } } : {}) }) as unknown as HostView;

const draw = (show: string, locked = false) =>
  renderToStaticMarkup(createElement(PresentPanel, { teams: TEAMS, show, locked, onShow: () => {}, onSkip: () => {} }));
const buttons = (html: string) => [...html.matchAll(/<button\b([^>]*)>(.*?)<\/button>/g)].map(m => ({ attrs: m[1]!, label: m[2]! }));
const labels = (show: string) => buttons(draw(show)).map(b => b.label);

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
    expect(draw('host')).toContain('Du åker in');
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
    const locked = buttons(draw('lineup', true));
    expect(locked).toHaveLength(3);
    for (const b of locked) expect(b.attrs, b.label).toContain('disabled');
    for (const b of buttons(draw('lineup'))) expect(b.attrs, b.label).not.toContain('disabled');
  });
});

describe('lagets mobil i presentationen', () => {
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
