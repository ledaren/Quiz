import { Eyes, TEAM_FILL } from './parts';

const Leg = ({ x, y, far, cls }: { x: number; y: number; far?: boolean; cls: string }) => (
  <g className={cls} style={{ transformOrigin: `${x}px ${y}px` }}>
    <path d={`M${x - 17} ${y - 10}C${x - 16} ${y + 30} ${x - 10} ${y + 60} ${x - 10} ${y + 92}H${x + 10}C${x + 10} ${y + 60} ${x + 18} ${y + 30} ${x + 19} ${y - 10}Z`} fill={far ? '#5c3421' : 'url(#re-fur)'} />
    <path d={`M${x - 12} ${y + 88}H${x + 12}L${x + 15} ${y + 110}H${x - 16}Z`} fill="#24130d" />
  </g>
);

/** Renen: galopperar in, skrapar med hoven och kastar med hornen. */
export function Reindeer() {
  return (
    <>
      <defs>
        <linearGradient id="re-fur" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#cf8a55" /><stop offset="1" stopColor="#80492b" /></linearGradient>
        <linearGradient id="re-ant" x1="0" y1="10" x2="0" y2="80" gradientUnits="userSpaceOnUse"><stop stopColor="#fff0cf" /><stop offset="1" stopColor="#b98d5d" /></linearGradient>
        <radialGradient id="re-nose" cx=".38" cy=".32" r=".7"><stop stopColor="#ff9a94" /><stop offset=".45" stopColor="#f0303f" /><stop offset="1" stopColor="#9c0f1e" /></radialGradient>
        <radialGradient id="re-glow"><stop stopColor="#ff5a5f" stopOpacity=".75" /><stop offset="1" stopColor="#ff5a5f" stopOpacity="0" /></radialGradient>
      </defs>
      <g className="mf-body" style={{ transformOrigin: '230px 380px' }}>
        <Leg x={206} y={268} far cls="mf-leg-b" />
        <Leg x={318} y={264} far cls="mf-leg-a" />
        <path d="M346 206C364 182 386 192 376 214C370 230 354 234 342 230Z" fill="#fff0db" />
        <path d="M132 216C160 184 220 196 270 190C322 184 358 208 354 250C350 290 310 296 268 288C226 304 176 306 148 282C128 264 122 234 132 216Z" fill="url(#re-fur)" />
        <path d="M152 280C186 302 232 296 270 286C248 278 188 276 152 280Z" fill="#eac69a" opacity=".8" />
        <path d="M232 198C272 188 322 190 342 216" stroke="#ffe2b4" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".55" />
        <Leg x={178} y={272} cls="mf-leg-a mf-hoof" />
        <Leg x={290} y={270} cls="mf-leg-b" />
        <path d="M112 168C98 226 124 272 162 284C204 270 218 220 204 168Z" fill="url(#re-fur)" />
        <path d="M124 214C120 246 136 270 160 280C174 262 178 236 172 210Z" fill="#fff0db" opacity=".85" />
        {/* Halsduken i lagfärgen. */}
        <path d="M106 196C134 216 182 216 212 194C222 206 220 222 210 230C180 248 134 248 110 232C100 222 98 206 106 196Z" style={TEAM_FILL} fill="#c33" />
        <path d="M110 232C134 248 180 248 210 230" stroke="#000" strokeWidth="5" fill="none" opacity=".22" strokeLinecap="round" />
        <circle cx="160" cy="246" r="15" fill="#ffd257" />
        <path d="M150 248H170M160 248V256" stroke="#8a5a10" strokeWidth="4" strokeLinecap="round" />
        <g className="mf-head" style={{ transformOrigin: '158px 200px' }}>
          <g stroke="url(#re-ant)" fill="none" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round">
            <path d="M128 78C112 54 82 50 70 16M96 48C80 50 64 46 54 36M112 60C112 42 110 30 104 16" />
            <path d="M188 78C204 54 234 50 246 16M220 48C236 50 252 46 262 36M204 60C204 42 206 30 212 16" />
          </g>
          <g className="mf-ear-l" style={{ transformOrigin: '100px 112px' }}>
            <path d="M98 104C70 84 48 90 42 100C54 124 80 130 104 124Z" fill="#8b5433" />
            <path d="M92 108C76 98 60 96 52 101C62 114 80 120 96 118Z" fill="#e0a98c" />
          </g>
          <g className="mf-ear-r" style={{ transformOrigin: '216px 112px' }}>
            <path d="M218 104C246 84 268 90 274 100C262 124 236 130 212 124Z" fill="#8b5433" />
            <path d="M224 108C240 98 256 96 264 101C254 114 236 120 220 118Z" fill="#e0a98c" />
          </g>
          <path d="M158 66C204 66 226 94 222 132C220 176 198 214 158 214C118 214 96 176 94 132C90 94 112 66 158 66Z" fill="url(#re-fur)" />
          <path d="M140 72C146 88 152 92 158 94C166 90 172 84 176 72C164 60 150 62 140 72Z" fill="#6b3f28" />
          <ellipse cx="158" cy="178" rx="50" ry="36" fill="#eac69a" />
          <path d="M132 190C144 206 172 206 184 190" stroke="#6b3f28" strokeWidth="6" fill="none" strokeLinecap="round" />
          <circle className="mf-glow" cx="158" cy="160" r="54" fill="url(#re-glow)" />
          <ellipse cx="158" cy="160" rx="24" ry="20" fill="url(#re-nose)" />
          <Eyes x1={132} x2={184} y={124} r={14} lid="#b97445" />
          <path d="M112 102C120 94 134 94 142 100M174 100C182 94 196 94 204 102" stroke="#5c3421" strokeWidth="7" fill="none" strokeLinecap="round" />
        </g>
      </g>
    </>
  );
}
