import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { RULE_TEXT } from '../src/rounds/TeamRound';
import { RoundSign } from '../src/scene/RoundSign';
import { jokerHint } from '../src/taskText';
import { sceneView } from './sceneView';

const sign = (view: PublicView) => renderToStaticMarkup(createElement(RoundSign, { view }));

it.each(['intro', 'nearYear', 'film', 'lyrics', 'questions', 'snippet', 'timeline', 'thread', 'journey', 'sack'] as const)('%s presenteras av quizmastern med regler och poäng', roundType => {
  const html = sign(sceneView({ phase: 'roundIntro', roundType, roundTitle: 'Rundans namn', roundNo: 3, roundCount: 8, scoring: 'Rätt ger 2 poäng · Fel ger 0' }));
  for (const s of ['Runda 3 av 8', 'Rundans namn', RULE_TEXT[roundType]!, 'Rätt ger 2 poäng', 'Fel ger 0', 'mf-qboard']) expect(html).toContain(s);
});
it('tidslinjens första lampa och jokerraden finns kvar', () => {
  const view = sceneView({ phase: 'roundIntro', roundType: 'timeline', startYear: 1985, powerups: { a: { joker: 1 }, b: { joker: 0 } } });
  expect(sign(view)).toContain('1985');
  expect(sign(view)).toContain(jokerHint(view, 1));
  expect(sign(sceneView({ phase: 'roundIntro', roundType: 'timeline', startYear: 1985 }))).not.toContain('🃏');
});
