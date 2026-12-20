import { Cheeks, Eyes, TEAM_FILL } from './parts';

/** Tomten: kliver upp underifrån och höjer näven. Vantarna är i lagfärgen. */
export function Tomte() {
  return (
    <>
      <defs>
        <linearGradient id="mt-coat" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ef4450" /><stop offset="1" stopColor="#8f1220" /></linearGradient>
        <linearGradient id="mt-skin" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffe0c4" /><stop offset="1" stopColor="#eba982" /></linearGradient>
        <linearGradient id="mt-fur" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffffff" /><stop offset="1" stopColor="#c6d8e6" /></linearGradient>
        <linearGradient id="mt-gold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff0a8" /><stop offset="1" stopColor="#c07d18" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        <path d="M132 326H190V358H132ZM210 326H268V358H210Z" fill="#7d0f1b" />
        <path d="M126 346H192V380H112C104 362 112 350 126 346ZM274 346H208V380H288C296 362 288 350 274 346Z" fill="#24130d" />
        <path d="M122 342H194V354H122ZM206 342H278V354H206Z" fill="url(#mt-fur)" />
        <path d="M200 196C276 196 312 256 306 330C270 346 130 346 94 330C88 256 124 196 200 196Z" fill="url(#mt-coat)" />
        <path d="M112 300C112 262 124 240 140 226" stroke="#ff9a94" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".5" />
        <path d="M186 240H214V336H186Z" fill="url(#mt-fur)" />
        <path d="M94 284C160 302 240 302 306 284L307 306C240 324 160 324 93 306Z" fill="#24130d" />
        <rect x="172" y="284" width="56" height="42" rx="9" fill="url(#mt-gold)" />
        <rect x="184" y="295" width="32" height="20" rx="4" fill="#24130d" />
        <path d="M92 322C160 342 240 342 308 322C318 330 316 344 306 348C240 364 160 364 94 348C84 344 82 330 92 322Z" fill="url(#mt-fur)" />
        {/* Armen i sidan. */}
        <g className="mf-side">
          <path d="M122 232C84 244 72 270 92 292" stroke="#b71d2b" strokeWidth="38" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M82 288L108 272" stroke="#eef5fa" strokeWidth="17" strokeLinecap="round" />
          <circle cx="106" cy="296" r="21" style={TEAM_FILL} fill="#c33" />
        </g>
        {/* Näven. */}
        <g className="mf-fist" style={{ transformOrigin: '280px 236px' }}>
          <path d="M280 236L318 286" stroke="#cf2735" strokeWidth="40" strokeLinecap="round" />
          <path d="M308 300L336 280" stroke="#eef5fa" strokeWidth="18" strokeLinecap="round" />
          <circle cx="336" cy="310" r="27" style={TEAM_FILL} fill="#c33" />
          <path d="M324 318C330 326 342 326 350 318M320 296C312 292 308 300 313 308" stroke="#000" strokeWidth="5" fill="none" opacity=".25" strokeLinecap="round" />
        </g>
        <g className="mf-head" style={{ transformOrigin: '200px 220px' }}>
          <g transform="translate(26 4) scale(.62)">
            <circle cx="172" cy="226" r="19" fill="#eba982" />
            <circle cx="388" cy="226" r="19" fill="#eba982" />
            <ellipse cx="280" cy="212" rx="108" ry="98" fill="url(#mt-skin)" />
            <path d="M166 216C150 260 152 300 176 326C186 366 226 400 280 412C334 400 374 366 384 326C408 300 410 260 394 216C384 250 350 262 280 258C210 262 176 250 166 216Z" fill="url(#mt-fur)" />
            <path d="M212 286C210 310 222 332 236 346M248 298C244 324 254 350 270 368M312 298C316 324 306 350 292 368M348 286C350 310 338 332 324 346" stroke="#a9c0d1" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".75" />
            <path d="M240 262C252 300 308 300 320 262Z" fill="#7c1d29" />
            <path d="M260 282C270 291 290 291 300 282C290 274 270 274 260 282Z" fill="#e8747a" />
            <path d="M280 244C256 222 222 226 206 246C194 258 180 256 174 246C176 276 206 286 234 280C258 276 272 264 280 252C288 264 302 276 326 280C354 286 384 276 386 246C380 256 366 258 354 246C338 226 304 222 280 244Z" fill="#fff" />
            <Cheeks x1={206} x2={354} y={224} r={22} fill="#f0705f" />
            <ellipse cx="280" cy="226" rx="26" ry="21" fill="#e9705f" />
            <ellipse cx="272" cy="218" rx="8" ry="5" fill="#ffd0c2" />
            <Eyes x1={238} x2={322} y={188} r={20} lid="#f3bd98" />
            <path d="M206 160C220 146 244 148 258 162M302 162C316 148 340 146 354 160" stroke="#fff" strokeWidth="14" fill="none" strokeLinecap="round" />
            <path d="M168 136C168 60 220 18 290 20C350 22 392 70 394 136Z" fill="url(#mt-coat)" />
            <path d="M196 110C200 72 226 46 258 38" stroke="#ff9a94" strokeWidth="7" fill="none" opacity=".55" strokeLinecap="round" />
            <path d="M290 20C370 14 432 62 438 134C420 102 396 90 366 92C350 74 320 50 290 20Z" fill="#c22533" />
            <circle cx="440" cy="146" r="27" fill="url(#mt-fur)" />
            <path d="M160 120C196 98 364 98 400 120C420 134 414 162 392 160C350 146 210 146 168 160C146 162 140 134 160 120Z" fill="url(#mt-fur)" />
          </g>
        </g>
      </g>
    </>
  );
}
