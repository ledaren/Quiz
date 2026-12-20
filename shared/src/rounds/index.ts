import type { RoundType } from '../types';
import type { RoundRules } from './common';
import { nearYearRules } from './nearYear';
import { introRules } from './intro';
import { questionRules } from './questions';
import { timelineRules } from './timeline';
import { journeyRules } from './journey';
import { finalRules } from './final';
import { sackRules } from './sack';
import { snippetRules } from './snippet';
import { threadRules } from './thread';

export * from './common';
export { MIN_YEAR, MAX_YEAR } from './nearYear';
export { placementFits } from './timeline';
export { cluePointsAt } from './journey';
export { allJudged } from './final';
export { sackValueAt, inSack, stampSackChoice, SACK_CHOICE_MS } from './sack';
export { snippetStepCount } from './snippet';
export { endThread, keepThreadGuesses, revealThread, startThreadStep, THREAD_MS, threadJudged } from './thread';

export const RULES: Record<RoundType, RoundRules> = {
  intro: introRules,
  questions: questionRules,
  lyrics: questionRules,
  timeline: timelineRules,
  film: questionRules,
  nearYear: nearYearRules,
  journey: journeyRules,
  final: finalRules,
  sack: sackRules,
  snippet: snippetRules,
  thread: threadRules,
};
