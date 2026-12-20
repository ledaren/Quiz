import { Cheeks, Eyes, TEAM_FILL } from './parts';

/** Snögubben: rullar ihop av tre klot och lyfter på hatten. Halsduken är i lagfärgen. */
export function Snowman() {
  return (
    <>
      <defs>
        <radialGradient id="sn-ball" cx=".36" cy=".28" r=".8"><stop stopColor="#ffffff" /><stop offset=".6" stopColor="#e2eef7" /><stop offset="1" stopColor="#9dbcd4" /></radialGradient>
        <linearGradient id="sn-hat" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#5d5268" /><stop offset="1" stopColor="#241c2c" /></linearGradient>
        <linearGradient id="sn-nose" x1="0" y1="0" x2="1" y2="0"><stop stopColor="#e8641b" /><stop offset="1" stopColor="#ffab4d" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        <g className="mf-pop mf-side" style={{ transformOrigin: '150px 200px' }}>
          <path d="M160 204C120 204 92 224 62 256M86 232L54 226M78 240L72 270" stroke="#8d5835" strokeWidth="12" fill="none" strokeLinecap="round" />
        </g>
        <g className="mf-tip" style={{ transformOrigin: '230px 200px' }}>
          <path d="M228 206C310 196 320 130 276 70M284 84L302 60M288 92L316 88" stroke="#8d5835" strokeWidth="12" fill="none" strokeLinecap="round" />
        </g>
        <g className="mf-ball1" style={{ transformOrigin: '200px 292px' }}>
          <circle cx="200" cy="292" r="90" fill="url(#sn-ball)" />
          <circle cx="200" cy="282" r="9" fill="#2b2230" /><circle cx="200" cy="324" r="9" fill="#2b2230" />
        </g>
        <g className="mf-ball2" style={{ transformOrigin: '200px 188px' }}>
          <circle cx="200" cy="188" r="68" fill="url(#sn-ball)" />
          <circle cx="200" cy="200" r="8" fill="#2b2230" /><circle cx="200" cy="230" r="8" fill="#2b2230" />
        </g>
        <g className="mf-ball3" style={{ transformOrigin: '200px 100px' }}>
          <circle cx="200" cy="100" r="60" fill="url(#sn-ball)" />
          <Cheeks x1={160} x2={240} y={116} r={12} />
          <Eyes x1={178} x2={222} y={92} r={13} lid="#d3e3ef" />
          <path d="M166 124C178 148 222 148 234 124" stroke="#2b2230" strokeWidth="8" fill="none" strokeLinecap="round" strokeDasharray="1 13" />
          <path d="M200 102C216 102 244 110 258 120C240 124 214 124 200 118C192 114 192 104 200 102Z" fill="url(#sn-nose)" />
        </g>
        <g className="mf-pop" style={{ transformOrigin: '200px 154px' }}>
          <path d="M144 142C170 164 230 164 256 142C266 152 266 166 256 174C226 192 174 192 144 174C134 166 134 152 144 142Z" style={TEAM_FILL} fill="#c33" />
          <path d="M152 170L136 238C146 246 164 248 174 242L182 178Z" style={TEAM_FILL} fill="#c33" />
          <path d="M140 222L177 227M144 206L179 211" stroke="#fff" strokeWidth="6" opacity=".75" />
          <path d="M144 174C174 192 226 192 256 174" stroke="#000" strokeWidth="5" fill="none" opacity=".2" strokeLinecap="round" />
        </g>
        <g className="mf-hat" style={{ transformOrigin: '250px 62px' }}>
          <path d="M152 58L146 -14C170 -24 230 -24 254 -14L248 58Z" fill="url(#sn-hat)" />
          <path d="M150 34L152 60H248L250 34C220 44 180 44 150 34Z" style={TEAM_FILL} fill="#c33" />
          <path d="M122 56C160 70 240 70 278 56C288 60 286 70 276 74C236 86 164 86 124 74C114 70 112 60 122 56Z" fill="url(#sn-hat)" />
          <path d="M162 -4L166 24" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".3" />
        </g>
      </g>
    </>
  );
}
