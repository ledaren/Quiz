import type { RoundType } from '../types';
import { noRules, type RoundRules } from './common';
import { yearRules } from './year';

export * from './common';
export { MIN_YEAR, MAX_YEAR } from './year';

export const RULES: Record<RoundType, RoundRules> = {
  year: yearRules,
  intro: noRules,
  questions: noRules,
  lyrics: noRules,
  thread: noRules,
  timeline: noRules,
};
