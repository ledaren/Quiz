import { Eyes, TEAM_FILL } from './parts';

/** Vänstervingen. Höger är en spegling. */
const Wing = () => (
  <g className="mf-owing" style={{ transformOrigin: '112px 208px' }}>
    <path d="M124 190C84 196 54 238 50 296C48 316 62 320 72 308C70 326 86 332 96 316C98 332 114 330 120 314C134 284 140 244 138 210Z" fill="url(#ug-wing)" />
    <path d="M72 308C74 290 80 274 88 262M96 316C98 298 104 280 110 268" stroke="#3d2415" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".55" />
  </g>
);

/** Ugglan: flyger in och landar, vrider på huvudet och breder ut vingarna. Mössan är i lagfärgen. */
export function Owl() {
  return (
    <>
      <defs>
        <linearGradient id="ug-fur" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#b98457" /><stop offset="1" stopColor="#6d4325" /></linearGradient>
        <linearGradient id="ug-wing" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#8f5d38" /><stop offset="1" stopColor="#54301a" /></linearGradient>
        <linearGradient id="ug-belly" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff3dc" /><stop offset="1" stopColor="#dcb98e" /></linearGradient>
        <linearGradient id="ug-beak" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffd257" /><stop offset="1" stopColor="#df7f17" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 380px' }}>
        <path d="M140 374C136 356 150 350 158 360C162 348 176 348 178 360C188 352 198 360 192 376C174 384 152 384 140 374ZM260 374C264 356 250 350 242 360C238 348 224 348 222 360C212 352 202 360 208 376C226 384 248 384 260 374Z" fill="url(#ug-beak)" />
        <Wing />
        <g transform="translate(400 0) scale(-1 1)"><Wing /></g>
        <path d="M200 150C268 150 300 200 298 266C296 334 254 366 200 366C146 366 104 334 102 266C100 200 132 150 200 150Z" fill="url(#ug-fur)" />
        <path d="M200 206C244 206 262 236 260 278C258 324 232 348 200 348C168 348 142 324 140 278C138 236 156 206 200 206Z" fill="url(#ug-belly)" />
        <path d="M164 262Q174 276 184 262M190 262Q200 276 210 262M216 262Q226 276 236 262M177 288Q187 302 197 288M203 288Q213 302 223 288M190 314Q200 328 210 314" stroke="#a9774a" strokeWidth="6" fill="none" strokeLinecap="round" />
        <g className="mf-head" style={{ transformOrigin: '200px 136px' }}>
          <path d="M104 96C84 66 80 44 84 26C112 32 138 46 150 64ZM296 96C316 66 320 44 316 26C288 32 262 46 250 64Z" fill="url(#ug-wing)" />
          <path d="M200 48C272 48 306 88 306 136C306 192 262 224 200 224C138 224 94 192 94 136C94 88 128 48 200 48Z" fill="url(#ug-fur)" />
          <circle cx="152" cy="138" r="50" fill="url(#ug-belly)" /><circle cx="248" cy="138" r="50" fill="url(#ug-belly)" />
          <Eyes x1={156} x2={244} y={138} r={30} lid="#a06c42" />
          <path d="M106 100C120 84 148 82 176 104M294 100C280 84 252 82 224 104" stroke="#54301a" strokeWidth="10" fill="none" strokeLinecap="round" />
          <path d="M200 144C216 148 220 162 214 174C210 184 204 192 200 196C196 192 190 184 186 174C180 162 184 148 200 144Z" fill="url(#ug-beak)" />
          <path d="M122 76C126 26 160 2 200 2C240 2 274 26 278 76C230 60 170 60 122 76Z" style={TEAM_FILL} fill="#c33" />
          <path d="M162 22C152 34 148 46 147 60M200 12V54M238 22C248 34 252 46 253 60" stroke="#000" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".18" />
          <path d="M116 64C166 42 234 42 284 64C294 72 292 88 282 92C234 72 166 72 118 92C108 88 106 72 116 64Z" fill="#fff6e6" />
          <circle cx="200" cy="0" r="20" fill="#fff6e6" />
        </g>
      </g>
    </>
  );
}
