import { Cheeks, Eyes, Smile, TEAM_FILL } from './parts';

const STAR = 'M200 36L249 124L352 145L281 220L294 324L200 280L106 324L119 220L48 145L151 124Z';

/** Stjärnan: faller som ett stjärnfall, snurrar och blixtrar. Stövlarna, flugan och svansen är i lagfärgen. */
export function Star() {
  return (
    <>
      <defs>
        <linearGradient id="st-gold" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff6b8" /><stop offset=".5" stopColor="#ffcb3d" /><stop offset="1" stopColor="#e08a14" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 196px' }}>
        <g className="mf-fx mf-trail">
          <path d="M150 110L-420 -520L110 190Z" style={TEAM_FILL} fill="#c33" opacity=".8" />
          <path d="M190 90L-300 -560L150 140Z" fill="#fff3b0" opacity=".9" />
          <path d="M100 200L-460 -380L96 250Z" fill="#fff3b0" opacity=".6" />
        </g>
        <g className="mf-fx mf-flash" fill="none" stroke="#fffbe0" strokeWidth="12" strokeLinecap="round">
          <path d="M200 -4V-50M318 66L352 28M82 66L48 28M370 226L418 240M30 226L-18 240" />
        </g>
        <g className="mf-spin" style={{ transformOrigin: '200px 196px' }}>
          <path d="M128 304L120 350M272 304L280 350" stroke="#e08a14" strokeWidth="18" strokeLinecap="round" />
          <path d="M104 342H138V380H82C74 366 84 356 104 356ZM296 342H262V380H318C326 366 316 356 296 356Z" style={TEAM_FILL} fill="#c33" />
          <path d="M102 340H140V352H102ZM260 340H298V352H260Z" fill="#fff" opacity=".85" />
          <path d={STAR} fill="#e08a14" stroke="#e08a14" strokeWidth="36" strokeLinejoin="round" />
          <path d={STAR} fill="url(#st-gold)" stroke="#ffd65c" strokeWidth="22" strokeLinejoin="round" />
          <path d="M194 56L166 112M78 148L128 138" stroke="#fffbe0" strokeWidth="9" strokeLinecap="round" opacity=".8" />
          <Cheeks x1={142} x2={258} y={200} r={16} fill="#ff8d5c" />
          <Eyes x1={170} x2={230} y={166} r={19} lid="#f3b62f" />
          <path d="M148 138C156 128 172 128 182 134M218 134C228 128 244 128 252 138" stroke="#a8650f" strokeWidth="7" fill="none" strokeLinecap="round" />
          <Smile x={200} y={200} s={.95} />
          <path d="M200 262C180 240 154 242 154 262C154 282 180 284 200 262C220 284 246 282 246 262C246 242 220 240 200 262Z" style={TEAM_FILL} fill="#c33" />
          <circle cx="200" cy="262" r="11" style={TEAM_FILL} fill="#c33" /><circle cx="200" cy="262" r="11" fill="#fff" opacity=".35" />
        </g>
      </g>
    </>
  );
}
