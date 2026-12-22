import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { HostView, PublicView, TeamView } from '@julquiz/shared';
import { PrizeCeremony } from '../src/components/PrizeCeremony';
import { PrizeButtons, PrizePanel } from '../src/components/PrizePanel';
import { PrizePhone } from '../src/components/PrizePhone';
import { festive } from '../src/festive';
import { primaryStep } from '../src/pages/Host';
import { sceneView } from './sceneView';

const GIVEN = [
  { teamId: 'a', title: 'Kvällens comeback', reason: 'Från plats 5 till plats 2 mellan pauserna.' },
  { teamId: 'b', title: 'Bäst på årtal', reason: '12 poäng på årtalen, flest av alla.' },
  { teamId: 'c', title: 'Längsta sviten', reason: 'Poäng på 7 låtar i rad, längst av alla.' },
  { teamId: 'd', title: 'Kvällens fullträff', reason: '10 poäng på en gång i Resan.' },
  { teamId: 'e', title: 'Kvällens personbästa', reason: 'Bästa rundan var Gissa filmen, med 6 poäng.' },
];
const upTo = (show: string) => (show === 'wait' || show === 'title' ? 0 : show === 'lineup' || show === 'done' ? 5 : 'abcde'.indexOf(show) + 1);
/** Så lång tid efter trycket: mörkret, smällen och motiveringen. */
const DARK = 500, HIT = 2700, WHY = 6000;
const view = (show: string, ms = WHY, over: object = {}) => sceneView({
  phase: 'roundIntro', roundType: 'final', final: true, prizes: { show, at: Date.now() - ms, given: GIVEN.slice(0, upTo(show)) }, ...over,
});
const silent = { play: () => {}, stop: () => {} };
const tv = (show: string, ms?: number, over?: object) => {
  const v = view(show, ms, over);
  return renderToStaticMarkup(createElement(PrizeCeremony, { view: v, prizes: v.prizes!, sound: silent }));
};
const text = (html: string) => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');

describe('prisutdelningen på TV:n', () => {
  it('väntar lugnt, och börjar med en titel', () => {
    expect(text(tv('wait'))).toContain('Strax');
    expect(tv('wait')).not.toContain('gala-flash');
    expect(text(tv('title'))).toContain('Kvällens priser!');
  });
  it('säger priset i mörkret men motiveringen först efter smällen', () => {
    expect(tv('a', DARK)).toMatch(/class="gala gala-prize gala-dark/);
    expect(text(tv('a', DARK))).toContain('Kvällens comeback');
    expect(tv('a', DARK)).not.toContain('gala-medal');
    expect(tv('a', HIT)).toContain('gala-lit');
    expect(tv('a', HIT)).not.toContain('gala-cheer');
    expect(tv('a', HIT)).toContain('gala-medal');
    expect(tv('a', WHY)).toContain('gala-cheer');
    expect(text(tv('a', WHY))).toContain('Från plats 5 till plats 2');
    expect(text(tv('a', WHY))).toContain('Tomtarna');
  });
  it('visar till sist alla lag med sina priser', () => {
    const html = text(tv('lineup'));
    for (const p of GIVEN) expect(html).toContain(p.title);
    expect(html).toContain('Granbarren');
  });
  it('klarar ett lag utan maskot', () => {
    const teams = sceneView().teams.map(t => ({ ...t, mascot: undefined }));
    expect(tv('a', DARK, { teams })).toContain('?');
    expect(tv('a', WHY, { teams })).toContain('gala-medal');
    expect(tv('lineup', WHY, { teams })).toContain('Tomtarna');
  });
  it('släden väntar tills priserna är utdelade', () => {
    expect(festive(view('a'))).toMatchObject({ snow: 'full', sleigh: 'none', key: 'prizes' });
  });
  it('ligger före finalens egna bilder och släpper fram dem efteråt', () => {
    const src = readFileSync(new URL('../src/pages/Screen.tsx', import.meta.url), 'utf8');
    expect(src.indexOf('<PrizeCeremony')).toBeGreaterThan(0);
    expect(src.indexOf('<PrizeCeremony')).toBeLessThan(src.indexOf('<FinalIntro'));
    expect(src).toContain('givingPrizes(view)');
  });
});

describe('quizmasterns prisutdelning', () => {
  const host = (show?: string) => (show ? { ...view(show), wagers: {} } : { ...view('wait'), prizes: undefined, wagers: {} }) as unknown as HostView;
  const to = (label: string, show: string) => ({ label, action: { type: 'prizes', show } });
  it('stora knappen säger vem som är näst på tur', () => {
    expect(primaryStep(host('wait'))).toEqual(to('Dela ut kvällens priser', 'title'));
    expect(primaryStep(host('title'))).toEqual(to('Nästa: Tomtarna', 'a'));
    expect(primaryStep(host('a'))).toEqual(to('Nästa: Granbarren', 'b'));
    expect(primaryStep(host('e'))).toEqual(to('Visa alla priser', 'lineup'));
    expect(primaryStep(host('lineup'))).toEqual(to('Till finalen', 'done'));
  });
  it('efteråt, och när inga priser finns, är allt som förut', () => {
    for (const v of [host('done'), host()]) expect(primaryStep(v)).toEqual({ label: 'Visa frågan (låser insatserna)', action: { type: 'play' } });
  });
  const labels = (show: string, locked = false) =>
    [...renderToStaticMarkup(createElement(PrizeButtons, { teams: view(show).teams, show, locked, onShow: () => {} })).matchAll(/<button\b([^>]*)>(.*?)<\/button>/g)].map(m => (m[1]!.includes('disabled') ? `(${m[2]})` : m[2]));
  it('små knappar för att backa och hoppa över', () => {
    expect(labels('wait')).toEqual(['Hoppa över priserna']);
    expect(labels('title')).toEqual(['Hoppa över priserna']);
    expect(labels('b')).toEqual(['Tillbaka', 'Hoppa över priserna']);
    expect(labels('lineup')).toEqual(['Tillbaka']);
    expect(labels('done')).toEqual(['Tillbaka till priserna']);
    expect(labels('b', true)).toEqual(['(Tillbaka)', '(Hoppa över priserna)']);
  });
  const panel = (show: string) => renderToStaticMarkup(createElement(PrizePanel, { teams: view(show).teams, show, prizes: GIVEN }));
  it('panelen har priset att läsa upp och hela listan', () => {
    expect(panel('b')).toMatch(/class="present-name">Bäst på årtal</);
    expect(text(panel('b'))).toContain('12 poäng på årtalen');
    expect(panel('b')).toMatch(/aria-current="step"[^>]*>.*Granbarren/);
    for (const p of GIVEN) expect(text(panel('wait'))).toContain(p.title);
  });
});

describe('prisrutan i lagets mobil', () => {
  const phone = (show: string, ms = WHY, me = 'b') => {
    const v = view(show, ms) as unknown as TeamView;
    v.me = v.teams.find(t => t.id === me)! as TeamView['me'];
    return text(renderToStaticMarkup(createElement(PrizePhone, { view: v, prizes: v.prizes! })));
  };
  it('visar det egna priset först när det har smällt på TV:n', () => {
    for (const html of [phone('wait'), phone('title'), phone('a'), phone('b', DARK), phone('b', 2100)]) {
      expect(html).toContain('TV:n');
      expect(html).not.toContain('Bäst på årtal');
    }
    expect(phone('b', HIT)).toContain('Bäst på årtal');
    expect(phone('b')).toContain('12 poäng på årtalen');
  });
  it('avslöjar aldrig ett annat lags pris, och behåller det egna', () => {
    expect(phone('a')).not.toContain('Kvällens comeback');
    expect(phone('c')).toContain('Bäst på årtal');
    expect(phone('c')).not.toContain('Längsta sviten');
    expect(phone('lineup')).toContain('Bäst på årtal');
  });
  it('insatsen väntar tills priserna är utdelade', () => {
    const src = readFileSync(new URL('../src/pages/Join.tsx', import.meta.url), 'utf8');
    expect(src).toMatch(/givingPrizes\(view\)[\s\S]{0,60}<PrizePhone[\s\S]{0,200}<WagerForm/);
  });
});
