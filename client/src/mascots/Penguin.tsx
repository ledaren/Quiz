import { Eyes, TEAM_FILL } from './parts';

/** Pingvinen: magglider in och reser sig, flaxar och trummar sig på bröstet. */
export function Penguin() {
  return (
    <>
      <defs>
        <linearGradient id="pi-coat" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#4a6285" /><stop offset="1" stopColor="#16233a" /></linearGradient>
        <linearGradient id="pi-belly" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffffff" /><stop offset="1" stopColor="#c9dcea" /></linearGradient>
        <linearGradient id="pi-beak" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ffc24a" /><stop offset="1" stopColor="#e07a1c" /></linearGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '200px 360px' }}>
        <path d="M112 372C112 350 138 342 158 346C180 350 190 362 186 376C160 384 130 384 112 372Z" fill="url(#pi-beak)" />
        <path d="M288 372C288 350 262 342 242 346C220 350 210 362 214 376C240 384 270 384 288 372Z" fill="url(#pi-beak)" />
        <path d="M200 26C268 26 304 76 302 138C328 190 326 300 292 342C270 366 130 366 108 342C74 300 72 190 98 138C96 76 132 26 200 26Z" fill="url(#pi-coat)" />
        <path d="M120 112C126 70 152 46 184 40" stroke="#93acd0" strokeWidth="7" fill="none" strokeLinecap="round" opacity=".6" />
        <path d="M200 184C252 184 280 222 276 276C272 326 240 348 200 348C160 348 128 326 124 276C120 222 148 184 200 184Z" fill="url(#pi-belly)" />
        <path d="M200 100C176 62 124 72 122 124C122 164 158 184 200 184C242 184 278 164 278 124C276 72 224 62 200 100Z" fill="url(#pi-belly)" />
        <circle cx="142" cy="152" r="15" fill="#ff9d8c" opacity=".65" />
        <circle cx="258" cy="152" r="15" fill="#ff9d8c" opacity=".65" />
        <Eyes x1={166} x2={234} y={118} r={17} lid="#e4eef6" />
        <path d="M180 154C188 178 212 178 220 154C208 159 192 159 180 154Z" fill="#a83a22" />
        <path d="M172 144C182 132 218 132 228 144C222 152 212 156 200 156C188 156 178 152 172 144Z" fill="url(#pi-beak)" />
        {/* Halsduken i lagfärgen. */}
        <path d="M108 180C140 208 260 208 292 180C302 192 300 206 290 214C252 238 148 238 110 214C100 206 98 192 108 180Z" style={TEAM_FILL} fill="#c33" />
        <path d="M110 214C148 238 252 238 290 214" stroke="#000" strokeWidth="5" fill="none" opacity=".22" strokeLinecap="round" />
        <g className="mf-scarf" style={{ transformOrigin: '250px 216px' }}>
          <path d="M236 216C262 212 274 222 276 240L284 296C268 304 250 302 242 296Z" style={TEAM_FILL} fill="#c33" />
          <path d="M241 280L281 280M239 264L279 264" stroke="#fff" strokeWidth="6" opacity=".75" />
        </g>
        <g className="mf-wing-l" style={{ transformOrigin: '104px 196px' }}>
          <path d="M112 180C84 190 56 240 54 286C54 304 70 308 82 296C104 274 122 240 124 206Z" fill="url(#pi-coat)" />
          <path d="M98 200C80 218 68 246 66 272" stroke="#93acd0" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".5" />
        </g>
        <g className="mf-wing-r" style={{ transformOrigin: '296px 196px' }}>
          <path d="M288 180C316 190 344 240 346 286C346 304 330 308 318 296C296 274 278 240 276 206Z" fill="url(#pi-coat)" />
        </g>
      </g>
    </>
  );
}
