import type { PublicView } from '@julquiz/shared';
import { festive } from '../festive';
import { reducedMotion } from '../shared-ui';

/** Fasta "slumpvärden", så att flingorna inte hoppar runt när TV:n ritas om. */
const FLAKES = Array.from({ length: 42 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { left: r(1) * 100, size: 3 + r(2) * 7, dur: 9 + r(3) * 12, delay: -r(4) * 20, drift: (r(5) - .5) * 12, op: .35 + r(6) * .55 };
});

/** En ren i siluett, vänd åt vänster (flygriktningen). */
function Reindeer({ x }: { x: number }) {
  return (
    <g transform={`translate(${x} 0)`}>
      <ellipse cx="30" cy="40" rx="22" ry="10" />
      <path d="M12 36 Q6 24 8 16 L14 16 Q14 26 18 33 Z" />
      <ellipse cx="8" cy="14" rx="8" ry="5" />
      <path d="M8 9 L4 0 M6 4 L0 2 M10 9 L14 0 M12 4 L18 1" className="antler" />
      <path d="M14 46 L6 58 M20 47 L16 60 M40 47 L46 58 M46 45 L56 55" className="leg" />
      <path d="M52 36 L58 30 L56 38 Z" />
    </g>
  );
}

/** Tomtens släde med tre renar och ett glittrande spår. */
function Sleigh() {
  return (
    <svg className="sleigh-svg" viewBox="0 0 420 90" aria-hidden>
      <g className="sleigh-shape">
        <Reindeer x={0} /><Reindeer x={70} /><Reindeer x={140} />
        <path d="M60 40 L230 52 M130 40 L230 52 M200 40 L230 52" className="rein" />
        {/* Tomten: luva med tofs, huvud och kropp */}
        <circle cx="262" cy="22" r="9" />
        <path d="M254 18 L270 18 L262 2 Z" /><circle cx="262" cy="2" r="3" />
        <path d="M250 30 Q262 26 274 30 L276 52 L248 52 Z" />
        {/* Släden: korg, säck och medar */}
        <path d="M232 46 L300 46 Q318 46 318 30 L326 30 Q326 62 300 62 L240 62 Q230 62 232 46 Z" />
        <path d="M282 46 Q284 22 300 26 Q312 30 306 46 Z" />
        <path d="M226 72 L310 72 Q330 72 334 60" className="runner" />
        <path d="M244 62 L240 72 M296 62 L300 72" className="leg" />
      </g>
      <g className="sleigh-trail">
        {[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={340 + i * 14} cy={66 - i * 3 + (i % 2) * 6} r={3 - i * .35} />)}
      </g>
    </svg>
  );
}

/** Tomten som tittar upp från nederkanten. */
function Gnome() {
  return (
    <svg className="gnome-svg" viewBox="0 0 120 150" aria-hidden>
      <path d="M18 92 Q40 4 108 14 Q70 34 98 92 Z" fill="#D4313F" />
      <circle cx="108" cy="14" r="9" fill="#fff6e8" />
      <rect x="12" y="84" width="92" height="16" rx="8" fill="#fff6e8" />
      <ellipse cx="58" cy="112" rx="34" ry="16" fill="#f3c9a8" />
      <circle cx="58" cy="114" r="9" fill="#e48f80" />
      <path d="M16 112 Q58 175 100 112 Q92 138 58 150 Q24 138 16 112 Z" fill="#fff6e8" />
      <circle cx="44" cy="104" r="3.5" fill="#2b1a16" /><circle cx="72" cy="104" r="3.5" fill="#2b1a16" />
    </svg>
  );
}

const BULB_COLORS = ['#D4313F', '#F2B233', '#3FA46A', '#5AA9DD', '#FFF6E8'];
export const BULBS = 24;
/** Var lampa i i julslingan hänger, i procent av skärmens bredd (x) och av slingans höjd (y). Grinchens hand behöver veta. */
export function bulbAt(i: number) {
  const x = 20 + i * (960 / (BULBS - 1));
  return { x: x / 10, y: ((6 + 14 * Math.sin((x / 1000) * Math.PI * 5) ** 2 + 13) / 45) * 100 };
}

/**
 * Ljusslingan överst på TV:n: en hängande sladd med glödlampor som blinkar i tur och ordning.
 * Grinchens förebud: flicker får lamporna att fladdra en stund; plucked är hur många lampor längst till höger
 * Grinchen har plockat (bara sockeln och en grön tuss är kvar), och medan plucking pågår försvinner den senaste i takt med handen.
 */
export function Garland({ flicker = false, plucked = 0, plucking = false }: { flicker?: boolean; plucked?: number; plucking?: boolean }) {
  // Sladden hänger i fem bågar; lamporna sitter längs bågarna.
  const sag = (x: number) => 6 + 14 * Math.sin((x / 1000) * Math.PI * 5) ** 2;
  const wire = Array.from({ length: 101 }, (_, i) => `${i === 0 ? 'M' : 'L'}${i * 10} ${sag(i * 10).toFixed(1)}`).join(' ');
  return (
    <svg className={`garland${flicker ? ' garland-flicker' : ''}`} viewBox="0 0 1000 45" preserveAspectRatio="none" aria-hidden>
      <path d={wire} className="garland-wire" />
      {Array.from({ length: BULBS }, (_, i) => {
        const x = 20 + i * (960 / (BULBS - 1));
        const y = sag(x);
        const gone = i >= BULBS - plucked;
        const justNow = plucking && i === BULBS - plucked;
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <rect x="-3" y="0" width="6" height="5" rx="1" className="garland-cap" />
            {/* En plockad lampa: bara sockeln och en grön tuss Grinchen lämnade efter sig. */}
            {gone && !justNow && <path d="M-1 5c-2 4 1 7-2 11M1 5c1 4-2 6 1 10M0 5c3 3 1 6 4 8" className="garland-tuft" />}
            {(!gone || justNow) && <ellipse cx="0" cy="13" rx="5.5" ry="9" className={`garland-bulb${justNow ? ' garland-bulb-plucked' : ''}`} style={{ fill: BULB_COLORS[i % BULB_COLORS.length], ...(justNow ? {} : { animationDelay: `${(i % 4) * -0.6}s` }) }} />}
          </g>
        );
      })}
    </svg>
  );
}

/** Jultemat bakom innehållet på TV:n: snö överallt (gles under frågorna), släden och tomten bara mellan frågorna. */
export function Festive({ view }: { view: PublicView }) {
  const f = festive(view);
  if (reducedMotion() || (f.snow === 'none' && f.sleigh === 'none' && !f.gnome)) return null;
  const flakes = f.snow === 'light' ? FLAKES.filter((_, i) => i % 3 === 0) : f.snow === 'full' ? FLAKES : [];
  return (
    <div className={`festive${f.snow === 'light' ? ' festive-light' : ''}`} aria-hidden>
      {flakes.map((s, i) => (
        <span key={i} className="flake" style={{ left: `${s.left}%`, width: s.size, height: s.size, opacity: s.op,
          animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s`, ['--drift' as string]: `${s.drift}vw` }} />
      ))}
      {f.sleigh !== 'none' && <div key={f.key} className={`sleigh sleigh-${f.sleigh}`}><Sleigh /></div>}
      {f.gnome && <div className="gnome"><Gnome /></div>}
    </div>
  );
}
