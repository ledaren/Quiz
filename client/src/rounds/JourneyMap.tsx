import { useEffect, useRef, useState } from 'react';
import { sleighFraction, easeInOut, MAP_H, MAP_W, pointAt, ROAD_D, stopFractions } from './journeyRoad';

const DRIVE_MS = 1400;
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Var släden senast stod, per resmål. Spelvyn och facitvyn är olika träd, så kartan monteras om vid facit;
 * minnet gör att släden ändå åker sista biten in i målet i stället för att hoppa dit.
 */
const lastPos = new Map<string, number>();

/** Slädens läge längs vägen; åker mjukt till nytt mål när ledtråden byts. Ett nytt resmål börjar vid starten. */
function useDrive(target: number, key: string) {
  const [f, setF] = useState(() => lastPos.get(key) ?? 0);
  const [driving, setDriving] = useState(false);
  const cur = useRef(f);
  useEffect(() => {
    const from = cur.current;
    const settle = () => { cur.current = target; lastPos.set(key, target); setF(target); };
    if (from === target) { lastPos.set(key, target); return; }
    if (reducedMotion()) { settle(); return; }
    const t0 = performance.now();
    let raf = 0;
    setDriving(true);
    const tick = (now: number) => {
      const t = Math.min((now - t0) / DRIVE_MS, 1);
      cur.current = from + (target - from) * easeInOut(t);
      lastPos.set(key, cur.current);
      setF(cur.current);
      if (t < 1) raf = requestAnimationFrame(tick);
      else setDriving(false);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); setDriving(false); };
  }, [target, key]);
  return { f, driving };
}

const Tree = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} className="jm-tree">
    <path d="M0 -34 L14 -8 L7 -8 L18 10 L-18 10 L-7 -8 L-14 -8 Z" />
    <rect x="-3" y="10" width="6" height="7" className="jm-trunk" />
  </g>
);

const House = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} className="jm-house">
    <rect x="-16" y="-14" width="32" height="22" />
    <path d="M-21 -13 L0 -32 L21 -13 Z" className="jm-roof" />
    <rect x="-5" y="-6" width="10" height="9" className="jm-window" />
  </g>
);

/** Tomtens släde med en ren framför. Ritad kring (0,0) med fronten åt höger och medarna på vägen. */
const Sleigh = () => (
  <g className="jm-sleigh-body">
    <path d="M-12 -17 L27 -15" className="jm-rein" />
    <g className="jm-deer">
      <path d="M19 -10 L14 1 M23 -10 L24 2 M33 -10 L31 2 M36 -11 L42 -2" className="jm-fur-line" />
      <path d="M16 -16 Q26 -20 34 -17 L38 -26 L43 -24 L39 -11 Q28 -5 18 -8 Z" className="jm-fur" />
      <path d="M37 -28 Q42 -31 47 -25 L49 -22 Q47 -19 42 -20 L38 -21 Z" className="jm-fur" />
      <path d="M39 -28 Q35 -32 36 -37 M37 -32 L32 -34 M41 -28 Q41 -33 45 -36" className="jm-antler" />
      <circle cx="15.5" cy="-15" r="2.2" className="jm-white" /><circle cx="49" cy="-22" r="2.2" className="jm-nose" />
    </g>
    <path d="M-43 -15 Q-47 -30 -35 -31 Q-25 -30 -26 -14 Z" className="jm-sack" />
    <path d="M-27 -10 Q-27 -23 -19 -23 Q-11 -22 -10 -10 Z" className="jm-coat" />
    <circle cx="-18" cy="-25" r="5" className="jm-skin" />
    <path d="M-23 -25 Q-18 -22 -13 -25 Q-13 -16 -18 -15 Q-23 -17 -23 -25 Z" className="jm-white" />
    <path d="M-23 -27 Q-20 -36 -27 -36 Q-15 -39 -13 -27 Z" className="jm-coat" />
    <rect x="-24" y="-29" width="12" height="3" rx="1.5" className="jm-white" /><circle cx="-27" cy="-35" r="2" className="jm-white" />
    <path d="M-47 -21 Q-42 -21 -41 -16 Q-39 -12 -30 -12 L-12 -12 Q-6 -12 -5 -19 Q0 -20 0 -15 Q-1 -4 -10 -4 L-34 -4 Q-46 -5 -47 -21 Z" className="jm-paint" />
    <path d="M-35 -4 V2 M-12 -4 V2 M-44 2 H-5 Q3 2 2 -5" className="jm-runner" />
  </g>
);

/**
 * Vart är vi på väg på TV:n: en fiktiv karta där släden åker ett stopp närmare målet för varje ledtråd.
 * Skyltarna vid stoppen visar poängen, så att man ser att det blir billigare ju närmare man kommer.
 */
export function JourneyMap({ step, count, points, arrived, destination, itemKey }: {
  step: number; count: number; points: number[]; arrived: boolean; destination?: string; itemKey: string;
}) {
  const stops = stopFractions(count);
  const { f, driving } = useDrive(sleighFraction(step, count, arrived), itemKey);
  const sleigh = pointAt(f);
  const start = pointAt(0), goal = pointAt(1);
  const tilt = Math.max(-28, Math.min(28, sleigh.angle));
  return (
    <svg className={`journey-map${driving ? ' jm-driving' : ''}`} viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img"
      aria-label={arrived && destination ? `Släden är framme i ${destination}` : `Släden är vid stopp ${step + 1} av ${count}`}>
      <g className="jm-hills" aria-hidden>
        <ellipse cx="160" cy="250" rx="260" ry="90" /><ellipse cx="520" cy="262" rx="300" ry="85" /><ellipse cx="880" cy="250" rx="240" ry="95" />
      </g>
      <g aria-hidden>
        <Tree x={130} y={110} s={.9} /><Tree x={158} y={124} s={.7} /><Tree x={250} y={160} s={.8} />
        <Tree x={410} y={50} s={.85} /><Tree x={440} y={64} s={.6} /><Tree x={600} y={110} s={.8} />
        <Tree x={700} y={190} s={.9} /><Tree x={735} y={200} s={.65} /><Tree x={840} y={40} s={.75} /><Tree x={975} y={190} s={.7} />
        <House x={470} y={140} /><House x={690} y={40} />
      </g>
      <path d={ROAD_D} className="jm-road-edge" />
      <path d={ROAD_D} className="jm-road" />
      <path d={ROAD_D} className="jm-road-line" />
      <g transform={`translate(${start.x} ${start.y})`} className="jm-start"><House x={-22} y={-12} /></g>
      {stops.map((sf, i) => {
        const p = pointAt(sf);
        const state = arrived || i < step ? 'passed' : i === step ? 'now' : 'ahead';
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`} className={`jm-stop jm-stop-${state}`}>
            <circle r="9" />
            {/* Skylten lyfts över släden (men stannar inom kartan), och åt vänster i uppförsbacke där renens horn sticker upp. */}
            <g transform={state === 'now' ? `translate(${Math.min(0, tilt) * 0.3} ${Math.max(-78, 18 - p.y)})` : 'translate(0 -24)'}>
              <g className="jm-sign-g">
                <rect x="-27" y="-15" width="54" height="28" rx="8" className="jm-sign" />
                <text y="5" textAnchor="middle" className="jm-sign-text">{points[Math.min(i, points.length - 1)] ?? 0} p</text>
              </g>
            </g>
          </g>
        );
      })}
      <g transform={`translate(${goal.x} ${goal.y})`} className={`jm-goal${arrived ? ' jm-goal-arrived' : ''}`}>
        <rect x="-2" y="-62" width="4" height="64" className="jm-pole" />
        <path d="M2 -62 L46 -50 L2 -38 Z" className="jm-flag" />
        <text x={arrived ? -8 : 18} y="-72" textAnchor={arrived ? 'end' : 'middle'} className="jm-goal-text" key={arrived ? 'a' : 'q'}>
          {arrived ? destination : '?'}
        </text>
      </g>
      <g transform={`translate(${sleigh.x} ${sleigh.y}) rotate(${tilt}) translate(0 -7)`} className="jm-sleigh"><Sleigh /></g>
    </svg>
  );
}
