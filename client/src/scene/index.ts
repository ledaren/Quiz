import type { ComponentType } from 'react';
import type { PublicView } from '@julquiz/shared';
import { IntroScene } from './IntroScene';
import { FilmScene } from './FilmScene';
import { JourneyScene } from './JourneyScene';
import { LyricsScene } from './LyricsScene';
import { NearYearScene } from './NearYearScene';
import { QuestionsScene } from './QuestionsScene';
import { SnippetScene } from './SnippetScene';
import { ThreadScene } from './ThreadScene';
import { TimelineScene } from './TimelineScene';
import type { SceneProps } from './parts';

/** Rundor som har en egen plats på TV:n. Tomtens säck ritas i Stage och finalen på galascenen (Final.tsx). */
export const SCENES: Partial<Record<NonNullable<PublicView['roundType']>, ComponentType<SceneProps>>> = { intro: IntroScene, nearYear: NearYearScene, film: FilmScene, lyrics: LyricsScene, questions: QuestionsScene, snippet: SnippetScene, timeline: TimelineScene, thread: ThreadScene, journey: JourneyScene };
