import { useEffect, useRef, useState } from 'react';
import { carFraction, easeInOut, MAP_H, MAP_W, pointAt, ROAD_D, stopFractions } from './journeyRoad';

const DRIVE_MS = 1400;
const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Var bilen senast stod, per resmål. Spelvyn och facitvyn är olika träd, så kartan monteras om vid facit;
 * minnet gör att bilen ändå kör sista biten in i målet i stället för att hoppa dit.
 */
const lastPos = new Map<string, number>();

/** Bilens läge längs vägen; kör mjukt till nytt mål när ledtråden byts. Ett nytt resmål börjar vid starten. */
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

/** Bilen: röd, med en julgran fastspänd på taket. Ritad kring (0,0) med fronten åt höger. */
const Car = () => (
  <g className="jm-car-body">
    <g className="jm-roof-tree"><path d="M-14 -27 L22 -22 L-14 -17 Z" /><rect x="-18" y="-24" width="5" height="4" className="jm-trunk" /></g>
    <path d="M-26 -2 L-24 -12 Q-22 -16 -16 -16 L-10 -16 L-4 -24 Q-2 -26 2 -26 L12 -26 Q16 -26 18 -22 L22 -16 Q30 -15 30 -9 L30 -2 Z" className="jm-paint" />
    <path d="M-2 -22 L4 -22 L4 -16 L-6 -16 Z M7 -22 L13 -22 Q15 -22 16 -20 L18 -16 L7 -16 Z" className="jm-glass" />
    <circle cx="-14" cy="0" r="6" className="jm-wheel" /><circle cx="18" cy="0" r="6" className="jm-wheel" />
    <circle cx="-14" cy="0" r="2.2" className="jm-hub" /><circle cx="18" cy="0" r="2.2" className="jm-hub" />
    <rect x="27" y="-11" width="4" height="3" rx="1" className="jm-lamp" />
  </g>
);

/**
 * Vart är vi på väg på TV:n: en fiktiv karta där bilen kör ett stopp närmare målet för varje ledtråd.
 * Skyltarna vid stoppen visar poängen, så att man ser att det blir billigare ju närmare man kommer.
 */
export function JourneyMap({ step, count, points, arrived, destination, itemKey }: {
  step: number; count: number; points: number[]; arrived: boolean; destination?: string; itemKey: string;
}) {
  const stops = stopFractions(count);
  const { f, driving } = useDrive(carFraction(step, count, arrived), itemKey);
  const car = pointAt(f);
  const start = pointAt(0), goal = pointAt(1);
  const tilt = Math.max(-28, Math.min(28, car.angle));
  return (
    <svg className={`journey-map${driving ? ' jm-driving' : ''}`} viewBox={`0 0 ${MAP_W} ${MAP_H}`} role="img"
      aria-label={arrived && destination ? `Bilen är framme i ${destination}` : `Bilen är vid stopp ${step + 1} av ${count}`}>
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
            <g transform={`translate(0 ${state === 'now' ? -64 : -24})`}>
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
      <g transform={`translate(${car.x} ${car.y}) rotate(${tilt}) translate(0 -7)`} className="jm-car"><Car /></g>
    </svg>
  );
}
