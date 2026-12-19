import { Cheeks, Eyes, Smile, TEAM_FILL } from './parts';

/** Överarm, underarm och biceps för sig, så att armen kan spännas. Ritas för vänster och speglas för höger. */
const Arm = () => (
  <g className="mf-upper" style={{ transformOrigin: '150px 210px' }}>
    <path d="M154 210L98 212" stroke="#7a431c" strokeWidth="60" strokeLinecap="round" />
    <g className="mf-fore" style={{ transformOrigin: '98px 212px' }}>
      <path d="M98 212L50 194" stroke="#7a431c" strokeWidth="60" strokeLinecap="round" />
      <path d="M98 212L50 194" stroke="#c17a3d" strokeWidth="48" strokeLinecap="round" />
      <path d="M60 174Q52 184 60 192T54 212" stroke="#fff8ec" strokeWidth="7" fill="none" strokeLinecap="round" />
    </g>
    <ellipse className="mf-bicep" cx="118" cy="190" rx="30" ry="24" fill="#d18d50" style={{ transformOrigin: '118px 204px' }} />
    <path d="M154 210L98 212" stroke="#c17a3d" strokeWidth="48" strokeLinecap="round" />
  </g>
);

const BODY = 'M146 176C142 226 136 248 120 292L102 346C96 370 114 380 138 380C158 380 166 372 172 354L188 308Q200 292 212 308L228 354C234 372 242 380 262 380C286 380 304 370 298 346L280 292C264 248 258 226 254 176Z';
const BOW = 'M200 196C176 170 146 172 146 196C146 220 176 222 200 196C224 222 254 220 254 196C254 172 224 170 200 196Z';

/** Pepparkakan: snurrar in som ett hjul och spänner armarna. Flugan och knapparna är i lagfärgen. */
export function Gingerbread() {
  return (
    <>
      <defs>
        <linearGradient id="pk-dough" x1="0" y1="20" x2="0" y2="380" gradientUnits="userSpaceOnUse"><stop stopColor="#dc9a5b" /><stop offset="1" stopColor="#a9632c" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 210px' }}>
        <Arm />
        <g transform="translate(400 0) scale(-1 1)"><Arm /></g>
        <path d={BODY} fill="#7a431c" stroke="#7a431c" strokeWidth="10" strokeLinejoin="round" />
        <circle cx="200" cy="106" r="89" fill="#7a431c" />
        <path d={BODY} fill="url(#pk-dough)" />
        <circle cx="200" cy="106" r="83" fill="url(#pk-dough)" />
        <path d="M150 52Q160 34 172 44T196 36T222 42T250 54" stroke="#fff8ec" strokeWidth="9" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M112 338Q122 328 132 338T152 338T170 344M230 344Q238 332 248 338T268 338T288 338" stroke="#fff8ec" strokeWidth="8" fill="none" strokeLinecap="round" />
        <Cheeks x1={144} x2={256} y={128} r={16} />
        <Eyes x1={168} x2={232} y={96} r={17} lid="#bf7c40" />
        <path d="M148 70C156 60 172 60 180 66M220 66C228 60 244 60 252 70" stroke="#fff8ec" strokeWidth="7" fill="none" strokeLinecap="round" />
        <Smile x={200} y={130} s={.9} />
        <path d={BOW} style={TEAM_FILL} fill="#c33" />
        <path d={BOW} fill="none" stroke="#fff8ec" strokeWidth="5" />
        <circle cx="200" cy="196" r="12" fill="#fff8ec" />
        <circle cx="200" cy="240" r="13" style={TEAM_FILL} fill="#c33" /><circle cx="200" cy="276" r="13" style={TEAM_FILL} fill="#c33" />
        <path d="M194 236Q198 232 203 234M194 272Q198 268 203 270" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity=".8" />
      </g>
    </>
  );
}
