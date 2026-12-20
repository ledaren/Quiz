import { createElement, Fragment } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { resultRows, type ResultRow } from '../src/resultRows';
import { teamXs } from '../src/scene/place';
import { Bubble, Roll, ScenePill, SceneTeam, verdictBubble } from '../src/scene/parts';
import { pills, sceneView } from './sceneView';

it('varje lag har figur, hela namnet och piller, även utan svar', () => {
  const view = sceneView({ phase: 'revealed', lockedOut: ['b'], reveal: { title: 'Låten', artist: 'Bandet', year: 1984, answers: {}, winners: ['a'], points: { a: 2 } } });
  const xs = teamXs(5);
  const html = renderToStaticMarkup(createElement(Fragment, null, resultRows(view).map((row, i) =>
    createElement(SceneTeam, { key: row.teamId, team: view.teams[i]!, at: { x: xs[i]!, bottom: 4, size: 13 }, children: createElement(ScenePill, { view, row }) }))));
  expect(pills(html)).toEqual(['a', 'b', 'c', 'd', 'e']);
  expect(html.match(/<svg class="mf /g)).toHaveLength(5);
  expect(html).toContain('Wmmmmmmmmmmmmmmmmmmmmmmm');
  expect(html).toContain('rb-right'); expect(html).toContain('rb-wrong');
});
it('figuren rör sig från sin förra plats till den nya, och står stilla utan en förra plats', () => {
  const team = sceneView().teams[0]!;
  const fig = (from?: { x: number; bottom: number; size: number }) => renderToStaticMarkup(createElement(SceneTeam, { team, at: { x: 50, bottom: 4, size: 10 }, from }));
  const moved = fig({ x: 30, bottom: 9, size: 15 });
  expect(moved).toContain('rum-moves');
  expect(moved).toContain('--dx:calc(var(--u) * -20)');
  expect(moved).toContain('--dy:calc(var(--u) * -5)');
  expect(moved).toContain('--ds:1.5');
  expect(fig()).not.toContain('rum-moves');
});
it('bubblan säger rätt och fel med tecken, inte bara färg', () => {
  expect(verdictBubble({ verdict: 'right', answer: 'Abba' } as ResultRow)).toMatchObject({ tone: 'ok', mark: '✓', text: 'Abba' });
  expect(verdictBubble({ verdict: 'half', answer: 'Abba' } as ResultRow)).toMatchObject({ tone: 'ok', mark: '½' });
  expect(verdictBubble({ verdict: 'wrong', answer: 'Abba' } as ResultRow)).toMatchObject({ tone: 'wrong', mark: '✗' });
  expect(verdictBubble({ verdict: 'none', answer: 'Inget svar' } as ResultRow)).toMatchObject({ tone: 'neutral', text: 'Inget svar' });
});
it('ett långt svar krymper i bubblan', () => {
  const size = (t: string) => Number(/font-size:calc\(var\(--u\) \* ([\d.]+)\)/.exec(renderToStaticMarkup(createElement(Bubble, { tone: 'neutral', text: t })))![1]);
  expect(size('W'.repeat(80))).toBeLessThan(size('Abba'));
});
it('trumvirveln säger vad som händer', () => {
  const html = renderToStaticMarkup(createElement(Roll, {}));
  expect(html).toContain('Och svaret är…');
  expect(html).toContain('role="status"');
});
