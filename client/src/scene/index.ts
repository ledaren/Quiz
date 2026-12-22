import type { ComponentType } from 'react';
import type { PublicView } from '@julquiz/shared';
import { IntroScene } from './IntroScene';
import { FilmScene } from './FilmScene';
import { JourneyScene } from './JourneyScene';
import { LyricsScene } from './LyricsScene';
import type { SceneProps } from './parts';

/** Rundor som har en egen plats på TV:n. En runda som inte finns här ritas i Stage som tidigare. */
export const SCENES: Partial<Record<NonNullable<PublicView['roundType']>, ComponentType<SceneProps>>> = { intro: IntroScene, film: FilmScene, lyrics: LyricsScene, journey: JourneyScene };
