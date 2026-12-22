import type { PresentationStep, PrizeView, PublicView, Team, TeamPrize } from '@julquiz/shared';
import { settledStep, useGalaSound, usePresentationStep, type GalaSound } from '../gala';
import { MascotFigure } from '../mascots/MascotFigure';
import { fitText } from '../resultRows';
import { reducedMotion } from '../shared-ui';
import { DISPLAY, Spotlights, teamColor, u } from './galaParts';
import { PrizeMedal } from './PrizeMedal';

/**
 * Prisutdelningen på TV:n, precis före finalen. Samma scen och takt som lagpresentationen: priset ropas ut i mörkret,
 * laget smäller fram i ljuset, sedan kommer motiveringen. Quizmastern väljer stegen.
 */
export function PrizeCeremony({ view, prizes, sound }: { view: PublicView; prizes: PrizeView; sound: GalaSound }) {
  const { teams } = view;
  const ids = teams.map(t => t.id);
  const present = prizes.show === 'wait' ? undefined : prizes;
  const live = usePresentationStep(present, ids);
  const step = present && reducedMotion() ? settledStep(present, ids) : live;
  useGalaSound(step, prizes.at, sound);

  if (!step) {
    return (
      <div className="gala gala-soon">
        <p className="gala-kicker">Innan finalen</p>
        <h1 className="gala-title">Strax: kvällens priser</h1>
      </div>
    );
  }
  if (step.stage === 'intro') {
    return (
      <div className="gala gala-intro">
        <Spotlights />
        <p className="gala-kicker">Alla lag har varit bäst på något</p>
        <h1 className="gala-title">Kvällens priser!</h1>
      </div>
    );
  }
  const team = teams[step.team];
  const prize = team && prizes.given.find(p => p.teamId === team.id);
  return team && prize ? <Winner key={team.id} team={team} prize={prize} stage={step.stage} /> : <Winners teams={teams} given={prizes.given} />;
}

/** Ett lag får sitt pris. Texterna tar plats redan i mörkret (osynliga), så att siluetten och figuren står på samma ställe. */
function Winner({ team, prize, stage }: { team: Team; prize: TeamPrize; stage: PresentationStep['stage'] }) {
  const dark = stage === 'dark';
  const cls = ['gala', 'gala-prize', dark ? 'gala-dark' : 'gala-lit', stage === 'motto' && 'gala-cheer', team.mascot && `gala-m-${team.mascot}`];
  return (
    <div className={cls.filter(Boolean).join(' ')} style={teamColor(team)} role="status">
      {dark ? <><div className="gala-backlight" aria-hidden /><Spotlights /></> : <><div className="gala-rays" aria-hidden /><div className="gala-glow" aria-hidden /></>}
      <div className="gala-shake">
        <p className="gala-award" style={{ fontSize: u(fitText(prize.title, 5, 86, 1, DISPLAY)) }}>{prize.title}</p>
        <p className="gala-goes">går till{dark ? ' …' : ''}</p>
        <div className="gala-figure" key={dark ? 'dark' : 'lit'} aria-hidden>
          <div className="gala-floor" />
          {team.mascot ? <MascotFigure id={team.mascot} /> : dark && <span className="gala-unknown">?</span>}
          {!dark && <PrizeMedal />}
        </div>
        <h1 className="gala-name" style={{ fontSize: u(fitText(team.name, 5, 86, 2, DISPLAY)) }}>{team.name}</h1>
        <p className="gala-why" style={{ fontSize: u(fitText(prize.reason, 2.8, 84, 2, DISPLAY)) }}>{prize.reason}</p>
      </div>
      {!dark && <div className="gala-flash" aria-hidden />}
    </div>
  );
}

/** Alla lag med sina priser. Står kvar tills quizmastern går till finalen. */
function Winners({ teams, given }: { teams: Team[]; given: TeamPrize[] }) {
  const width = Math.min(26, 92 / Math.max(1, teams.length) - 2);
  return (
    <div className="gala gala-lineup gala-winners">
      <Spotlights />
      <h1 className="gala-title">Kvällens pristagare</h1>
      <ul className="gala-row">
        {teams.map((t, i) => {
          const title = given.find(p => p.teamId === t.id)?.title;
          return (
            <li key={t.id} style={{ ...teamColor(t), width: u(width), animationDelay: `${.15 + i * .18}s` }}>
              <div className="gala-figure mf-live" aria-hidden>{t.mascot && <MascotFigure id={t.mascot} />}<PrizeMedal /></div>
              <div className="gala-podium">
                {title && <strong style={{ fontSize: u(fitText(title, 2.1, width - 2, 3, DISPLAY, .9)) }}>{title}</strong>}
                <span style={{ fontSize: u(fitText(t.name, 1.9, width - 1.6, 2, .6, 1)) }}>{t.name}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
