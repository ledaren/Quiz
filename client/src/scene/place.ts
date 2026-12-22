import { GAP, LAMP, lampScale, NEW } from '../rounds/Timeline';
import { linePos, type YearRange } from '../yearSlider';

/** Placeringsregler för TV:ns platser. x är centrum i procent av scenens bredd, övriga mått räknas i --u. */

const STEP: Record<number, number> = { 2: 34, 3: 26, 4: 22, 5: 19 };

/** Avståndet mellan två lag som står jämnt fördelade. */
export const teamGap = (n: number) => STEP[n] ?? (n < 2 ? 40 : 76 / (n - 1));

/** Lagen på en rad, jämnt runt mitten. */
export function teamXs(n: number): number[] {
  return Array.from({ length: n }, (_, i) => 50 + (i - (n - 1) / 2) * teamGap(n));
}

/**
 * Lagen där de vill stå, men aldrig närmare varandra än gap och aldrig utanför lo–hi.
 * De som krockar delar lika på flytten. Svaren kommer i samma ordning som önskemålen.
 */
export function spaceOut(wanted: number[], gap: number, lo: number, hi: number): number[] {
  const n = wanted.length;
  if (!n) return [];
  const step = n > 1 ? Math.min(gap, (hi - lo) / (n - 1)) : 0;
  const order = wanted.map((w, i) => ({ w, i })).sort((a, b) => a.w - b.w || a.i - b.i);
  // Utan sina avstånd ska platserna bara stiga: de som inte gör det slås ihop till en grupp på gruppens medelvärde.
  const groups: { sum: number; count: number }[] = [];
  order.forEach(({ w }, k) => {
    groups.push({ sum: w - k * step, count: 1 });
    while (groups.length > 1) {
      const b = groups[groups.length - 1]!, a = groups[groups.length - 2]!;
      if (a.sum / a.count <= b.sum / b.count) break;
      groups.splice(-2, 2, { sum: a.sum + b.sum, count: a.count + b.count });
    }
  });
  const base = groups.flatMap(g => Array<number>(g.count).fill(g.sum / g.count));
  const out = Array<number>(n);
  order.forEach(({ i }, k) => { out[i] = Math.min(Math.max(base[k]!, lo), hi - (n - 1) * step) + k * step; });
  return out;
}

export interface Spot { x: number; rise: number; size: number }

/** Flera lag på samma ställe: högst tre längst fram, resten i en rad bakom som syns ovanför. lift är höjden som främre raden behöver för sina poäng. */
export function groupSpots(x: number, count: number, span: number, max: number, lift?: number): Spot[] {
  const front = Math.min(3, count);
  const size = Math.min(max, span / Math.max(1, front));
  return Array.from({ length: count }, (_, i) => {
    const back = i >= front;
    const [k, n] = back ? [i - front, count - front] : [i, front];
    return { x: x + (k - (n - 1) / 2) * size, rise: !back ? 0 : lift === undefined ? size * 1.3 : size + lift, size };
  });
}

/** Årslinjen går från 6 till hit. Varje lag utan svar får en egen kolumn på 10 u till höger om den. */
export function yearLineEnd(years: (number | undefined)[]): number {
  const silent = years.filter(y => y === undefined).length;
  return silent && silent < years.length ? 92 - silent * 10 : 94;
}

/** Var ett år ligger på årslinjen. */
export const lineSpot = (year: number, range: YearRange, end: number) => 6 + (linePos(year, range) / 100) * (end - 6);

/** Lagens punkter på årslinjen och var figurerna står: i årsordning, bredvid varandra när de annars krockar. */
export function yearSpots(years: (number | undefined)[], range: YearRange): { point: number; x: number }[] {
  const end = yearLineEnd(years);
  const points = years.flatMap(y => (y === undefined ? [] : [lineSpot(y, range, end)]));
  const xs = spaceOut(points, 14, 7.5, end - 1.5);
  let k = 0;
  return years.map(y => (y === undefined ? { point: NaN, x: NaN } : { point: points[k]!, x: xs[k++]! }));
}

/** Lagen utan svar står i egna kolumner på 10 u, längst till höger. */
export const silentX = (i: number, count: number) => 94 - 10 * (count - 1 - i);

/** Mitten av varje lucka på ljusslingan, i samma mått som LampLine ritar. fresh är luckan med den nya lampan. */
export function slotXs(lamps: number, fresh?: number): number[] {
  const k = lampScale(lamps);
  const width = (i: number) => (i === fresh ? NEW : GAP);
  const slots = Array.from({ length: lamps + 1 }, (_, i) => i);
  let left = -(slots.reduce((sum, i) => sum + width(i), 0) + lamps * LAMP) / 2;
  return slots.map(i => {
    const x = left + width(i) / 2;
    left += width(i) + LAMP;
    return 50 + x * k;
  });
}

export interface Stair { x: number; width: number; height: number }

/** Så smalt får ett trappsteg bli när ett annat behöver plats. */
const STAIR_MIN = 9;

/**
 * Snötrappan: ett steg per klipp från x 3 till 97, från 19 u ned till 7 u. crowd är hur många lag som står på varje steg.
 * Stegen är lika breda så länge varje lag får bredden cell. Annars växer steget där många står och de andra smalnar.
 */
export function stairs(n: number, crowd: number[] = [], cell = 0): Stair[] {
  const total = 94;
  const fill = (c: number) => {
    const need = Array.from({ length: n }, (_, i) => Math.max(STAIR_MIN, (crowd[i] ?? 0) * c));
    // Alla steg får samma bredd, utom de som behöver mer.
    let level = total / n;
    for (let k = 0; k < n; k++) {
      const big = need.filter(w => w > level);
      if (big.length < n) level = (total - big.reduce((a, b) => a + b, 0)) / (n - big.length);
    }
    return need.map(w => Math.max(w, level));
  };
  const fits = (c: number) => Array.from({ length: n }, (_, i) => Math.max(STAIR_MIN, (crowd[i] ?? 0) * c)).reduce((a, b) => a + b, 0) <= total;
  let c = cell;
  while (c > 0 && !fits(c)) c -= .1;
  const widths = fill(Math.max(0, c));
  let left = 3;
  return widths.map((width, i) => {
    const x = left + width / 2;
    left += width;
    return { x, width, height: n > 1 ? 19 - (12 * i) / (n - 1) : 19 };
  });
}
