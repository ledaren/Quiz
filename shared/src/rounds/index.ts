import type { RoundType } from '../types';
import { noRules, type RoundRules } from './common';
import { yearRules } from './year';
import { introRules } from './intro';
import { questionRules } from './questions';

export * from './common';
export { MIN_YEAR, MAX_YEAR } from './year';

export const RULES: Record<RoundType, RoundRules> = {
  year: yearRules,
  intro: introRules,
  questions: questionRules,
  lyrics: questionRules,
  thread: noRules,
  timeline: noRules,
};
