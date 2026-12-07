import type { RoundType } from '../types';
import type { RoundRules } from './common';
import { yearRules } from './year';
import { nearYearRules } from './nearYear';
import { introRules } from './intro';
import { questionRules } from './questions';
import { threadRules } from './thread';
import { timelineRules } from './timeline';
import { journeyRules } from './journey';
import { finalRules } from './final';

export * from './common';
export { MIN_YEAR, MAX_YEAR } from './year';
export { placementFits } from './timeline';
export { cluePointsAt } from './journey';
export { allJudged } from './final';

export const RULES: Record<RoundType, RoundRules> = {
  year: yearRules,
  intro: introRules,
  questions: questionRules,
  lyrics: questionRules,
  thread: threadRules,
  timeline: timelineRules,
  film: questionRules,
  nearYear: nearYearRules,
  journey: journeyRules,
  final: finalRules,
};
