/** Vart är vi på väg: den fiktiva vägen på TV-kartan, som ren geometri (inga DOM-anrop). */

export interface Pt { x: number; y: number }
export interface RoadPoint extends Pt { angle: number }

/** Kartans koordinatsystem. */
export const MAP_W = 1000;
export const MAP_H = 230;

/** Vägen som kubiska Bézier-segment: [start, kontroll 1, kontroll 2, slut]. Slingrande, vänster till höger. */
const SEGMENTS: [Pt, Pt, Pt, Pt][] = [
  [{ x: 70, y: 178 }, { x: 170, y: 190 }, { x: 200, y: 80 }, { x: 310, y: 88 }],
  [{ x: 310, y: 88 }, { x: 420, y: 96 }, { x: 430, y: 192 }, { x: 550, y: 182 }],
  [{ x: 550, y: 182 }, { x: 670, y: 172 }, { x: 660, y: 70 }, { x: 780, y: 78 }],
  [{ x: 780, y: 78 }, { x: 870, y: 84 }, { x: 860, y: 160 }, { x: 930, y: 150 }],
];

const bez = (a: number, b: number, c: number, d: number, t: number) => {
  const u = 1 - t;
  return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
};

/** Vägen som tät polylinje med ackumulerad längd. */
const SAMPLES = (() => {
  const pts: Pt[] = [];
  for (const [p0, p1, p2, p3] of SEGMENTS) {
    for (let i = pts.length ? 1 : 0; i <= 80; i++) {
      const t = i / 80;
      pts.push({ x: bez(p0.x, p1.x, p2.x, p3.x, t), y: bez(p0.y, p1.y, p2.y, p3.y, t) });
    }
  }
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, len, total: len[len.length - 1] };
})();

/** SVG-sökvägen för vägen. */
export const ROAD_D = SEGMENTS.map(([p0, p1, p2, p3], i) =>
  `${i === 0 ? `M ${p0.x} ${p0.y} ` : ''}C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`).join(' ');

/** Punkten en andel f (0–1) av vägens längd in, med vägens riktning i grader. */
export function pointAt(f: number): RoadPoint {
  const { pts, len, total } = SAMPLES;
  const target = Math.min(Math.max(f, 0), 1) * total;
  let i = 1;
  while (i < len.length - 1 && len[i] < target) i++;
  const a = pts[i - 1], b = pts[i];
  const seg = len[i] - len[i - 1] || 1;
  const t = (target - len[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, angle: Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI };
}

/** Var längs vägen stoppen ligger: ett per ledtråd, jämnt fördelade mellan start (0) och mål (1). */
export function stopFractions(count: number): number[] {
  return Array.from({ length: count }, (_, i) => (i + 1) / (count + 1));
}

/** Släden stannar strax före vägens slut, så att renen framför den inte hamnar i luften. */
export const GOAL_FRACTION = .94;

/** Var släden ska stå: vid aktuell ledtråds stopp, eller framme vid målet efter facit. */
export function sleighFraction(step: number, count: number, arrived: boolean): number {
  if (arrived || count <= 0) return arrived ? GOAL_FRACTION : 0;
  return stopFractions(count)[Math.min(Math.max(step, 0), count - 1)];
}

/** Mjuk start och inbromsning. */
export const easeInOut = (t: number) => (t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
