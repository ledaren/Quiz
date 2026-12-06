import { useEffect, useRef } from 'react';

/** Sekunder kvar då mobilen vibrerar. */
export const CUE_SECONDS = [10, 5, 3, 2, 1];

/** Gränsen som passerades när tiden kvar gick från prev till now (den minsta om flera). */
export function cueFor(prev: number | undefined, now: number | undefined): number | undefined {
  if (now === undefined) return undefined;
  const crossed = CUE_SECONDS.filter(c => (prev === undefined ? now === c : prev > c && c >= now));
  return crossed.length ? Math.min(...crossed) : undefined;
}

/** Vibrerar vid varje gräns och säger när skärmen ska pulsera (sista 5 sekunderna). */
export function useCountdownCues(secondsLeft: number | undefined, active: boolean): boolean {
  const prev = useRef<number | undefined>(undefined);
  useEffect(() => {
    const before = prev.current;
    prev.current = active ? secondsLeft : undefined;
    if (!active) return;
    const c = cueFor(before, secondsLeft);
    if (c !== undefined) {
      try { navigator.vibrate?.(c <= 3 ? 200 : 120); } catch { /* inte alla webbläsare */ }
    }
  }, [secondsLeft, active]);
  return active && secondsLeft !== undefined && secondsLeft <= 5 && secondsLeft > 0;
}
