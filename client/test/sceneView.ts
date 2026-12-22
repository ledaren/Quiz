import { createElement, type ComponentType } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PublicView } from '@julquiz/shared';
import type { SceneProps } from '../src/scene/parts';

const ALL = [
  { id: 'a', name: 'Tomtarna', color: 'red', mascot: 'tomte' },
  { id: 'b', name: 'Granbarren', color: 'green', mascot: 'gran' },
  { id: 'c', name: 'Pepparkakorna', color: 'yellow', mascot: 'pepparkaka' },
  { id: 'd', name: 'Snöflingorna', color: 'blue', mascot: 'snogubbe' },
  { id: 'e', name: 'Wmmmmmmmmmmmmmmmmmmmmmmm', color: 'pink', mascot: 'uggla' },
].map(t => ({ ...t, score: 0, connected: true }));

/** En TV-vy att rita en runda med. Femte laget har ett 24 tecken långt namn. */
export function sceneView(over: object = {}, teams = 5): PublicView {
  return {
    code: 'TEST', quizTitle: 'Testquiz', phase: 'playing', roundType: 'intro', roundTitle: 'Introtävlingen', roundNo: 1, roundCount: 3, itemNo: 1, itemCount: 2,
    teams: ALL.slice(0, teams), answeredTeamIds: [], wageredTeamIds: [], lockedOut: [], timelines: {}, powerups: {}, jokers: [], final: false, scoring: '', ...over,
  } as unknown as PublicView;
}

export const draw = (C: ComponentType<SceneProps>, view: PublicView, hold = false) => renderToStaticMarkup(createElement(C, { view, hold }));

/** Lagen som har en poängbricka. */
export const pills = (html: string) =>
  [...html.matchAll(/<em\b[^>]*>/g)].filter(m => /\brb-pill\b/.test(m[0])).map(m => /data-team="([^"]*)"/.exec(m[0])![1]!).sort();

const Q = { id: 'q1', text: 'Vad svarar ni?', points: 3 };
const CARD = { title: 'Testlåten', artist: 'Testkören' };
const CLUES = { clueStep: 2, clueCount: 3, cluePoints: [10, 6, 2], clueGuessSteps: { a: 0, b: 1 }, clueGuessedTeamIds: ['a', 'b'] };
const CLUE_GUESSES = { clueGuesses: { a: { step: 0, text: 'Testlåten', verdict: 'right' }, b: { step: 1, text: 'Fel gissning', verdict: 'wrong' } } };
const TEXTS = {
  questions: [Q],
  reveal: { questionAnswers: { q1: 'Rätta svaret' }, texts: { a: { q1: 'Rätta svaret' }, b: { q1: 'Fel gissning' } }, judgments: { a: { q1: 'right' }, b: { q1: 'wrong' } } },
};
/** Det som skiljer rundorna åt vid facit. Lag a har rätt, b har fel och resten har inte svarat. */
const FACIT: Record<string, { reveal?: object } & Record<string, unknown>> = {
  intro: { lockedOut: ['b'], reveal: { penalties: { b: -1 } } },
  nearYear: { yearRange: { min: 1950, max: 2020 }, reveal: { closest: ['a'], answers: { a: 1985, b: 1960 } } },
  film: { ...TEXTS, image: 'bild.jpg' },
  lyrics: TEXTS,
  questions: { ...TEXTS, questions: [{ ...Q, choices: ['Rätta svaret', 'Fel gissning'] }], song: { ...CARD, year: 1987 }, questionNo: 1, questionCount: 1, answersOpened: true },
  snippet: { ...CLUES, snippetSteps: [1000, 3000, 6000], reveal: CLUE_GUESSES },
  timeline: { timelines: Object.fromEntries(ALL.map(t => [t.id, [1975, 1987, 1994]])), reveal: { placements: { a: 1, b: 0 } } },
  thread: { ...TEXTS, answersOpened: true, itemCount: 3, thread: { cards: [CARD, null, null], points: 3 } },
  journey: { ...CLUES, clues: ['Första', 'Andra', 'Tredje'], reveal: CLUE_GUESSES },
};

/** Facit i en runda där a tog poäng med joker och Grinchen drabbade sista laget, som alltid saknar rätt svar. */
export function facitFor(roundType: string, teams: number): PublicView {
  const { reveal, ...over } = FACIT[roundType]!;
  return sceneView({
    roundType, phase: 'revealed', jokers: ['a'], ...over,
    reveal: { ...CARD, year: 1987, winners: ['a'], answers: {}, points: { a: 6 }, ...reveal, grinch: { teamId: teams > 2 ? 'b' : 'a', targetId: ALL[teams - 1]!.id, stolen: 2 } },
  }, teams);
}
