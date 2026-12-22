import type { BuildUp, PresentationStep, PublicView, Team } from '@julquiz/shared';
import { QuizmasterFigure } from '../mascots/Quizmaster';
import { fitText } from '../resultRows';
import { SquareBack } from '../scene/Square';
import { Spotlights, teamColor, u } from './galaParts';

const crowdText = (n: number) => (n ? 'Nu kööör vi!' : 'Vem vinner ikväll?');

/** Versalerna i ropen är ungefär 0,66 em breda. Lite marginal, för orden växer medan de står. */
const CAPS = 0.7;

/** Orden som slår in ett i taget: kvällens egna siffror. */
const words = (view: PublicView, year: number) => [
  `Julafton ${year}`, `${view.teams.length} lag`, `${view.roundCount} ${view.roundCount === 1 ? 'runda' : 'rundor'}`, 'En vinnare',
];

/**
 * Uppladdningen före quizmasterns entré, i takt med introlåten: julbyn släcks, orden slår in, lagens ljus sveper,
 * quizmastern räknas in som siluett och till sist är det svart ett ögonblick före smällen.
 */
export function BuildUpScene({ build: { part, n }, view, year }: { build: BuildUp; view: PublicView; year: number }) {
  return (
    <div className={`gala gala-search${part === 'count' ? ' gala-dark' : ''}`}>
      {part === 'lights' && <>
        <div className={`gala-village gala-off-${n}`}><SquareBack /><div className="gala-night" /></div>
        {n >= 5 && <div className="gala-spots" aria-hidden><i /></div>}
      </>}
      {part === 'words' && <>
        <Spotlights />
        <Slam key={n} text={words(view, year)[n]!} max={17} />
      </>}
      {part === 'crowd' && <>
        <div className={`gala-beams${n ? ' gala-louder' : ''}`} aria-hidden>
          {view.teams.map((t, i) => <i key={t.id} style={{ ...teamColor(t), left: `${(i + .5) * 100 / view.teams.length}%`, animationDelay: `${i * -.7}s` }} />)}
        </div>
        <div className="gala-stomp" key={n}><Slam text={crowdText(n)} max={n ? 19 : 12} /></div>
      </>}
      {part === 'count' && <>
        <div className="gala-backlight" aria-hidden />
        <div className="gala-figure" aria-hidden><QuizmasterFigure /></div>
        <b className="gala-digit" key={`l${n}`}>{n}</b><b className="gala-digit gala-digit-r" key={`r${n}`} aria-hidden>{n}</b>
      </>}
    </div>
  );
}

const Slam = ({ text, max }: { text: string; max: number }) => (
  <>
    <div className="gala-thump" aria-hidden />
    <h1 className="gala-word" style={{ fontSize: u(fitText(text, max, 90, 1, CAPS)) }}>{text}</h1>
  </>
);

/** Det mobilerna visar medan rummet laddar upp och räknar ned. Tomt i mörkret, undefined när mobilen är som vanligt. */
export function stompText(step: PresentationStep | undefined): string | undefined {
  switch (step?.build?.part) {
    case 'crowd': return crowdText(step.build.n);
    case 'count': return String(step.build.n);
    case 'black': return '';
    default: return undefined;
  }
}

/** Lagets mobil blinkar i lagfärgen i takt med TV:n. */
export const Stomp = ({ team, text }: { team: Pick<Team, 'color'>; text: string }) => (
  <section className="stomp" role="status" style={teamColor(team)}>
    {text && <i aria-hidden />}
    <strong key={text} className={text.length < 2 ? 'stomp-digit' : undefined}>{text}</strong>
  </section>
);
