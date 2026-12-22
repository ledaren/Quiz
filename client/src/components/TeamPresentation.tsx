import { useEffect, useRef } from 'react';
import { PRESENT_LAND_MS, presentDropAt, type Presentation, type PresentationStep, type PublicView, type Team } from '@julquiz/shared';
import { galaSounds, settledStep, usePresentationStep } from '../gala';
import { MascotFigure } from '../mascots/MascotFigure';
import { QuizmasterFigure } from '../mascots/Quizmaster';
import { fitText } from '../resultRows';
import { colorHex, reducedMotion } from '../shared-ui';
import { clockOffset } from '../socket';
import type { Cue } from '../sfx';
import { Confetti } from './Standings';

/** Quizmasterns namn på TV:n. Figuren är ritad efter Johan. */
const QUIZMASTER = 'Johan';
/** Display-typsnittet är brett: ungefär 0,8 em per tecken. */
const DISPLAY = 0.8;
const u = (n: number) => `calc(${n} * var(--u))`;
const teamColor = (t: Team) => ({ ['--team' as string]: colorHex(t.color) });

interface Sound { play(c: Cue, loop?: boolean): void; stop(c: Cue): void }

/**
 * TV:ns lagpresentation i lobbyn. Först söker strålkastarna i mörkret till introlåten, och på droppet rullar
 * quizmastern in på skateboard. Varje lag står först som siluett i mörkret, sedan smäller ljuset på i lagfärgen, figuren gör sin entré och stridsropet fyller scenen. Till sist står alla lag på varsitt podium.
 * Quizmastern väljer stegen, och varje steg står kvar tills han går vidare. Tiden räknas från serverns present.at, så att en omladdad TV hamnar rätt.
 */
export function TeamPresentation({ view, present, sound }: { view: PublicView; present: Presentation; sound: Sound }) {
  const teams = view.teams;
  const ids = teams.map(t => t.id);
  const live = usePresentationStep(present, ids)!;
  const step: PresentationStep = reducedMotion() && live.stage !== 'search' ? settledStep(present, ids) : live;

  const out = useRef(sound);
  out.current = sound;
  const prev = useRef<PresentationStep>(undefined);
  useEffect(() => {
    const began = step.stage === 'skate' || step.stage === 'host' ? presentDropAt(present) : present.at;
    const late = Date.now() + clockOffset - began > PRESENT_LAND_MS / 2;
    const s = galaSounds(prev.current, step, late);
    prev.current = step;
    if (s.stop) out.current.stop(s.stop);
    if (s.play) out.current.play(s.play, s.loop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.stage, step.team]);
  // Quizmastern går vidare mitt i: virveln får inte rulla in i runda 1.
  useEffect(() => () => out.current.stop('drumrollLoop'), []);

  if (step.stage === 'search') return <div className="gala gala-search"><Spotlights /></div>;
  if (step.stage === 'skate' || step.stage === 'host') return <Host landed={step.stage === 'host'} />;
  if (step.stage === 'intro') {
    return (
      <div className="gala gala-intro">
        <Spotlights />
        <p className="gala-kicker">Dags att möta</p>
        <h1 className="gala-title">Kvällens lag!</h1>
      </div>
    );
  }
  const team = teams[step.team];
  return team ? <Entrance key={team.id} team={team} stage={step.stage} no={step.team + 1} of={teams.length} /> : <Lineup teams={teams} />;
}

const Spotlights = () => <div className="gala-spots" aria-hidden><i /><i /></div>;

/** Quizmasterns entré. Figuren byggs inte om när den landar: åkturen går över i segergesten. */
function Host({ landed }: { landed: boolean }) {
  return (
    <div className={`gala gala-lit gala-host${landed ? ' gala-cheer' : ''}`} role="status">
      <div className="gala-rays" aria-hidden />
      <div className="gala-glow" aria-hidden />
      <div className="gala-figure" aria-hidden><div className="gala-floor" /><QuizmasterFigure /></div>
      <p className="gala-kicker">Kvällens quizmaster</p>
      <h1 className="gala-name">{QUIZMASTER}</h1>
      <div className="gala-flash" aria-hidden />
      <Confetti count={70} />
    </div>
  );
}

/** Ett lags ögonblick. Figuren byggs om vid smällen, så att entrén börjar just då. */
function Entrance({ team, stage, no, of }: { team: Team; stage: PresentationStep['stage']; no: number; of: number }) {
  const dark = stage === 'dark';
  const cls = ['gala', dark ? 'gala-dark' : 'gala-lit', stage === 'motto' && 'gala-cheer', !team.motto && 'gala-nomotto', team.motto && team.name.length <= 15 && team.motto.length <= 25 && 'gala-short', team.mascot && `gala-m-${team.mascot}`];
  return (
    <div className={cls.filter(Boolean).join(' ')} style={teamColor(team)} role="status">
      {dark ? <><div className="gala-backlight" aria-hidden /><Spotlights /></> : <><div className="gala-rays" aria-hidden /><div className="gala-glow" aria-hidden /></>}
      <div className="gala-shake">
        <p className="gala-kicker">Lag {no} av {of}</p>
        {(team.mascot || dark) && (
          <div className="gala-figure" key={dark ? 'dark' : 'lit'} aria-hidden>
            <div className="gala-floor" />
            {team.mascot ? <MascotFigure id={team.mascot} /> : <span className="gala-unknown">?</span>}
          </div>
        )}
        {/* Texterna tar plats redan i mörkret (osynliga), så att siluetten och figuren står på samma ställe. */}
        <h1 className="gala-name" style={{ fontSize: u(fitText(team.name, team.mascot ? 6 : 11, 86, 2, DISPLAY)) }}>{team.name}</h1>
        {team.motto && <p className="gala-motto" style={{ fontSize: u(fitText(team.motto, 3.8, 84, 2, DISPLAY)) }}>”{team.motto}”</p>}
      </div>
      {!dark && <div className="gala-flash" aria-hidden />}
    </div>
  );
}

/** Alla lag sida vid sida på varsitt podium. Står kvar tills quizmastern startar runda 1. */
function Lineup({ teams }: { teams: Team[] }) {
  const width = Math.min(26, 92 / Math.max(1, teams.length) - 2);
  return (
    <div className="gala gala-lineup">
      <Spotlights />
      <h1 className="gala-title">{teams.length > 1 ? 'Vem tar hem julen?' : 'Då kör vi!'}</h1>
      <ul className="gala-row">
        {teams.map((t, i) => (
          <li key={t.id} style={{ ...teamColor(t), width: u(width), animationDelay: `${.15 + i * .18}s` }}>
            {t.mascot && <div className="gala-figure" aria-hidden><MascotFigure id={t.mascot} /></div>}
            <div className="gala-podium"><span style={{ fontSize: u(fitText(t.name, 2.6, width - 2, 3, DISPLAY, .9)) }}>{t.name}</span></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
