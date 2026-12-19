/** Det figuren bär i lagets färg (--team sätts av scenen). */
export const TEAM_FILL = { fill: 'var(--team)' };

/** Två blanka ögon med ögonlock som blinkar. */
export function Eyes({ x1, x2, y, r = 15, lid }: { x1: number; x2: number; y: number; r?: number; lid: string }) {
  return (
    <>
      {[x1, x2].map(x => (
        <g key={x}>
          <ellipse cx={x} cy={y} rx={r} ry={r * 1.18} fill="#fff" />
          <circle cx={x + (x === x1 ? r * .18 : -r * .18)} cy={y + r * .12} r={r * .66} fill="#1a0d0a" />
          <circle cx={x - r * .18} cy={y - r * .3} r={r * .28} fill="#fff" />
          <ellipse className="mf-lid" cx={x} cy={y} rx={r * 1.08} ry={r * 1.26} fill={lid} style={{ transformOrigin: `${x}px ${y - r * 1.26}px` }} />
        </g>
      ))}
    </>
  );
}

/** Glad, öppen mun med tunga. Bredden är 76 i skala 1. */
export function Smile({ x, y, s = 1, dark = '#6e2413' }: { x: number; y: number; s?: number; dark?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-38 0C-24 42 24 42 38 0C16 10 -16 10 -38 0Z" fill={dark} />
      <path d="M-18 24C-8 34 8 34 18 24C8 18 -8 18 -18 24Z" fill="#f0736a" />
    </g>
  );
}

/** Rosiga kinder. */
export const Cheeks = ({ x1, x2, y, r = 15, fill = '#ff8d7c' }: { x1: number; x2: number; y: number; r?: number; fill?: string }) => (
  <>
    <circle cx={x1} cy={y} r={r} fill={fill} opacity=".6" />
    <circle cx={x2} cy={y} r={r} fill={fill} opacity=".6" />
  </>
);
