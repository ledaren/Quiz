import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { FinalQuestion } from '../src/components/Final';
import { sceneView } from './sceneView';

const TEXT = 'Vad svarar ni på sista frågan?';
const view = (over: object, teams = 5) => sceneView({ roundType: 'final', final: true, category: 'Julmat', questions: [{ id: 'q1', text: TEXT, points: 0 }], ...over }, teams);
const show = (over: object, hold = false, teams = 5) => renderToStaticMarkup(createElement(FinalQuestion, { view: view(over, teams), hold }));
/** Lagen med bock, i ordningen de står. */
const checked = (html: string) => [...html.matchAll(/<li class="fin-pall[^"]*" data-team="(\w)"[^>]*>(.*?)<\/li>/g)].filter(m => m[2]!.includes('fin-check')).map(m => m[1]).join('');

describe('finalens fråga på galascenen', () => {
  it('visar frågan stort och vilka som har satsat innan svarstiden börjar', () => {
    const html = show({ phase: 'playing', wageredTeamIds: ['a', 'c'], answeredTeamIds: [] });
    expect(html).toContain(TEXT);
    expect(html).toContain('2 av 5 lag har satsat');
    expect(checked(html).split('').sort().join('')).toBe('ac');
    expect(html).toContain('aria-label="Har satsat"');
  });
  it('bocken betyder att laget har svarat när svarstiden går, oavsett insatsen', () => {
    const html = show({ phase: 'answering', wageredTeamIds: ['a', 'b', 'c', 'd', 'e'], answeredTeamIds: ['b'] });
    expect(html).toContain(TEXT);
    expect(html).toContain('1 av 5 lag är klara');
    expect(checked(html)).toBe('b');
    expect(html).toContain('aria-label="Har svarat"');
  });
  it('säger att svaren är inne medan quizmastern rättar', () => {
    const html = show({ phase: 'playing', answersOpened: true, answeredTeamIds: ['a', 'e'] });
    expect(html).toContain('Tiden är ute!');
    expect(html).toContain('Svaren är inne');
    expect(checked(html).split('').sort().join('')).toBe('ae');
  });
  it('virveln inför avgörandet visar trumman och inga bockar', () => {
    const html = show({ phase: 'revealed', answeredTeamIds: ['a'], finalAnswer: 'Hemligt' }, true);
    expect(html).toContain('Nu avgörs finalen…');
    expect(html).toContain('drum');
    expect(html).not.toContain('Hemligt');
    expect(checked(html)).toBe('');
  });
  it('lagen står i samma ordning som i presentationen: ledaren längst till höger', () => {
    const v = view({ phase: 'answering' }, 3);
    v.teams = v.teams.map((t, i) => ({ ...t, score: [9, 2, 5][i]! }));
    const html = renderToStaticMarkup(createElement(FinalQuestion, { view: v }));
    expect([...html.matchAll(/data-team="(\w)"/g)].map(m => m[1]).join('')).toBe('bca');
  });
});
