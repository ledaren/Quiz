import { Cheeks, Eyes, Smile, TEAM_FILL } from './parts';

/** Vänsterbenet i två delar, så att det kan bli hjulbent. Höger är en spegling. */
const Leg = () => (
  <g className="mf-thigh" style={{ transformOrigin: '176px 288px' }}>
    <path d="M176 286V328" stroke="#f4ead8" strokeWidth="26" strokeLinecap="round" />
    <path d="M163 306H189" stroke="#b3202e" strokeWidth="8" />
    <g className="mf-shin" style={{ transformOrigin: '176px 328px' }}>
      <path d="M176 328V360" stroke="#f4ead8" strokeWidth="24" strokeLinecap="round" />
      <path d="M164 326H188M164 344H188" stroke="#b3202e" strokeWidth="8" />
      <path d="M190 354C194 366 194 374 190 380H136C122 380 116 366 126 358C144 362 156 350 190 354Z" fill="#8a5730" />
      <path d="M132 364C148 366 160 358 184 360" stroke="#d79a62" strokeWidth="4" fill="none" strokeLinecap="round" />
    </g>
  </g>
);

const Arm = ({ cls }: { cls: string }) => (
  <g className={cls} style={{ transformOrigin: '150px 212px' }}>
    <path d="M150 214C132 230 118 246 108 266" stroke="#4d6b88" strokeWidth="30" fill="none" strokeLinecap="round" />
    <circle cx="102" cy="278" r="18" fill="#f0b08a" />
    <path d="M94 258L120 272" stroke="#f4ead8" strokeWidth="11" strokeLinecap="round" />
  </g>
);

/** Nissen: skuttar in och dansar hjulbent. Luvan är i lagfärgen. */
export function Nisse() {
  return (
    <>
      <defs>
        <linearGradient id="ni-coat" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#7b9cbc" /><stop offset="1" stopColor="#36506b" /></linearGradient>
        <linearGradient id="ni-skin" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe0c4" /><stop offset="1" stopColor="#eba982" /></linearGradient>
        <linearGradient id="ni-hair" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffd77a" /><stop offset="1" stopColor="#d4912f" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        <Leg />
        <g transform="translate(400 0) scale(-1 1)"><Leg /></g>
        <Arm cls="mf-arm-l" />
        <g transform="translate(400 0) scale(-1 1)"><Arm cls="mf-arm-r" /></g>
        <path d="M200 190C244 190 258 220 266 262L274 298C240 316 160 316 126 298L134 262C142 220 156 190 200 190Z" fill="url(#ni-coat)" />
        <path d="M130 264C170 276 230 276 270 264L273 282C230 294 170 294 127 282Z" fill="#4a2c18" />
        <rect x="184" y="264" width="32" height="28" rx="6" fill="#f3b62f" /><rect x="192" y="271" width="16" height="14" rx="3" fill="#4a2c18" />
        <path d="M126 124C92 112 78 118 76 130C88 156 112 162 134 152Z" fill="#eba982" />
        <path d="M274 124C308 112 322 118 324 130C312 156 288 162 266 152Z" fill="#eba982" />
        <path d="M128 110C112 150 116 180 130 192C140 186 146 176 150 160L250 160C254 176 260 186 270 192C284 180 288 150 272 110Z" fill="url(#ni-hair)" />
        <path d="M200 84C248 84 266 110 264 142C262 184 236 210 200 210C164 210 138 184 136 142C134 110 152 84 200 84Z" fill="url(#ni-skin)" />
        <Cheeks x1={154} x2={246} y={166} r={15} />
        <Eyes x1={174} x2={226} y={136} r={15} lid="#f3bd98" />
        <Smile x={200} y={174} s={.72} />
        <ellipse cx="200" cy="158" rx="17" ry="14" fill="#e58a6c" /><ellipse cx="194" cy="153" rx="5" ry="3.5" fill="#ffd0c2" />
        <g className="mf-cap" style={{ transformOrigin: '200px 100px' }}>
          <path d="M128 98C138 40 180 2 238 -14C280 -24 304 2 298 34C284 16 266 14 252 24C268 50 274 76 274 98C226 110 174 110 128 98Z" style={TEAM_FILL} fill="#c33" />
          <path d="M252 24C238 30 224 30 212 24M262 48C246 56 230 56 216 50" stroke="#000" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".2" />
          <path d="M150 80C160 48 184 24 212 8" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".35" />
          <circle cx="298" cy="42" r="17" fill="#ffd257" /><path d="M289 46H307M298 46V54" stroke="#8a5a10" strokeWidth="4" strokeLinecap="round" />
          <path d="M122 88C170 102 230 102 278 88C288 94 288 110 278 114C230 128 170 128 122 114C112 110 112 94 122 88Z" style={TEAM_FILL} fill="#c33" />
          <path d="M122 88C170 102 230 102 278 88C288 94 288 110 278 114C230 128 170 128 122 114C112 110 112 94 122 88Z" fill="#fff" opacity=".3" />
        </g>
      </g>
    </>
  );
}
