import { useEffect, useRef, useState } from 'react';
import { mascotEmoji, PRESENT_INTRO_MS, PRESENT_TEAM_MS, presentationMs, type PublicView } from '@julquiz/shared';
import { colorHex, fitName, reducedMotion } from '../shared-ui';
import { clockOffset } from '../socket';
import type { Cue } from '../sfx';

/** Var presentationen är just nu: introt (-1), ett lag (index) eller klar (teams.length). */
function stepAt(presentAt: number, teams: number): number {
  const t = Date.now() + clockOffset - presentAt;
  if (t < PRESENT_INTRO_MS) return -1;
  return Math.min(teams, Math.floor((t - PRESENT_INTRO_MS) / PRESENT_TEAM_MS));
}

/**
 * TV:ns lagpresentation i lobbyn: "Kvällens lag", sedan ett lag i taget med maskot, namn och stridsrop,
 * och till sist alla lag på rad. Räknas från serverns presentAt, så att en omladdad TV hamnar rätt.
 */
export function TeamPresentation({ view, onCue }: { view: PublicView; onCue?: (c: Cue) => void }) {
  const at = view.presentAt!;
  const teams = view.teams;
  const [step, setStep] = useState(() => (reducedMotion() ? teams.length : stepAt(at, teams.length)));
  const cue = useRef(onCue);
  cue.current = onCue;
  useEffect(() => {
    if (reducedMotion()) { setStep(teams.length); return; }
    const tick = () => setStep(stepAt(at, teams.length));
    tick();
    const t = setInterval(tick, 200);
    return () => clearInterval(t);
  }, [at, teams.length]);

  // Ljuden hör till stegen, bara när de börjar medan TV:n tittar (inte efter en omladdning mitt i).
  const last = useRef<number | undefined>(undefined);
  useEffect(() => {
    const prev = last.current;
    last.current = step;
    if (prev === undefined && Date.now() + clockOffset - at > 1500) return;
    if (prev === step) return;
    if (step === -1) cue.current?.('jingle');
    else if (step < teams.length) { cue.current?.('swoosh'); setTimeout(() => cue.current?.('cymbal'), 650); }
    else if (prev !== undefined) cue.current?.('applause');
  }, [step, at, teams.length]);

  if (step === -1) {
    return (
      <div className="screen-center present-intro">
        <p className="screen-kicker">Dags att möta</p>
        <h1 className="present-title">Kvällens lag!</h1>
      </div>
    );
  }
  if (step < teams.length) {
    const t = teams[step];
    return (
      <div key={t.id} className="screen-center present-team" style={{ ['--team' as string]: colorHex(t.color) }}>
        <p className="screen-kicker">Lag {step + 1} av {teams.length}</p>
        {t.mascot && <p className="present-mascot" aria-hidden>{mascotEmoji(t.mascot)}</p>}
        <h1 className="present-name" style={{ fontSize: fitName(t.name, 11) }}>{t.name}</h1>
        {t.motto && <p className="present-motto">”{t.motto}”</p>}
      </div>
    );
  }
  return (
    <div className="screen-center present-all">
      <p className="screen-kicker">Kvällens lag</p>
      <ul className="present-row">
        {teams.map(t => (
          <li key={t.id} style={{ ['--team' as string]: colorHex(t.color) }}>
            {t.mascot && <span className="present-row-mascot" aria-hidden>{mascotEmoji(t.mascot)}</span>}
            <span className="present-row-name">{t.name}</span>
          </li>
        ))}
      </ul>
      <p className="screen-sub">Lycka till!</p>
    </div>
  );
}

/** Hur länge presentationen pågår (för quizmasterns knapp). */
export const presentationDone = (view: Pick<PublicView, 'presentAt' | 'teams'>) =>
  view.presentAt !== undefined && Date.now() + clockOffset - view.presentAt >= presentationMs(view.teams.length);
