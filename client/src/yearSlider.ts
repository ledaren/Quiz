import type { NearStep } from '@julquiz/shared';

export interface YearRange { min: number; max: number }
const DEFAULT: YearRange = { min: 1950, max: 2025 };

/** Sliderns intervall: rundans, eller låst till 50/50-decenniet om det överlappar. */
export function rangeFor(range: YearRange | undefined, decade?: number): YearRange {
  const r = range ?? DEFAULT;
  if (decade === undefined) return { ...r };
  const min = Math.max(r.min, decade), max = Math.min(r.max, decade + 9);
  return min <= max ? { min, max } : { ...r };
}

export const clampYear = (y: number, r: YearRange) => Math.min(r.max, Math.max(r.min, y));

/** Där slidern börjar: lagets tidigare svar om det ryms, annars mitten. */
export function startYear(r: YearRange, previous?: number): number {
  return previous !== undefined && previous >= r.min && previous <= r.max ? previous : Math.round((r.min + r.max) / 2);
}

export const crossedDecade = (prev: number, next: number) => Math.floor(prev / 10) !== Math.floor(next / 10);

export const scaleText = (scale: NearStep[]) =>
  scale.map(r => (r.within === 0 ? `Exakt ${r.points} p` : `±${r.within} år ${r.points} p`)).join(' · ');

/** Var ett år hamnar på TV:ns tidslinje, i procent 0–100. */
export const linePos = (year: number, r: YearRange) =>
  Math.min(100, Math.max(0, ((year - r.min) / (r.max - r.min)) * 100));
