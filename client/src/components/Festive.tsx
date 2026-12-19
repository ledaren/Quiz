import type { PublicView } from '@julquiz/shared';
import { festive } from '../festive';
import { reducedMotion } from '../shared-ui';
import { Santa } from './Santa';
import { Sleigh } from './Sleigh';

/** Fasta "slumpvärden", så att flingorna inte hoppar runt när TV:n ritas om. */
const FLAKES = Array.from({ length: 27 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { left: r(1) * 100, size: 3 + r(2) * 7, dur: 9 + r(3) * 12, delay: -r(4) * 20, drift: (r(5) - .5) * 12, op: .35 + r(6) * .55 };
});

/** Ett paket med snöre och rosett, ritat kring (0, 0). */
function Parcel({ color, band }: { color: string; band: string }) {
  return (
    <>
      <rect x="-14" y="-12" width="28" height="24" rx="2.5" fill={color} />
      <path d="M0 -12 V12 M-14 0 H14" stroke={band} strokeWidth="4.5" />
      <path d="M0 -12 Q-13 -25 -12 -14 Q-9 -10 0 -12 Q13 -25 12 -14 Q9 -10 0 -12 Z" fill={band} />
    </>
  );
}

/** Paketen som ramlar ur släden medan den åker sitt varv: var de faller, när (s in i varvet) och färger. */
const DROPS = [
  { left: 91, at: 1, color: '#D4313F', band: '#F2B233' }, { left: 95, at: .4, color: '#3FA46A', band: '#fff6e8' },
  { left: 9, at: 4.1, color: '#5AA9DD', band: '#fff6e8' }, { left: 2, at: 4.9, color: '#F2B233', band: '#D4313F' },
];

export const BULB_COLORS = ['#D4313F', '#F2B233', '#3FA46A', '#5AA9DD', '#FFF6E8'];
export const BULBS = 24;
/** Lamporna Grinchen plockar, i ordning: en bit in från höger, så att armen syns. */
export const PLUCK_ORDER = [20, 17, 22, 14];
/** Var lampa i i julslingan hänger, i procent av skärmens bredd (x) och av slingans höjd (y). Grinchens hand behöver veta. */
export function bulbAt(i: number) {
  const x = 20 + i * (960 / (BULBS - 1));
  return { x: x / 10, y: ((6 + 14 * Math.sin((x / 1000) * Math.PI * 5) ** 2 + 13) / 45) * 100 };
}

/**
 * Ljusslingan överst på TV:n: en hängande sladd med glödlampor som blinkar i tur och ordning.
 * Grinchens förebud: flicker släcker lamporna en efter en från höger och tänder dem igen; plucked är hur många lampor
 * Grinchen har plockat (bara sockeln och en grön tuss är kvar), och medan plucking pågår försvinner den senaste i takt med handen.
 */
export function Garland({ flicker = false, plucked = 0, plucking = false }: { flicker?: boolean; plucked?: number; plucking?: boolean }) {
  // Sladden hänger i fem bågar; lamporna sitter längs bågarna.
  const sag = (x: number) => 6 + 14 * Math.sin((x / 1000) * Math.PI * 5) ** 2;
  const wire = Array.from({ length: 101 }, (_, i) => `${i === 0 ? 'M' : 'L'}${i * 10} ${sag(i * 10).toFixed(1)}`).join(' ');
  return (
    <svg className={`garland${flicker ? ' garland-dark' : ''}${plucking ? ' garland-tug' : ''}`} viewBox="0 0 1000 45" preserveAspectRatio="none" aria-hidden>
      <path d={wire} className="garland-wire" />
      {Array.from({ length: BULBS }, (_, i) => {
        const x = 20 + i * (960 / (BULBS - 1));
        const y = sag(x);
        const gone = PLUCK_ORDER.slice(0, plucked).includes(i);
        const justNow = plucking && i === PLUCK_ORDER[plucked - 1];
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
            <rect x="-3" y="0" width="6" height="5" rx="1" className="garland-cap" />
            {/* En plockad lampa: bara sockeln och en grön tuss Grinchen lämnade efter sig. */}
            {gone && !justNow && <path d="M-1 5c-2 4 1 7-2 11M1 5c1 4-2 6 1 10M0 5c3 3 1 6 4 8" className="garland-tuft" />}
            {(!gone || justNow) && <ellipse cx="0" cy="13" rx="5.5" ry="9" className={`garland-bulb${justNow ? ' garland-bulb-plucked' : ''}`} style={{ fill: BULB_COLORS[i % BULB_COLORS.length], ...(flicker ? { ['--off' as string]: `${((BULBS - 1 - i) * .06).toFixed(2)}s` } : justNow ? {} : { animationDelay: `${(i % 4) * -0.6}s` }) }} />}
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
  return (<>
    <div className={`festive${f.snow === 'light' ? ' festive-light' : ''}`} aria-hidden>
      {flakes.map((s, i) => (
        <span key={i} className="flake" style={{ left: `${s.left}%`, width: s.size, height: s.size, opacity: s.op,
          animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s`, ['--drift' as string]: `${s.drift}vw` }} />
      ))}
      {f.sleigh === 'loop' && DROPS.map((d, i) => (
        <svg key={i} className="parcel-drop" viewBox="-18 -26 36 42" style={{ left: `${d.left}%`, animationDelay: `${1 + d.at}s` }}><Parcel color={d.color} band={d.band} /></svg>
      ))}
      {f.gnome && <div className={`gnome${view.phase === 'lobby' ? ' gnome-side' : ''}`}><Santa /></div>}
    </div>
    {/* Släden flyger framför allt annat, utom i lobbyn: där far den bakom skyltarna så att lagnamnen går att läsa. Tre lager: sidled, höjdled och sväng var för sig, så att varvet blir en mjuk båge. */}
    {f.sleigh !== 'none' && (
      <div className={`festive${f.sleigh === 'loop' ? '' : ' festive-front'}`} aria-hidden>
        <div key={f.key} className={`sleigh sleigh-${f.sleigh}`}><div className="sleigh-y"><div className="sleigh-turn"><Sleigh /></div></div></div>
      </div>
    )}
  </>);
}
