import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { PublicView, StandingRow, Standings as StandingsData } from '@julquiz/shared';
import { colorHex, reducedMotion } from '../shared-ui';
import { POWERUP_KINDS, type Powerups } from '@julquiz/shared';
import { fmtPts, LABEL } from '../rounds/Powerups';
import { CardFace } from './CardFace';
import { podiumColumns, winnersText } from '../podium';
import { MascotFigure } from '../mascots/MascotFigure';
import { fitText } from '../resultRows';
import { u } from '../scene/parts';
import { teamGap, teamXs } from '../scene/place';

const STEP_MS = 1400;
const COUNT_MS = 800;

/** Räknar upp från 0 till värdet. */
export function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(reducedMotion() ? to : 0);
  useEffect(() => {
    if (reducedMotion()) { setV(to); return; }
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
  if (prev === undefined || prev === place) return null;
  return prev > place
    ? <span className="st-arrow st-up" aria-label={`Upp från plats ${prev}`}>▲</span>
    : <span className="st-arrow st-down" aria-label={`Ner från plats ${prev}`}>▼</span>;
}

/** Konfetti i ren CSS; samma utseende varje gång. */
export function Confetti({ count = 42 }: { count?: number }) {
  const colors = ['#F2B233', '#D4313F', '#FFFDF7', '#3FA46A', '#5AA9DD'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i * 173) % 2400}ms`, animationDuration: `${2600 + (i * 97) % 1600}ms` }} />
      ))}
    </div>
  );
}

/** Pallens höjd: ettan högst, och alla från fjärde plats lika låga. */
const PALL: Record<number, number> = { 1: 22, 2: 18.5, 3: 15.5 };
/** I slutställningen står finalens insats också på pallen, så de låga behöver bli högre. */
const PALL_FINAL: Record<number, number> = { 1: 23, 2: 20.5, 3: 18 };
const FIG = 15.5;

/** Korten laget har kvar, i handen på maskoten. Påminner alla om att de finns. */
function PallCards({ left }: { left?: Powerups }) {
  const kinds = POWERUP_KINDS.filter(k => (left?.[k] ?? 0) > 0);
  if (kinds.length === 0) return null;
  return <span className="pall-cards" role="img" aria-label={`Kvar: ${kinds.map(k => LABEL[k].toLowerCase()).join(' och ')}`}>{kinds.map(k => <CardFace key={k} kind={k} />)}</span>;
}

function Pall({ team, x, width, shown, final, cards }: { team: StandingRow; x: number; width: number; shown: boolean; final: boolean; cards?: Powerups }) {
  const step = Math.min(team.place, 4);
  // Ett långt namn får två rader i stället för att krocka med grannens.
  const size = Math.max(fitText(team.name, 2, width - 1.6, 1, .62, 1.1), fitText(team.name, 1.5, width - 1.6, 2, .62, 1.1));
  return (
    <li className={`pall pall-${step}${shown ? ' pall-in' : ''}`} aria-hidden={!shown} style={{ left: u(x - width / 2), width: u(width) }}>
      {/* Grinchens entré kopierar den här rutan: allt inuti har egna klasser, så att kopian ser likadan ut. */}
      <div className="pall-team" data-team={team.id} style={{ '--team': colorHex(team.color), '--size': u(FIG) } as CSSProperties}>
        <div className={`rum-fig mf-live pall-fig${step === 1 && shown ? ' gala-cheer' : ''}`} aria-hidden><MascotFigure id={team.mascot ?? ''} /></div>
        <PallCards left={cards} />
        <div className={`pall-block pall-block-${step}`} style={{ height: u(final ? PALL_FINAL[step] ?? 15.4 : PALL[step] ?? 12.6) }}>
          <b className="pall-name" style={{ fontSize: u(size) }}>{team.name}</b>
          <span className="pall-score">
            {!final && <Arrow place={team.place} prev={team.prevPlace} />}
            {shown ? <CountUp to={team.score} /> : null}<small> p</small>
          </span>
          {final && team.wager !== undefined && <small className="pall-wager">satsade {team.wager}</small>}
          <b className="pall-place" aria-label={`Plats ${team.place}`}>{team.place}</b>
        </div>
      </div>
    </li>
  );
}

/**
 * TV:ns ställning på torget i julbyn, i pausen (nerifrån, med ledaren sist) och i slutet.
 * Slutställningen visas på en gång: alla lag har redan haft sin egen bild (Ending).
 * onStep anropas när varje del visas (trumvirvel) och sista gången med last = true (applåd).
 */
export function Standings({ data, view, onStep }: { data: StandingsData; view: PublicView; onStep?: (i: number, last: boolean) => void }) {
  const columns = podiumColumns(data.teams);
  const units = Math.max(0, ...columns.map(c => c.at));
  const key = data.teams.map(t => `${t.id}:${t.score}`).join('|');
  const [shown, setShown] = useState(reducedMotion() ? units : 0);
  const stepRef = useRef(onStep);
  stepRef.current = onStep;
  useEffect(() => {
    if (reducedMotion()) {
      setShown(units);
      stepRef.current?.(units - 1, true);
      return;
    }
    setShown(0);
    if (data.final) { const t = setTimeout(() => setShown(units), 100); return () => clearTimeout(t); }
    let i = 0;
    const t = setInterval(() => {
      i++;
      setShown(i);
      stepRef.current?.(i - 1, i >= units);
      if (i >= units) clearInterval(t);
    }, STEP_MS);
    return () => clearInterval(t);
  }, [key, units, data.final]);

  const roundDone = view.phase === 'revealed' && view.itemNo >= view.itemCount;
  const done = view.phase === 'roundIntro' ? view.roundNo - 1 : roundDone ? view.roundNo : undefined;
  const heading = data.final ? 'Slutställning'
    : done === undefined ? `Ställning – mitt i runda ${view.roundNo} av ${view.roundCount}`
    : done > 0 ? `Ställning efter runda ${done} av ${view.roundCount}` : 'Ställning';
  const allIn = shown >= units;
  const xs = teamXs(columns.length);
  const width = Math.min(20, teamGap(columns.length) - 1);
  const winners = `Grattis, ${winnersText(data.teams)}!`;
  return (
    <div className="rum standings">
      <h1 className="pall-title">{heading}</h1>
      {!data.final && data.nextRoundTitle && <p className="pall-next">Nästa: {data.nextRoundTitle}</p>}
      {data.final && data.teams[0] && allIn && <><p className="pall-winner" style={{ fontSize: u(fitText(winners, 3.4, 88, 1, .8)) }}>{winners}</p><Confetti /></>}
      <ul className="palls">
        {columns.map((c, i) => <Pall key={c.team.id} team={c.team} x={xs[i]!} width={width} shown={shown >= c.at} final={data.final}
          cards={!data.final && view.cardRoundsLeft > 0 ? view.powerups[c.team.id] : undefined} />)}
      </ul>
    </div>
  );
}
