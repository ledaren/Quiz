import { useId, type ComponentType } from 'react';
import type { MascotId } from '@julquiz/shared';
import { FIGURES, MascotFigure } from './MascotFigure';

/** Vinnarbucklan. Stjärnan är i lagfärgen. Foten står i (x, y). */
function Cup({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const id = `cup-${useId().replace(/\W/g, '')}`;
  const gold = `url(#${id})`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="0"><stop stopColor="#c07d18" /><stop offset=".3" stopColor="#fff2b0" /><stop offset=".62" stopColor="#f5bd3c" /><stop offset="1" stopColor="#a8650f" /></linearGradient></defs>
      <path d="M-56 -128C-104 -132 -104 -66 -44 -62M56 -128C104 -132 104 -66 44 -62" stroke="#c98a1d" strokeWidth="13" fill="none" strokeLinecap="round" />
      <path d="M-62 -146H62C62 -84 42 -50 12 -42V-24H-12V-42C-42 -50 -62 -84 -62 -146Z" fill={gold} />
      <ellipse cx="0" cy="-146" rx="62" ry="11" fill="#8a540c" />
      <ellipse cx="0" cy="-148" rx="62" ry="10" fill="none" stroke="#ffe9a0" strokeWidth="5" />
      <path d="M-30 -26H30L36 -8H-36Z" fill={gold} />
      <rect x="-42" y="-10" width="84" height="20" rx="5" fill="#4a1a14" />
      <path d="M0 -122L8 -104L27 -102L13 -89L17 -70L0 -80L-17 -70L-13 -89L-27 -102L-8 -104Z" style={{ fill: 'var(--team)' }} stroke="#fff6d0" strokeWidth="3" />
      <path className="lift-glint" d="M-40 -150L-34 -134L-18 -128L-34 -122L-40 -106L-46 -122L-62 -128L-46 -134Z" fill="#fff" />
    </g>
  );
}

/**
 * Var varje figur håller bucklan: top är huvudets överkant, (sx, sy) axeln, arm och hand färgerna,
 * out hur långt armbågen går ut och w armens bredd. Renen har inga armar och bär bucklan på hornen.
 */
interface Pose { top: number; sx: number; sy: number; arm: string; hand: string; out: number; w: number }
const TEAM = 'var(--team)';
const POSES: Record<Exclude<MascotId, 'ren'>, Pose> = {
  tomte: { top: 26, sx: 122, sy: 236, arm: '#cf2735', hand: TEAM, out: 62, w: 38 },
  snogubbe: { top: -14, sx: 140, sy: 190, arm: '#8d5835', hand: '#8d5835', out: 70, w: 13 },
  pepparkaka: { top: 26, sx: 142, sy: 212, arm: '#c17a3d', hand: '#c17a3d', out: 66, w: 42 },
  nisse: { top: -2, sx: 150, sy: 224, arm: '#4d6b88', hand: '#f0b08a', out: 58, w: 28 },
  pingvin: { top: 34, sx: 112, sy: 214, arm: '#2b3a5c', hand: '#2b3a5c', out: 50, w: 40 },
  gran: { top: 22, sx: 130, sy: 236, arm: '#1f7a50', hand: '#fff', out: 60, w: 22 },
  stjarna: { top: 26, sx: 110, sy: 196, arm: '#f2b02c', hand: '#fff', out: 44, w: 22 },
  rav: { top: 18, sx: 130, sy: 250, arm: '#e56a26', hand: '#4a2418', out: 128, w: 32 },
  uggla: { top: -12, sx: 116, sy: 212, arm: '#7a4a2a', hand: '#7a4a2a', out: 48, w: 40 },
  klapp: { top: 56, sx: 80, sy: 230, arm: TEAM, hand: '#fff', out: 62, w: 24 },
  bjallra: { top: 30, sx: 126, sy: 214, arm: '#e0a02a', hand: '#fff', out: 46, w: 22 },
};

function Arm({ twigs, p }: { twigs: boolean; p: Pose }) {
  const hx = 148;
  const hy = p.top - 34;
  return (
    <g className="lift-arm" style={{ transformOrigin: `${p.sx}px ${p.sy}px` }}>
      <path d={`M${p.sx} ${p.sy}C${p.sx - p.out} ${p.sy - 40} ${p.sx - p.out} ${hy + 90} ${hx} ${hy}`} style={{ stroke: p.arm }} strokeWidth={p.w} fill="none" strokeLinecap="round" />
      {twigs
        ? <path d={`M${hx} ${hy}l-26 -8M${hx} ${hy}l4 -28`} style={{ stroke: p.hand }} strokeWidth="11" strokeLinecap="round" />
        : <circle cx={hx} cy={hy} r={Math.max(21, p.w * 0.6)} style={{ fill: p.hand }} stroke="#000" strokeOpacity=".2" strokeWidth="3" />}
    </g>
  );
}

/** Maskoten som lyfter vinnarbucklan över huvudet. Figurens egna armar göms (lift i theme.css). Bucklan sticker upp ovanför rutan. */
export function LiftFigure({ id }: { id: string }) {
  const Figure = (FIGURES as Record<string, ComponentType | undefined>)[id];
  if (!Figure) return <MascotFigure id={id} />;
  const p = (POSES as Record<string, Pose | undefined>)[id];
  const arm = p && <Arm twigs={id === 'snogubbe'} p={p} />;
  return (
    <svg className={`mf mf-${id} lift lift-${id}`} viewBox="0 0 400 400" aria-hidden>
      <g className="lift-hop">
        <g className="lift-cup">{p ? <Cup x={200} y={p.top - 8} /> : <Cup x={158} y={62} s={0.95} />}</g>
        {arm}
        {arm && <g transform="translate(400 0) scale(-1 1)">{arm}</g>}
        <Figure />
      </g>
    </svg>
  );
}
