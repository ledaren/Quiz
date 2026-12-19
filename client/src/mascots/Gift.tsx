import { Cheeks, Eyes, Smile, TEAM_FILL } from './parts';

/** Stjärnorna som far ut ur paketet: x, y och färg. */
const BITS: [number, number, string][] = [
  [110, 20, '#ffd257'], [146, -60, '#ff5a5f'], [176, 10, '#5ab8ff'], [204, -90, '#ffd257'], [232, 0, '#7be0a0'], [262, -50, '#ff5a5f'], [292, 24, '#5ab8ff'],
];
const BOX = 'M76 178H324L312 366C311 375 305 380 296 380H104C95 380 89 375 88 366Z';
const LOCK = 'M66 122H334C342 122 346 127 345 134L341 174C340 181 336 184 330 184H70C64 184 60 181 59 174L55 134C54 127 58 122 66 122Z';

/** Julklappen: dunsar ner och locket smäller upp. Pappret är i lagfärgen. */
export function Gift() {
  return (
    <>
      <defs>
        <linearGradient id="kl-shade" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" stopOpacity=".35" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".4" /></linearGradient>
        <linearGradient id="kl-gold" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffeb9c" /><stop offset="1" stopColor="#d08c1c" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        <path d="M78 168H322L314 196H86Z" fill="#1c0a0e" />
        <g className="mf-fx mf-bits">
          {BITS.map(([x, y, c], i) => <path key={i} d={`M${x} ${y + 40}l8 16 18 3 -13 12 3 18 -16 -9 -16 9 3 -18 -13 -12 18 -3Z`} fill={c} />)}
        </g>
        <path d={BOX} style={TEAM_FILL} fill="#c33" />
        <path d={BOX} fill="url(#kl-shade)" />
        <path d="M100 178H136L142 380H112ZM264 178H300L288 380H258Z" fill="url(#kl-gold)" />
        <Cheeks x1={160} x2={240} y={290} r={14} />
        <Eyes x1={172} x2={228} y={250} r={20} lid="#f3d9b0" />
        <path d="M152 220C160 210 174 210 184 216M216 216C226 210 240 210 248 220" stroke="#2b1410" strokeWidth="8" fill="none" strokeLinecap="round" />
        <Smile x={200} y={290} s={.95} />
        <g className="mf-lock" style={{ transformOrigin: '316px 176px' }}>
          <path d="M200 112C160 60 98 58 98 94C98 128 160 134 200 116ZM200 112C240 60 302 58 302 94C302 128 240 134 200 116Z" fill="url(#kl-gold)" />
          <path d="M184 108C160 84 124 80 120 94C122 108 158 114 184 108ZM216 108C240 84 276 80 280 94C278 108 242 114 216 108Z" fill="#9a6410" />
          <path d={LOCK} style={TEAM_FILL} fill="#c33" />
          <path d={LOCK} fill="url(#kl-shade)" />
          <path d="M96 122H134L136 184H98ZM266 122H304L302 184H264Z" fill="url(#kl-gold)" />
          <path d="M64 181H336" stroke="#000" strokeWidth="6" opacity=".25" />
          <rect x="178" y="88" width="44" height="38" rx="13" fill="url(#kl-gold)" />
        </g>
      </g>
    </>
  );
}
