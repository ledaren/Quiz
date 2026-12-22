import { Eyes, TEAM_FILL } from './parts';

/** Räven: smyger in och hoppar fram, blinkar och viftar på svansen. Halsduken är i lagfärgen. */
export function Fox() {
  return (
    <>
      <defs>
        <linearGradient id="ra-fur" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ff9c4a" /><stop offset="1" stopColor="#cc4d16" /></linearGradient>
        <linearGradient id="ra-white" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffffff" /><stop offset="1" stopColor="#f0d9c4" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        <g className="mf-brush" style={{ transformOrigin: '250px 356px' }}>
          <path d="M240 372C300 384 366 350 372 280C376 232 356 196 330 180C328 214 306 226 290 252C270 284 262 320 240 336Z" fill="url(#ra-fur)" />
          <path d="M330 180C356 196 376 232 372 280C352 266 336 270 322 252C314 240 310 232 310 224C322 212 328 200 330 180Z" fill="url(#ra-white)" />
        </g>
        <path d="M200 190C250 190 270 240 282 300C290 344 280 376 254 378H146C120 376 110 344 118 300C130 240 150 190 200 190Z" fill="url(#ra-fur)" />
        <path d="M200 208C232 208 240 248 236 290C232 326 220 344 200 344C180 344 168 326 164 290C160 248 168 208 200 208Z" fill="url(#ra-white)" />
        <path d="M158 270C154 310 156 340 158 366M242 270C246 310 244 340 242 366" stroke="#a83c10" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".6" />
        <path d="M138 380C130 356 148 346 168 348C190 350 196 366 190 380ZM262 380C270 356 252 346 232 348C210 350 204 366 210 380Z" fill="#4a2418" />
        <path d="M134 204C164 226 236 226 266 204C278 216 276 232 264 240C230 260 170 260 136 240C124 232 122 216 134 204Z" style={TEAM_FILL} fill="#c33" />
        <g className="mf-scarf" style={{ transformOrigin: '160px 240px' }}>
          <path d="M146 238L132 304C144 312 162 314 172 308L180 246Z" style={TEAM_FILL} fill="#c33" />
          <path d="M136 286L174 292M139 270L177 276" stroke="#fff" strokeWidth="6" opacity=".75" />
        </g>
        <path d="M136 240C170 260 230 260 264 240" stroke="#000" strokeWidth="5" fill="none" opacity=".22" strokeLinecap="round" />
        <g className="mf-head" style={{ transformOrigin: '200px 214px' }}>
          <g className="mf-ear-l" style={{ transformOrigin: '130px 96px' }}>
            <path d="M96 116C84 70 84 34 96 10C128 22 156 46 172 78Z" fill="url(#ra-fur)" />
            <path d="M108 88C102 64 102 48 106 34C124 44 138 58 148 76Z" fill="#5a2716" />
          </g>
          <g className="mf-ear-r" style={{ transformOrigin: '270px 96px' }}>
            <path d="M304 116C316 70 316 34 304 10C272 22 244 46 228 78Z" fill="url(#ra-fur)" />
            <path d="M292 88C298 64 298 48 294 34C276 44 262 58 252 76Z" fill="#5a2716" />
          </g>
          <path d="M200 62C262 62 306 92 316 148C292 152 280 170 260 188C240 206 218 222 200 222C182 222 160 206 140 188C120 170 108 152 84 148C94 92 138 62 200 62Z" fill="url(#ra-fur)" />
          <path d="M84 148C112 138 146 140 168 164C180 178 190 180 200 180C210 180 220 178 232 164C254 140 288 138 316 148C292 152 280 170 260 188C240 206 218 222 200 222C182 222 160 206 140 188C120 170 108 152 84 148Z" fill="url(#ra-white)" />
          <path d="M148 84C164 74 182 72 196 72" stroke="#ffd2a0" strokeWidth="7" fill="none" strokeLinecap="round" opacity=".7" />
          <Eyes x1={160} x2={240} y={128} r={17} lid="#f08236" />
          <g className="mf-wink" style={{ transformOrigin: '240px 106px' }}>
            <ellipse cx="240" cy="129" rx="20" ry="23" fill="#f08236" />
            <path d="M222 132C230 144 250 144 258 132" stroke="#4a2418" strokeWidth="7" fill="none" strokeLinecap="round" />
          </g>
          <path d="M136 102C146 92 162 94 172 102M228 98C240 88 256 88 266 98" stroke="#8a3410" strokeWidth="8" fill="none" strokeLinecap="round" />
          <path d="M166 186C178 206 198 206 200 192C206 206 230 204 240 178" stroke="#4a2418" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M180 168C186 160 214 160 220 168C220 180 208 188 200 188C192 188 180 180 180 168Z" fill="#2b1410" /><ellipse cx="193" cy="169" rx="6" ry="3.5" fill="#fff" opacity=".7" />
        </g>
      </g>
    </>
  );
}
