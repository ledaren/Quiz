import { Cheeks, Eyes, Smile } from './parts';

/** Ljusen uppifrån och ner: i den ordningen tänds de. */
const LAMPS: [number, number, string][] = [
  [166, 136, '#ff5a5f'], [236, 138, '#ffd257'], [120, 234, '#5ab8ff'], [280, 234, '#ff5a5f'],
  [150, 284, '#ffd257'], [250, 284, '#5ab8ff'], [96, 326, '#ff5a5f'], [200, 324, '#ffd257'], [304, 326, '#5ab8ff'],
];

/** Girlangen i lagfärgen, med en blank kant. */
const Garland = ({ d, w }: { d: string; w: number }) => (
  <>
    <path d={d} style={{ stroke: 'var(--team)' }} stroke="#c33" strokeWidth={w} fill="none" strokeLinecap="round" />
    <path d={d} stroke="#fff" strokeWidth={w * .28} fill="none" strokeLinecap="round" opacity=".45" />
  </>
);

/** Granen: skjuter upp ur golvet och tänder ljusen i tur och ordning. */
export function Tree() {
  return (
    <>
      <defs>
        <linearGradient id="gr-a" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#5fc98b" /><stop offset="1" stopColor="#1d7549" /></linearGradient>
        <linearGradient id="gr-b" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#2f9c63" /><stop offset="1" stopColor="#125234" /></linearGradient>
        <radialGradient id="gr-halo"><stop stopColor="#fff" /><stop offset=".35" stopColor="#fff3c4" stopOpacity=".8" /><stop offset="1" stopColor="#fff3c4" stopOpacity="0" /></radialGradient>
        <linearGradient id="gr-star" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff3b0" /><stop offset="1" stopColor="#e89a1c" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        <path d="M176 336H224L230 380H170Z" fill="#6b3f28" />
        <path d="M200 160L64 322C56 338 70 350 88 344Q114 332 138 348Q168 334 200 350Q232 334 262 348Q286 332 312 344C330 350 344 338 336 322Z" fill="url(#gr-b)" />
        <Garland d="M84 304C150 326 258 322 322 294" w={15} />
        <path d="M200 100L88 238C80 252 94 262 110 256Q134 246 154 260Q178 248 200 262Q222 248 246 260Q266 246 290 256C306 262 320 252 312 238Z" fill="url(#gr-a)" />
        <path d="M200 44L122 144C114 158 128 168 142 162Q158 154 172 166Q186 156 200 168Q214 156 228 166Q242 154 258 162C272 168 286 158 278 144Z" fill="url(#gr-a)" />
        <Garland d="M140 146C164 158 236 150 258 128" w={13} />
        <path d="M168 104L184 82" stroke="#d6ffe4" strokeWidth="6" strokeLinecap="round" opacity=".5" />
        <Cheeks x1={148} x2={252} y={222} r={13} />
        <Eyes x1={174} x2={226} y={196} r={17} lid="#2f9c63" />
        <Smile x={200} y={224} s={.74} dark="#4e1a14" />
        {LAMPS.map(([x, y, c], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="11" fill={c} /><circle cx={x - 3} cy={y - 4} r="3.5" fill="#fff" opacity=".8" />
            <circle className="mf-fx mf-lamp" cx={x} cy={y} r="34" fill="url(#gr-halo)" style={{ animationDelay: `${i * .12}s` }} />
          </g>
        ))}
        <g className="mf-top" style={{ transformOrigin: '200px 40px' }}>
          <path d="M200 0L212 26L240 30L220 49L225 77L200 64L175 77L180 49L160 30L188 26Z" fill="url(#gr-star)" stroke="#e89a1c" strokeWidth="5" strokeLinejoin="round" />
        </g>
      </g>
    </>
  );
}
