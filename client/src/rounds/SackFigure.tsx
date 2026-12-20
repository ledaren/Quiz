import { useId, type ComponentType } from 'react';
import { mascotEmoji } from '@julquiz/shared';
import { FIGURES } from '../mascots/MascotFigure';

export type SackState = 'open' | 'tied' | 'burst';

/** Maskoten inuti säckens bild. Saknas teckningen visas emojin. */
function Mascot({ id, at }: { id?: string; at: string }) {
  const Figure = id ? (FIGURES as Record<string, ComponentType | undefined>)[id] : undefined;
  if (Figure) return <g transform={at}><g className={`mf mf-${id}`}><Figure /></g></g>;
  const emoji = mascotEmoji(id);
  return emoji ? <g transform={at}><text x="200" y="250" textAnchor="middle" fontSize="230">{emoji}</text></g> : null;
}

function Parcel({ fill, x, y, turn }: { fill: string; x: number; y: number; turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <rect width="58" height="54" rx="6" fill={fill} />
      <path d="M29 0V54M0 27H58" stroke="#fff3d6" strokeWidth="9" />
      <path d="M29 1C8 -26 -2 -3 29 1C54 -26 60 -3 29 1Z" fill="#fff3d6" />
    </g>
  );
}

/** Lagets säck i Tomtens säck: öppen med maskoten i, knuten när laget har stannat, i trasor när den spruckit. */
export function SackFigure({ mascot, pot, state }: { mascot?: string; pot: number; state: SackState }) {
  const tyg = `sack-tyg-${useId().replace(/[^\w-]/g, '')}`;
  const cloth = `url(#${tyg})`;
  const label = { textAnchor: 'middle' as const, fontFamily: 'var(--display)', fontSize: pot > 99 ? 46 : 56 };
  return (
    <svg className={`sack-fig sack-fig-${state}`} viewBox="36 0 328 420" aria-hidden>
      <defs><linearGradient id={tyg} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d08c4d" /><stop offset="1" stopColor="#75421f" /></linearGradient></defs>
      {state === 'open' && <>
        <Mascot id={mascot} at="translate(62 0) scale(.69)" />
        <Parcel fill="#2f9b68" x={62} y={168} turn={-14} />
        <Parcel fill="#4aa3ff" x={282} y={158} turn={12} />
        <path d="M70 214C110 236 290 236 330 214C372 280 384 360 346 404C300 420 100 420 54 404C16 360 28 280 70 214Z" fill={cloth} />
        <path d="M62 206C110 236 290 236 338 206C350 218 346 236 334 242C284 262 116 262 66 242C54 236 50 218 62 206Z" fill="#e0a668" stroke="#75421f" strokeWidth="4" />
        <g transform="rotate(-5 200 330)">
          <rect x="112" y="284" width="176" height="88" rx="14" fill="#fff6dc" stroke="#75421f" strokeWidth="5" />
          <text x="200" y="348" fill="#8f1220" {...label}>{pot} p</text>
        </g>
      </>}
      {state === 'tied' && <>
        <path d="M164 232C150 212 170 206 200 208C230 206 250 212 236 232C300 250 352 300 350 360C348 400 320 410 200 410C80 410 52 400 50 360C48 300 100 250 164 232Z" fill={cloth} />
        <Mascot id={mascot} at="translate(82 -14) scale(.59)" />
        <path d="M200 238C160 206 128 220 136 238C142 254 176 252 200 238C240 206 272 220 264 238C258 254 224 252 200 238Z" fill="#ffd257" stroke="#a8650f" strokeWidth="4" />
        <circle cx="200" cy="238" r="12" fill="#ffe99a" stroke="#a8650f" strokeWidth="4" />
        <rect x="112" y="290" width="176" height="84" rx="14" fill="#2f9b68" stroke="#fff6dc" strokeWidth="6" />
        <text x="200" y="352" fill="#fff" {...label}>{pot} p</text>
      </>}
      {state === 'burst' && <>
        <Mascot id={mascot} at="translate(80 110) scale(.6)" />
        <path d="M40 404C50 360 84 330 112 356L132 326L158 366L188 336L210 372L244 330L262 362L298 334C340 350 356 380 362 404C300 418 100 418 40 404Z" fill={cloth} stroke="#75421f" strokeWidth="4" strokeLinejoin="round" />
        <Parcel fill="#4aa3ff" x={42} y={340} turn={-24} />
        <Parcel fill="#2f9b68" x={300} y={352} turn={18} />
        <rect x="130" y="372" width="140" height="42" rx="10" fill="#8f1220" />
        <text x="200" y="403" textAnchor="middle" fontFamily="var(--body)" fontWeight="800" fontSize="30" fill="#fff">Tom</text>
      </>}
    </svg>
  );
}
