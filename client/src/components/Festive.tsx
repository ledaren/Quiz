import type { PublicView } from '@julquiz/shared';
import { festive } from '../festive';
import { reducedMotion } from '../shared-ui';

/** Fasta "slumpvärden", så att flingorna inte hoppar runt när TV:n ritas om. */
const FLAKES = Array.from({ length: 27 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1;
  return { left: r(1) * 100, size: 3 + r(2) * 7, dur: 9 + r(3) * 12, delay: -r(4) * 20, drift: (r(5) - .5) * 12, op: .35 + r(6) * .55 };
});

/** En ren i galopp, vänd åt vänster (flygriktningen). Den första är Rudolf, med röd mule som lyser. */
function Reindeer({ x, y, lead = false, i }: { x: number; y: number; lead?: boolean; i: number }) {
  const leg = (cls: string, hx: number, d: string) => (
    <path d={d} className={`deer-leg ${cls}`} style={{ transformOrigin: `${hx}px 86px`, animationDelay: `${i * -.17}s` }} />
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="deer" style={{ animationDelay: `${i * -.17}s` }}>
        <g className="deer-far">
          {leg('deer-leg-b', 54, 'M54 86 L50 104 L40 114')}
          {leg('deer-leg-a', 92, 'M92 84 L100 102 L96 118')}
        </g>
        <path d="M102 66 Q114 56 112 68 Q110 76 100 76 Z" fill="#fff1dc" />
        <path d="M32 40 Q46 40 54 58 Q84 54 102 66 Q108 84 94 92 Q72 98 52 92 Q38 86 36 66 Q32 56 26 54 Z" fill="#a4643a" />
        <path d="M44 84 Q70 98 96 90 Q72 100 52 92 Z" fill="#e6bd92" />
        <ellipse cx="22" cy="45" rx="16" ry="10.5" transform="rotate(-18 22 45)" fill="#a4643a" />
        <ellipse cx="11" cy="50" rx="8" ry="6.5" fill="#e6bd92" />
        <path d="M34 36 Q48 26 48 36 Q44 44 35 43 Z" fill="#8a5130" />
        <path d="M28 35 Q24 20 30 6 M27 24 Q18 20 17 9 M29 14 Q36 10 37 2 M34 36 Q38 22 48 16 M39 25 Q48 28 55 22" className="antler" />
        <circle cx="23" cy="41" r="2.6" fill="#26130a" /><circle cx="22.2" cy="40.2" r=".9" fill="#fff" />
        {lead && <circle cx="4" cy="48" r="15" className="deer-glow" />}
        <circle cx="5" cy="48" r={lead ? 6 : 3.6} fill={lead ? '#ff2d3d' : '#3a2015'} />
        {lead && <circle cx="3.4" cy="46" r="1.7" fill="#ffd3d3" />}
        {/* Selen: rött band med gyllene bjällror */}
        <path d="M34 62 Q46 64 54 56" className="harness" /><path d="M64 56 Q60 76 66 95" className="harness" />
        <circle cx="38" cy="67" r="4" className="bell" /><circle cx="46" cy="66" r="4" className="bell" /><circle cx="63" cy="76" r="4" className="bell" />
        {leg('deer-leg-a', 48, 'M48 86 L38 102 L26 106')}
        {leg('deer-leg-b', 98, 'M96 84 L108 98 L112 112')}
      </g>
    </g>
  );
}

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

/** Tomten i sin släde, full av paket, efter tre renar, med ett spår av stjärnor. */
function Sleigh() {
  return (
    <svg className="sleigh-svg" viewBox="0 0 620 180" aria-hidden>
      <g className="sleigh-trail">
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} transform={`translate(${576 + i * 17} ${132 + Math.sin(i * 1.9) * (6 + i * 1.6)}) scale(${(1.35 - i * .075).toFixed(2)})`}
            d="M0 -9 L2.2 -2.2 L9 0 L2.2 2.2 L0 9 L-2.2 2.2 L-9 0 L-2.2 -2.2 Z" style={{ animationDelay: `${i * -.23}s` }} />
        ))}
      </g>
      <path d="M46 82 Q200 112 372 104 M160 76 Q270 104 372 104 M272 70 Q330 92 372 104" className="rein" />
      <Reindeer x={224} y={4} i={2} /><Reindeer x={112} y={10} i={1} /><Reindeer x={0} y={16} i={0} lead />
      <g className="sleigh-body">
        {/* Säcken och paketen som sticker upp */}
        <g transform="translate(528 50) rotate(14)"><Parcel color="#3FA46A" band="#fff6e8" /></g>
        <g transform="translate(494 40) rotate(-10)"><Parcel color="#5AA9DD" band="#F2B233" /></g>
        <path d="M472 112 Q464 62 488 58 Q516 50 546 62 Q568 78 556 116 Z" fill="#8f5a2e" />
        <path d="M484 62 Q516 72 550 64" fill="none" stroke="#F2B233" strokeWidth="5" strokeLinecap="round" />
        {/* Tomten: rock, luva som fladdrar bakåt, och ett stort vitt skägg */}
        <path d="M408 118 Q404 74 430 66 Q462 64 472 88 L476 118 Z" fill="#d4313f" />
        <path d="M410 36 Q420 6 448 14 Q474 18 492 8 Q484 34 456 40 Z" fill="#d4313f" className="sleigh-hat" />
        <circle cx="493" cy="9" r="7.5" fill="#fff" className="sleigh-hat" />
        <circle cx="429" cy="48" r="17" fill="#f6c9a4" />
        <path d="M408 34 Q430 24 455 36 Q460 42 453 46 Q430 36 410 44 Q402 40 408 34 Z" fill="#fff" />
        <path d="M413 55 Q426 50 440 52 Q449 46 451 46 Q462 62 455 78 Q450 92 436 94 Q428 102 418 94 Q404 92 406 78 Q402 64 413 55 Z" fill="#fff" />
        <path d="M414 76 Q418 86 424 88 M430 70 Q430 82 436 86 M443 64 Q446 74 444 80" fill="none" stroke="#cfdde4" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M404 60 Q414 50 424 57 Q436 52 442 62 Q430 68 422 62 Q412 68 404 60 Z" fill="#fff" stroke="#cfdde4" strokeWidth="1.2" />
        <circle cx="412" cy="53" r="5" fill="#ee8f7d" /><circle cx="421" cy="46" r="2.3" fill="#26130a" />
        {/* Armen som vinkar */}
        <g className="sleigh-wave"><path d="M452 88 Q470 74 472 52" fill="none" stroke="#b9222f" strokeWidth="15" strokeLinecap="round" /><path d="M465 55 L480 57" stroke="#fff" strokeWidth="8" strokeLinecap="round" /><circle cx="474" cy="44" r="9" fill="#1f7a50" /></g>
        {/* Släden: röd kälke med guldkant, ljusslinga och böjda medar */}
        <path d="M372 92 Q352 92 354 74 Q358 60 372 66 Q380 72 372 78 Q392 84 404 98 Q430 108 474 104 Q536 102 558 72 Q572 60 580 72 Q586 138 540 146 L424 146 Q384 142 372 92 Z" fill="#c3202f" />
        <path d="M398 130 Q470 146 568 118 Q560 144 538 146 L424 146 Q406 144 398 130 Z" fill="#8e1420" />
        <path d="M372 78 Q392 84 404 98 Q430 108 474 104 Q536 102 558 72 Q572 60 580 72" fill="none" stroke="#ffd166" strokeWidth="6" strokeLinecap="round" />
        {[0, 1, 2, 3, 4, 5, 6].map(i => <circle key={i} cx={414 + i * 24} cy={[117, 122, 123, 122, 119, 112, 100][i]} r="5" className="sleigh-lamp" style={{ fill: BULB_COLORS[(i * 2 + 1) % 5], animationDelay: `${i * -.3}s` }} />)}
        <path d="M434 146 L428 164 M532 146 L540 164" stroke="#ffd166" strokeWidth="6" strokeLinecap="round" />
        <path d="M364 138 Q348 138 350 152 Q354 166 378 166 L572 166 Q594 166 600 148" fill="none" stroke="#ffd166" strokeWidth="7" strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** Paketen som ramlar ur släden medan den åker sitt varv: var de faller, när (s in i varvet) och färger. */
const DROPS = [
  { left: 91, at: 1, color: '#D4313F', band: '#F2B233' }, { left: 95, at: .4, color: '#3FA46A', band: '#fff6e8' },
  { left: 9, at: 4.1, color: '#5AA9DD', band: '#fff6e8' }, { left: 2, at: 4.9, color: '#F2B233', band: '#D4313F' },
];

/** Tomten som tittar upp från nederkanten och vinkar. */
function Gnome() {
  return (
    <svg className="gnome-svg" viewBox="0 0 200 230" aria-hidden>
      {/* Armen bakom kroppen, med vante */}
      <g className="gnome-arm">
        <path d="M44 208 Q12 186 16 142" fill="none" stroke="#b9222f" strokeWidth="26" strokeLinecap="round" />
        <path d="M31 142 L1 138" stroke="#fff" strokeWidth="14" strokeLinecap="round" />
        <path d="M28 130 Q34 104 18 100 Q0 98 2 130 Z" fill="#1f7a50" /><path d="M26 126 Q40 120 37 110 Q30 106 22 116 Z" fill="#1f7a50" />
      </g>
      <path d="M22 232 Q20 172 62 160 L132 160 Q172 174 172 232 Z" fill="#c3202f" />
      {/* Ansiktet */}
      <ellipse cx="96" cy="112" rx="52" ry="44" fill="#f6c9a4" />
      <circle cx="46" cy="114" r="9" fill="#f0b48c" /><circle cx="146" cy="114" r="9" fill="#f0b48c" />
      <circle cx="62" cy="124" r="12" fill="#ee8f7d" opacity=".7" /><circle cx="130" cy="124" r="12" fill="#ee8f7d" opacity=".7" />
      {/* Skägget: stort och lockigt, från öra till öra och ner över rocken */}
      <path d="M44 112 Q52 134 76 130 Q96 124 116 130 Q140 134 148 112 Q164 122 158 142 Q170 156 156 170 Q160 188 142 194 Q136 212 118 208 Q108 226 96 222 Q84 226 74 208 Q56 212 50 194 Q32 188 36 170 Q22 156 34 142 Q28 122 44 112 Z" fill="#fff" stroke="#c9d9e2" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M54 150 Q52 168 64 178 M74 158 Q70 182 84 194 M96 162 Q92 184 98 206 M118 158 Q124 180 110 194 M138 150 Q142 168 130 178" fill="none" stroke="#c9d9e2" strokeWidth="4" strokeLinecap="round" />
      {/* Munnen och mustaschen */}
      <path d="M84 144 Q96 160 108 144 Z" fill="#a3303a" />
      <path d="M96 130 Q80 118 64 130 Q52 140 42 132 Q46 152 68 150 Q88 150 96 138 Q104 150 124 150 Q146 152 150 132 Q140 140 128 130 Q112 118 96 130 Z" fill="#fff" stroke="#c9d9e2" strokeWidth="2.5" strokeLinejoin="round" />
      <ellipse cx="96" cy="122" rx="13" ry="11" fill="#e87f6d" /><ellipse cx="92" cy="118" rx="4" ry="3" fill="#f9b9a8" />
      <g className="gnome-eyes"><circle cx="76" cy="106" r="6" fill="#26130a" /><circle cx="116" cy="106" r="6" fill="#26130a" /><circle cx="74" cy="104" r="2" fill="#fff" /><circle cx="114" cy="104" r="2" fill="#fff" /></g>
      <path d="M62 94 Q74 84 86 92 M106 92 Q118 84 130 94" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      {/* Luvan, med vikt topp, och den ludna kanten */}
      <path d="M44 82 Q48 18 104 10 Q160 8 178 62 Q156 46 140 52 Q148 64 150 82 Z" fill="#d4313f" />
      <path d="M140 52 Q126 40 112 42" fill="none" stroke="#a81f2c" strokeWidth="4" strokeLinecap="round" />
      <circle cx="180" cy="68" r="14" fill="#fff" stroke="#c9d9e2" strokeWidth="2" />
      <rect x="34" y="70" width="126" height="26" rx="13" fill="#fff" stroke="#c9d9e2" strokeWidth="2" />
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
  return (<>
    <div className={`festive${f.snow === 'light' ? ' festive-light' : ''}`} aria-hidden>
      {flakes.map((s, i) => (
        <span key={i} className="flake" style={{ left: `${s.left}%`, width: s.size, height: s.size, opacity: s.op,
          animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s`, ['--drift' as string]: `${s.drift}vw` }} />
      ))}
      {f.sleigh === 'loop' && DROPS.map((d, i) => (
        <svg key={i} className="parcel-drop" viewBox="-18 -26 36 42" style={{ left: `${d.left}%`, animationDelay: `${1 + d.at}s` }}><Parcel color={d.color} band={d.band} /></svg>
      ))}
      {f.gnome && <div className="gnome"><Gnome /></div>}
    </div>
    {/* Släden flyger framför allt annat. Tre lager: sidled, höjdled och sväng var för sig, så att varvet blir en mjuk båge. */}
    {f.sleigh !== 'none' && (
      <div className="festive festive-front" aria-hidden>
        <div key={f.key} className={`sleigh sleigh-${f.sleigh}`}><div className="sleigh-y"><div className="sleigh-turn"><Sleigh /></div></div></div>
      </div>
    )}
  </>);
}
