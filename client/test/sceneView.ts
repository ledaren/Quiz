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
