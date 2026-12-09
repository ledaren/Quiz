import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { PublicView, StandingRow, Standings as StandingsData } from '@julquiz/shared';
import { colorHex, fitName, reducedMotion, teamLabel } from '../shared-ui';
import { mascotEmoji } from '@julquiz/shared';
import { fmtPts } from '../rounds/Powerups';
import { podium, winnersText } from '../podium';

const STEP_MS = 1400;
const COUNT_MS = 800;

/** Räknar upp från 0 till värdet. */
function CountUp({ to }: { to: number }) {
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
function Confetti({ count = 42 }: { count?: number }) {
  const colors = ['#F2B233', '#D4313F', '#FFFDF7', '#3FA46A', '#5AA9DD'];
  return (
    <div className="confetti" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i * 173) % 2400}ms`, animationDuration: `${2600 + (i * 97) % 1600}ms` }} />
      ))}
    </div>
  );
}

/** Så länge vinnarskärmen visas innan den glider undan och prispallen syns igen. */
const WINNER_MS = 11000;

/** Vinnarskärmen: hela TV:n i vinnarens färg, namnet stort och konfetti. Vid delad seger står alla namn. */
function WinnerScreen({ teams }: { teams: StandingRow[] }) {
  const winners = teams.filter(t => t.place === 1);
  if (!winners.length) return null;
  const names = winnersText(teams);
  // Utanför scenen, så att scenens zoom (när ställningen inte ryms) inte krymper helskärmen.
  return createPortal(
    <div className="winner-screen" role="status" style={{ ['--team' as string]: colorHex(winners[0].color) }}>
      <p className="winner-kicker">{winners.length > 1 ? 'Vinnarna är' : 'Och vinnaren är'}</p>
      {winners.some(w => w.mascot) && <p className="winner-mascot" aria-hidden>{winners.map(w => mascotEmoji(w.mascot)).join(' ')}</p>}
      <p className="winner-name" style={{ fontSize: fitName(names, 13) }}>{names}</p>
      {winners.length === 1 && winners[0].motto && <p className="winner-motto">”{winners[0].motto}”</p>}
      <p className="winner-score">{fmtPts(winners[0].score, false)} poäng</p>
      <Confetti count={110} />
    </div>,
    document.body,
  );
}

/**
 * TV:ns ställning i pausen och i slutet: listan från sista plats, sedan prispallen med ledaren sist.
 * onStep anropas när varje del visas (trumvirvel) och sista gången med last = true (applåd).
 */
export function Standings({ data, view, onStep }: { data: StandingsData; view: PublicView; onStep?: (i: number, last: boolean) => void }) {
  const { steps, rest } = podium(data.teams);
  // Avslöjandeordning: listan nerifrån, sedan pallstegen från lägsta till högsta.
  const units = rest.length + steps.length;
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
    let i = 0;
    const t = setInterval(() => {
      i++;
      setShown(i);
      stepRef.current?.(i - 1, i >= units);
      if (i >= units) clearInterval(t);
    }, STEP_MS);
    return () => clearInterval(t);
  }, [key, units]);

  const restShown = (i: number) => shown >= rest.length - i;
  const stepShown = (s: number) => shown >= rest.length + (steps.length - s);
  const roundDone = view.phase === 'revealed' && view.itemNo >= view.itemCount;
  const done = view.phase === 'roundIntro' ? view.roundNo - 1 : roundDone ? view.roundNo : undefined;
  const heading = data.final ? 'Slutställning'
    : done === undefined ? `Ställning – mitt i runda ${view.roundNo} av ${view.roundCount}`
    : done > 0 ? `Ställning efter runda ${done} av ${view.roundCount}` : 'Ställning';
  // Pallen visas som 2–1–3, som på riktigt.
  const order = steps.length >= 2 ? [1, 0, ...steps.slice(2).map((_, i) => i + 2)] : steps.map((_, i) => i);
  const tag = (t: StandingRow) => (
    <span key={t.id} data-team={t.id} className="tag" style={{ ['--team' as string]: colorHex(t.color) }}>
      {!data.final && <Arrow place={t.place} prev={t.prevPlace} />}{teamLabel(t)}
      {data.final && t.wager !== undefined && <small> satsade {t.wager}</small>}
    </span>
  );
  const allIn = shown >= units;
  // Slutställningen: vinnarskärmen när ledaren visats, sedan prispallen igen.
  const [winner, setWinner] = useState<'off' | 'on' | 'done'>('off');
  useEffect(() => {
    if (!data.final || !allIn) { setWinner('off'); return; }
    const on = setTimeout(() => setWinner('on'), reducedMotion() ? 0 : 900);
    const off = setTimeout(() => setWinner('done'), (reducedMotion() ? 0 : 900) + WINNER_MS);
    return () => { clearTimeout(on); clearTimeout(off); };
  }, [data.final, allIn, key]);
  return (
    <div className={`standings${data.final ? ' standings-final' : ''}`}>
      <p className="screen-kicker">{heading}</p>
      <div className="podium">
        {order.map(s => {
          const step = steps[s];
          const visible = stepShown(s);
          return (
            <div key={step.place} className={`pd pd-${Math.min(step.place, 3)}${visible ? ' pd-in' : ''}`} aria-hidden={!visible}>
              <div className="pd-tags">{step.teams.map(tag)}</div>
              <div className="pd-block">
                <b aria-label={`Plats ${step.place}`}>{visible ? <CountUp to={step.teams[0].score} /> : null}</b>
              </div>
            </div>
          );
        })}
      </div>
      {rest.length > 0 && (
        <ol className="st-list">
          {rest.map((t, i) => (
            <li key={t.id} data-team={t.id} className={`st-row${restShown(i) ? ' st-in' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }} aria-hidden={!restShown(i)}>
              <span className="st-place">{t.place}</span>
              <span className="st-name">{t.name}</span>
              {!data.final && <Arrow place={t.place} prev={t.prevPlace} />}
              <span className="st-score">{restShown(i) ? <CountUp to={t.score} /> : null}</span>
            </li>
          ))}
        </ol>
      )}
      {/* Raden finns från början (osynlig), så att scenen inte krymper när den dyker upp. */}
      {data.final && data.teams[0] && <><p className="st-winner" style={allIn ? undefined : { visibility: 'hidden' }}>Grattis, {winnersText(data.teams)}!</p>{allIn && winner === 'done' && <Confetti />}</>}
      {winner === 'on' && <WinnerScreen teams={data.teams} />}
      {!data.final && data.nextRoundTitle && <p className="screen-sub">Nästa: {data.nextRoundTitle}</p>}
    </div>
  );
}
