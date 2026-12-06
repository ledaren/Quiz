import { useEffect, useState } from 'react';
import type { PublicView, Standings as StandingsData } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { fmtPts } from '../rounds/Powerups';

const STEP_MS = 1200;
const COUNT_MS = 800;
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Räknar upp från 0 till värdet. */
function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(reduced() ? to : 0);
  useEffect(() => {
    if (reduced()) { setV(to); return; }
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const f = Math.min(1, (t - t0) / COUNT_MS);
      setV(Math.round(to * f * 2) / 2);
      if (f < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{fmtPts(v, false)}</>;
}

function Arrow({ place, prev }: { place: number; prev?: number }) {
  if (prev === undefined || prev === place) return <span className="st-arrow st-same" aria-label="Samma plats">•</span>;
  return prev > place
    ? <span className="st-arrow st-up" aria-label={`Upp från plats ${prev}`}>▲</span>
    : <span className="st-arrow st-down" aria-label={`Ner från plats ${prev}`}>▼</span>;
}

/** TV:ns ställning i pausen och i slutet: lagen avslöjas från sista plats till ledaren. */
export function Standings({ data, view }: { data: StandingsData; view: PublicView }) {
  const n = data.teams.length;
  const key = data.teams.map(t => `${t.id}:${t.score}`).join('|');
  const [shown, setShown] = useState(reduced() ? n : 0);
  useEffect(() => {
    if (reduced()) { setShown(n); return; }
    setShown(0);
    let i = 0;
    const t = setInterval(() => { i++; setShown(i); if (i >= n) clearInterval(t); }, STEP_MS);
    return () => clearInterval(t);
  }, [key, n]);

  const roundDone = view.phase === 'revealed' && view.itemNo >= view.itemCount;
  const done = view.phase === 'roundIntro' ? view.roundNo - 1 : roundDone ? view.roundNo : undefined;
  const heading = data.final ? 'Slutställning'
    : done === undefined ? `Ställning – mitt i runda ${view.roundNo} av ${view.roundCount}`
    : done > 0 ? `Ställning efter runda ${done} av ${view.roundCount}` : 'Ställning';
  return (
    <div className={`standings${data.final ? ' standings-final' : ''}`}>
      <h1 className="logo standings-title">{heading}</h1>
      <ol className="st-list">
        {data.teams.map((t, i) => {
          const visible = i >= n - shown;
          return (
            <li key={t.id} className={`st-row${visible ? ' st-in' : ''}${i === 0 ? ' st-leader' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }} aria-hidden={!visible}>
              <span className="st-place">{t.place}</span>
              <span className="st-name">{t.name}</span>
              {!data.final && <Arrow place={t.place} prev={t.prevPlace} />}
              {data.final && t.wager !== undefined && <span className="st-wager">satsade {t.wager}</span>}
              <span className="st-score">{visible ? <CountUp to={t.score} /> : null}</span>
            </li>
          );
        })}
      </ol>
      {data.final && shown >= n && data.teams[0] && <p className="st-winner">Grattis, {data.teams.filter(t => t.place === 1).map(t => t.name).join(' och ')}!</p>}
      {!data.final && data.nextRoundTitle && <p className="screen-sub">Nästa: {data.nextRoundTitle}</p>}
    </div>
  );
}
