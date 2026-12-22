import { presentDropAt, type Presentation, type PresentationStep, type PublicView, type Team } from '@julquiz/shared';
import { settledStep, useGalaSound, usePresentationStep, type GalaSound } from '../gala';
import { MascotFigure } from '../mascots/MascotFigure';
import { QuizmasterFigure } from '../mascots/Quizmaster';
import { fitText } from '../resultRows';
import { reducedMotion } from '../shared-ui';
import { BuildUpScene } from './BuildUp';
import { DISPLAY, Spotlights, teamColor, u } from './galaParts';
import { Confetti } from './Standings';

/** Quizmasterns namn på TV:n. Figuren är ritad efter Johan. */
const QUIZMASTER = 'Johan';

/**
 * TV:ns lagpresentation i lobbyn. Först laddas det upp till introlåten (BuildUp), och på droppet rullar
 * quizmastern in på skateboard. Varje lag står först som siluett i mörkret, sedan smäller ljuset på i lagfärgen, figuren gör sin entré och stridsropet fyller scenen. Till sist står alla lag på varsitt podium.
 * Quizmastern väljer stegen, och varje steg står kvar tills han går vidare. Tiden räknas från serverns present.at, så att en omladdad TV hamnar rätt.
 */
export function TeamPresentation({ view, present, sound }: { view: PublicView; present: Presentation; sound: GalaSound }) {
  const teams = view.teams;
  const ids = teams.map(t => t.id);
  const live = usePresentationStep(present, ids)!;
  const step: PresentationStep = reducedMotion() && live.stage !== 'search' ? settledStep(present, ids) : live;

  useGalaSound(step, step.stage === 'skate' || step.stage === 'host' ? presentDropAt(present) : present.at, sound, present.drums);

  if (step.stage === 'search') return <BuildUpScene build={step.build!} view={view} year={new Date(present.at).getFullYear()} />;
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

/** Eldfontänerna: samma gnistor varje gång, åt olika håll och olika högt. */
const SPARKS = Array.from({ length: 14 }, (_, i) => ({ ['--x' as string]: ((i * 5) % 14) - 6.5, ['--y' as string]: 20 + ((i * 11) % 17), animationDelay: `${(i * .083).toFixed(2)}s` }));
const Fire = ({ side }: { side: 'left' | 'right' }) => (
  <div className={`gala-fire gala-fire-${side}`} aria-hidden><b />{SPARKS.map((style, i) => <i key={i} style={style} />)}</div>
);

/** Quizmasterns entré. Figuren byggs inte om när den landar: åkturen går över i segergesten. */
function Host({ landed }: { landed: boolean }) {
  return (
    <div className={`gala gala-lit gala-host${landed ? ' gala-cheer' : ''}`} role="status">
      <div className="gala-rays" aria-hidden />
      <div className="gala-glow" aria-hidden />
      <Fire side="left" /><Fire side="right" />
      <div className="gala-shake">
        <div className="gala-figure" aria-hidden><div className="gala-floor" /><QuizmasterFigure /></div>
        <p className="gala-kicker">Kvällens quizmaster</p>
        <h1 className="gala-name">{QUIZMASTER}</h1>
      </div>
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
            {t.mascot && <div className="gala-figure mf-live" aria-hidden><MascotFigure id={t.mascot} /></div>}
            <div className="gala-podium"><span style={{ fontSize: u(fitText(t.name, 2.6, width - 2, 3, DISPLAY, .9)) }}>{t.name}</span></div>
          </li>
        ))}
      </ul>
    </div>
  );
}
