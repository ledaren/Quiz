import { Eyes, TEAM_FILL } from './parts';

/** Bjällran: svingar in från taket och ringer så att scenen skakar. */
export function Bell() {
  return (
    <>
      <defs>
        <linearGradient id="bj-gold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0a8" /><stop offset=".45" stopColor="#f3b62f" /><stop offset="1" stopColor="#a8650f" /></linearGradient>
        <linearGradient id="bj-rim" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe27c" /><stop offset="1" stopColor="#b87514" /></linearGradient>
        <radialGradient id="bj-clap" cx=".35" cy=".3" r=".75"><stop stopColor="#ffe9a6" /><stop offset="1" stopColor="#8c5210" /></radialGradient>
      </defs>
      <g className="mf-rings" fill="none" stroke="#ffe27c" strokeWidth="9" strokeLinecap="round">
        <path d="M40 190C24 224 24 262 40 296M360 190C376 224 376 262 360 296" />
        <path d="M10 168C-16 218 -16 270 10 320M390 168C416 218 416 270 390 320" />
      </g>
      <g className="mf-body" style={{ transformOrigin: '200px 44px' }}>
        <g className="mf-clapper" style={{ transformOrigin: '200px 120px' }}>
          <path d="M200 290V340" stroke="#8c5210" strokeWidth="12" strokeLinecap="round" />
          <circle cx="200" cy="350" r="30" fill="url(#bj-clap)" />
        </g>
        <circle cx="200" cy="52" r="22" fill="none" stroke="url(#bj-rim)" strokeWidth="13" />
        <path d="M200 70C262 70 290 116 294 178C298 240 312 272 340 296C344 306 340 312 330 312H70C60 312 56 306 60 296C88 272 102 240 106 178C110 116 138 70 200 70Z" fill="url(#bj-gold)" />
        <path d="M134 130C124 164 126 214 112 254" stroke="#fffbe0" strokeWidth="13" fill="none" strokeLinecap="round" opacity=".8" />
        <path d="M60 288C56 288 48 296 48 306C48 318 56 324 68 324H332C344 324 352 318 352 306C352 296 344 288 340 288C300 300 100 300 60 288Z" fill="url(#bj-rim)" />
        <circle cx="144" cy="226" r="17" fill="#ff8d5c" opacity=".55" />
        <circle cx="256" cy="226" r="17" fill="#ff8d5c" opacity=".55" />
        <Eyes x1={166} x2={234} y={188} r={19} lid="#e0a42a" />
        <path d="M148 158C156 148 172 148 180 154M220 154C228 148 244 148 252 158" stroke="#7c4a0c" strokeWidth="8" fill="none" strokeLinecap="round" />
        <path d="M162 228C176 270 224 270 238 228C216 238 184 238 162 228Z" fill="#6e2413" />
        <path d="M182 252C192 262 208 262 218 252C208 246 192 246 182 252Z" fill="#f0736a" />
        {/* Rosetten i lagfärgen. */}
        <path d="M200 92C166 54 108 52 106 88C106 128 164 124 200 100Z" style={TEAM_FILL} fill="#c33" />
        <path d="M200 92C234 54 292 52 294 88C294 128 236 124 200 100Z" style={TEAM_FILL} fill="#c33" />
        <path d="M186 98C160 98 134 90 122 86M214 98C240 98 266 90 278 86" stroke="#000" strokeWidth="5" fill="none" opacity=".22" strokeLinecap="round" />
        <rect x="180" y="78" width="40" height="36" rx="12" style={TEAM_FILL} fill="#c33" />
        <rect x="180" y="78" width="40" height="36" rx="12" fill="#fff" opacity=".28" />
      </g>
    </>
  );
}
