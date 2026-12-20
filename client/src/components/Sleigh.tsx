import { useId } from 'react';
import { QuizmasterDriver } from '../mascots/Quizmaster';

/** Ett ben med knä: låret svänger, och underbenet viks in när benet förs framåt. delay är var i språnget benet är (s). */
function DeerLeg({ id, x, y, t, delay, far = false }: { id: string; x: number; y: number; t: number; delay: number; far?: boolean }) {
  const pace = { transformOrigin: '0px 0px', animationDuration: `${t}s`, animationDelay: `${delay.toFixed(2)}s` };
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="deer-thigh" style={pace}>
        <path d="M-10 -6C-11 12-6 28-5 38H5C6 28 12 12 11-6Z" fill={far ? '#4f2c1b' : `url(#${id}-fur)`} />
        <g transform="translate(0 36)">
          <g className="deer-shin" style={pace}>
            <path d="M-5-3C-5 10-3.5 22-3.5 31H3.5C3.5 22 5 10 5-3Z" fill={far ? '#43251a' : '#8b5433'} />
            <path d="M-4 29H4.5L6 39H-7Z" fill="#24130d" />
          </g>
        </g>
      </g>
    </g>
  );
}

/** En ren i galopp, vänd åt vänster (flygriktningen). t är språngets längd och d förskjutningen: ingen springer i takt. */
function Reindeer({ id, x, y, t, d, lead = false }: { id: string; x: number; y: number; t: number; d: number; lead?: boolean }) {
  const pace = { animationDuration: `${t}s`, animationDelay: `${d}s` };
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="deer" style={{ transformOrigin: '110px 100px', ...pace }}>
        <DeerLeg id={id} x={88} y={120} t={t} delay={d - .16 * t} far />
        <DeerLeg id={id} x={160} y={114} t={t} delay={d - .62 * t} far />
        <path d="M172 88C186 70 196 78 190 92C186 102 176 104 168 102Z" fill="#fff0db" />
        <path d="M54 92C72 76 104 84 130 78C158 73 180 88 178 108C176 130 152 130 130 127C106 137 78 138 62 124C50 113 46 100 54 92Z" fill={`url(#${id}-fur)`} />
        <path d="M66 125C84 138 110 134 132 126C120 122 88 122 66 125Z" fill="#eac69a" opacity=".75" />
        <path d="M62 88C80 78 106 84 130 79C152 75 170 82 176 96" fill="none" stroke="#ffe2b4" strokeWidth="3" strokeLinecap="round" opacity=".6" />
        <g className="deer-head" style={{ transformOrigin: '74px 100px', ...pace }}>
          <path d="M58 122C42 104 46 78 36 62L60 48C66 68 82 78 92 90C88 110 76 124 58 122Z" fill={`url(#${id}-fur)`} />
          <path d="M52 110C44 98 48 84 42 72C52 82 60 100 64 120Z" fill="#eac69a" opacity=".8" />
          <g fill="none" stroke={`url(#${id}-ant)`} strokeWidth="6" strokeLinecap="round"><path d="M52 42C48 26 56 10 72 0M52 26C44 20 42 12 44 4M60 12C70 14 78 10 82 4" /></g>
          <path d="M60 44C52 34 40 35 32 42C22 49 6 53 2 61C-1 70 8 76 19 74C32 73 46 71 56 63C64 56 65 50 60 44Z" fill={`url(#${id}-fur)`} />
          <path d="M18 56C8 57 1 60 1 65C2 73 12 76 22 73C28 70 28 58 18 56Z" fill="#eac69a" />
          <path d="M58 46C68 32 82 32 86 37C80 49 68 55 58 53Z" fill="#8b5433" />
          <path d="M63 47C70 39 78 37 82 38C77 46 70 50 63 50Z" fill="#e0a98c" />
          <ellipse cx="37" cy="51" rx="4.2" ry="5" fill="#1c0d08" />
          <circle cx="35.5" cy="49" r="1.5" fill="#fff" />
          <path d="M31 46Q37 42 43 47" stroke="#5c3421" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M10 69Q17 72 24 68" stroke="#6b3f28" strokeWidth="2" fill="none" strokeLinecap="round" />
          {lead && <circle className="sleigh-glow" cx="3" cy="61" r="36" fill={`url(#${id}-nose)`} />}
          <circle cx="3" cy="61" r={lead ? 8 : 5} fill={lead ? '#ff3346' : '#2d1812'} />
          <circle cx="1" cy="58" r={lead ? 2.6 : 1.5} fill="#fff" opacity=".85" />
          <path d="M48 98C58 104 78 98 88 86" stroke="#c3202f" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M48 98C58 104 78 98 88 86" stroke="#ffd98a" strokeWidth="2" fill="none" strokeDasharray="3 6" />
          <circle cx="56" cy="107" r="6" fill={`url(#${id}-gold)`} />
          <circle cx="70" cy="105" r="6" fill={`url(#${id}-gold)`} />
        </g>
        <path d="M108 81C103 98 106 118 112 131" stroke="#c3202f" strokeWidth="9" fill="none" />
        <circle cx="106" cy="104" r="5.5" fill={`url(#${id}-gold)`} />
        <DeerLeg id={id} x={76} y={122} t={t} delay={d} />
        <DeerLeg id={id} x={150} y={117} t={t} delay={d - .46 * t} />
      </g>
    </g>
  );
}

/** Snöröken efter medarna. */
const PUFFS = Array.from({ length: 9 }, (_, i) => ({ cx: 390 + i % 3 * 14, cy: 266 - i % 2 * 8, r: 18 + i % 3 * 7, y: [-30, 14, -6][i % 3]!, delay: -i * .18 }));

/** Tomten från midjan och upp. */
const Santa = ({ id }: { id: string }) => (
  <>
    <path d="M104 196C98 132 126 98 168 98C216 98 238 140 236 196Z" fill={`url(#${id}-coat)`} />
    <path d="M214 120C230 140 234 170 232 190" stroke="#ff9d95" strokeWidth="4" fill="none" opacity=".5" strokeLinecap="round" />
    <g className="sleigh-hat" style={{ transformOrigin: '170px 50px' }}>
      <path d="M120 56C126 14 168-4 206 12C222 20 230 30 236 42C214 40 200 46 192 66Z" fill={`url(#${id}-coat)`} />
      <g className="sleigh-hat-tip" style={{ transformOrigin: '222px 32px' }}>
        <path d="M204 12C236 14 258 34 266 58C250 46 232 42 214 46Z" fill="#c22533" />
        <circle cx="268" cy="62" r="13" fill={`url(#${id}-brd)`} />
      </g>
    </g>
    <ellipse cx="152" cy="76" rx="34" ry="31" fill={`url(#${id}-skin)`} />
    <circle cx="186" cy="80" r="8" fill="#eeb08a" />
    <g className="sleigh-beard" style={{ transformOrigin: '160px 86px' }}>
      <path d="M118 88C130 82 150 92 176 78C188 72 196 80 194 96C196 122 178 146 152 152C126 150 106 120 118 88Z" fill={`url(#${id}-brd)`} />
      <path d="M134 108C134 122 142 134 148 142M154 106C156 120 158 132 156 144M174 98C176 112 172 126 166 136" stroke="#a9c0d1" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
    </g>
    <path d="M110 92C118 80 136 80 144 88C154 80 172 82 178 94C164 102 152 100 143 95C134 102 120 102 110 92Z" fill="#fff" />
    <circle cx="122" cy="80" r="9" fill="#ee7f6c" />
    <circle cx="119" cy="77" r="3" fill="#ffc9b8" />
    <ellipse cx="140" cy="70" rx="3.6" ry="4.6" fill="#22110b" />
    <circle cx="138.5" cy="68" r="1.3" fill="#fff" />
    <ellipse cx="156" cy="82" rx="9" ry="6" fill="#ee7f6c" opacity=".45" />
    <path d="M112 58C136 42 172 42 198 58C206 66 200 76 190 72C166 60 138 60 120 70C110 72 106 64 112 58Z" fill={`url(#${id}-brd)`} />
    <path d="M200 132C192 160 156 166 122 156" stroke="#b91d2b" strokeWidth="30" fill="none" strokeLinecap="round" />
    <path d="M198 126C190 148 158 156 128 148" stroke="#f0646a" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".6" />
    <path d="M122 140L116 170" stroke="#fff" strokeWidth="13" strokeLinecap="round" />
    <circle cx="103" cy="152" r="14" fill="#1f7a50" />
  </>
);

/** Tomten (eller Quizmastern, i Resan) i sin lackade släde efter tre renar. */
export function Sleigh({ driver = 'santa' }: { driver?: 'santa' | 'quizmaster' }) {
  const id = `sl-${useId().replace(/\W/g, '')}`;
  return (
    <svg className="sleigh-svg" viewBox="20 70 1200 310" aria-hidden>
      <defs>
        <linearGradient id={`${id}-fur`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#c98552" /><stop offset="1" stopColor="#80492b" /></linearGradient>
        <linearGradient id={`${id}-ant`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff0cf" /><stop offset="1" stopColor="#b98d5d" /></linearGradient>
        <linearGradient id={`${id}-gold`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff2b8" /><stop offset="1" stopColor="#c98a1d" /></linearGradient>
        <linearGradient id={`${id}-lack`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ee3b48" /><stop offset="1" stopColor="#8d0f1e" /></linearGradient>
        <linearGradient id={`${id}-coat`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#e83c48" /><stop offset="1" stopColor="#9c1523" /></linearGradient>
        <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffdcbd" /><stop offset="1" stopColor="#eeb08a" /></linearGradient>
        <linearGradient id={`${id}-brd`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffffff" /><stop offset="1" stopColor="#cfdeea" /></linearGradient>
        <linearGradient id={`${id}-sack`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b98049" /><stop offset="1" stopColor="#6b3f20" /></linearGradient>
        <radialGradient id={`${id}-nose`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#ff5a66" stopOpacity=".9" />
          <stop offset=".35" stopColor="#ff2d3d" stopOpacity=".4" />
          <stop offset="1" stopColor="#ff2d3d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-lan`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff3b0" stopOpacity=".95" />
          <stop offset=".3" stopColor="#ffc94d" stopOpacity=".45" />
          <stop offset="1" stopColor="#ffb52e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-sno`} cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#fff" stopOpacity=".95" />
          <stop offset="1" stopColor="#dcebff" stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-sb`}><path d="M40 150C70 176 130 184 210 176C300 168 350 140 372 84C380 62 410 60 414 84C420 150 396 232 330 240H130C70 238 40 200 40 150Z" /></clipPath>
      </defs>
      <g className="sleigh-rein">
        <path d="M196 196C380 236 600 250 858 246M420 196C560 232 700 248 858 246M640 190C720 226 790 242 858 246" stroke="#6b3f20" strokeWidth="5" fill="none" />
        <path d="M196 194C380 234 600 248 858 244M420 194C560 230 700 246 858 244M640 188C720 224 790 240 858 244" stroke="#ffd98a" strokeWidth="1.8" fill="none" />
      </g>
      <Reindeer id={id} x={40} y={98} t={.86} d={0} lead /><Reindeer id={id} x={262} y={86} t={.91} d={-.33} /><Reindeer id={id} x={484} y={92} t={.83} d={-.57} />
      <g transform="translate(760 92)">
        {PUFFS.map((p, i) => (
          <circle key={i} className="sleigh-puff" cx={p.cx} cy={p.cy} r={p.r} fill={`url(#${id}-sno)`} style={{ transformOrigin: '400px 262px', ['--y' as string]: `${p.y}px`, animationDelay: `${p.delay}s` }} />
        ))}
        <g className="sleigh-body" style={{ transformOrigin: '220px 200px' }}>
          <g transform="rotate(12 340 60)">
            <g transform="translate(318 22)">
              <rect width="50" height="46" rx="4" fill="#2f9b68" />
              <rect width="50" height="10.12" rx="4" fill="#fff" opacity=".2" />
              <rect x="36" width="14" height="46" rx="4" fill="#000" opacity=".16" />
              <path d="M25 0V46M0 23H50" stroke="#fff3d6" strokeWidth="7.5" />
              <path d="M25 1C5 -23 -1 -2.3 25 1C45 -23 51 -2.3 25 1Z" fill="#fff3d6" stroke="#0003" strokeWidth="1.5" />
            </g>
          </g>
          <g transform="rotate(-9 270 40)">
            <g transform="translate(258 6)">
              <rect width="56" height="52" rx="4" fill="#3f8fd0" />
              <rect width="56" height="11.44" rx="4" fill="#fff" opacity=".2" />
              <rect x="40.32" width="15.68" height="52" rx="4" fill="#000" opacity=".16" />
              <path d="M28 0V52M0 26H56" stroke="#ffd166" strokeWidth="8.4" />
              <path d="M28 1C5.6 -26 -1.12 -2.6 28 1C50.4 -26 57.12 -2.6 28 1Z" fill="#ffd166" stroke="#0003" strokeWidth="1.5" />
            </g>
          </g>
          <path d="M240 178C224 110 236 62 262 58C296 46 340 52 364 70C392 96 380 140 370 180Z" fill={`url(#${id}-sack)`} />
          <path d="M254 66C292 82 330 78 366 74" stroke="#ffd166" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M266 92C260 116 262 140 266 160M318 94C322 116 320 136 316 154" stroke="#4e2c15" strokeWidth="4" fill="none" opacity=".45" strokeLinecap="round" />
          {driver === 'quizmaster' ? <QuizmasterDriver /> : <Santa id={id} />}
          <path d="M40 150C70 176 130 184 210 176C300 168 350 140 372 84C380 62 410 60 414 84C420 150 396 232 330 240H130C70 238 40 200 40 150Z" fill={`url(#${id}-lack)`} />
          <g clipPath={`url(#${id}-sb)`}>
            <path d="M40 168C100 206 260 206 400 110L414 84L372 84C340 150 250 180 150 180C100 180 60 170 40 150Z" fill="#fff" opacity=".2" />
            <path d="M60 216C160 248 320 238 404 170L400 250H60Z" fill="#4c0510" opacity=".5" />
            <g className="sleigh-shine"><path d="M20 60L70 60L20 260H-40Z" fill="#fff" opacity=".5" /></g>
          </g>
          <path d="M118 212C140 188 166 190 170 206C172 218 156 220 156 208M250 204C228 184 202 190 200 206C200 218 214 218 213 208M278 206C300 180 330 170 340 182C344 194 330 198 328 188" stroke={`url(#${id}-gold)`} strokeWidth="4.5" fill="none" strokeLinecap="round" />
          <circle cx="185" cy="208" r="5" fill="#ffd98a" />
          <path d="M372 84C350 140 300 168 210 176C130 184 70 176 40 150C32 120 46 92 24 88C4 86 0 110 16 114" stroke="#8d5c10" strokeWidth="13" fill="none" strokeLinecap="round" />
          <path d="M414 84C410 60 380 62 372 84C350 140 300 168 210 176C130 184 70 176 40 150C32 120 46 92 24 88C4 86 0 110 16 114" stroke="#f6c453" strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M366 92C344 138 296 164 210 173C140 180 84 174 50 154" stroke="#fff6cf" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <path d="M134 240L122 268M318 240L330 268" stroke="#d99a2b" strokeWidth="8" strokeLinecap="round" />
          <path d="M26 238C-14 232-18 270 22 272H376C416 272 436 252 434 230" stroke="#8d5c10" strokeWidth="12" fill="none" strokeLinecap="round" />
          <path d="M26 237C-12 232-16 268 22 270H376C414 270 434 251 433 230" stroke="#f6c453" strokeWidth="7" fill="none" strokeLinecap="round" />
          <circle className="sleigh-glow" cx="12" cy="146" r="62" fill={`url(#${id}-lan)`} />
          <path d="M14 114V126" stroke="#f6c453" strokeWidth="3" />
          <path d="M4 128H24L28 160H0Z" fill="#fff1b5" stroke="#a8721a" strokeWidth="3" />
          <path d="M2 128L14 118L26 128Z" fill="#c98a1d" />
        </g>
      </g>
    </svg>
  );
}
