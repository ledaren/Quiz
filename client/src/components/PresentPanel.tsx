import { presentNeighbours, type Team } from '@julquiz/shared';
import { MascotFigure } from '../mascots/MascotFigure';
import { colorHex } from '../shared-ui';

/** Quizmasterns mobil under presentationen: vad TV:n visar och ordningen. Stora knappen ligger i Host. */
export function PresentPanel({ teams, show, landed }: { teams: Team[]; show: string; landed?: boolean }) {
  const team = teams.find(t => t.id === show);
  return (
    <section className="present" aria-label="Presentationen">
      <div className="panel present-now" aria-live="polite">
        <p className="muted">På TV:n nu</p>
        {team ? (
          <div className="present-team" style={{ ['--team' as string]: colorHex(team.color) }}>
            {team.mascot && <span className="present-figure" aria-hidden><MascotFigure id={team.mascot} /></span>}
            <div className="present-text">
              <p className="present-name">{team.name}</p>
              {team.motto && <p className="present-motto">”{team.motto}”</p>}
            </div>
          </div>
        ) : <p className="present-name">{show === 'lineup' ? 'Alla lag tillsammans' : landed ? 'Du är på scenen' : 'Du kör in när låten smäller på'}</p>}
      </div>
      <div className="panel">
        <p className="muted">Ordningen</p>
        <ol className="present-order">
          {teams.map(t => <li key={t.id} aria-current={t.id === show ? 'step' : undefined}>{t.name}{t.id === show && ' ← nu'}</li>)}
        </ol>
      </div>
      {show === 'host' && <p className="muted">Du står kvar på TV:n tills du trycker.</p>}
    </section>
  );
}

/** De små knapparna. De ritas i den fasta raden ovanför stora knappen, så att Tillbaka alltid går att nå. */
export function PresentButtons({ teams, show, locked, onShow, onSkip }: { teams: Team[]; show: string; locked: boolean; onShow: (show: string) => void; onSkip: () => void }) {
  const { prev } = presentNeighbours(show, teams.map(t => t.id));
  const small = (label: string, onClick: () => void) => <button className="btn btn-quiet" disabled={locked} onClick={onClick}>{label}</button>;
  return (
    <div className="present-buttons">
      {prev && small('Tillbaka', () => onShow(prev))}
      {show === 'lineup' && small('Visa presentationen igen', () => onShow('host'))}
      {small('Hoppa över', onSkip)}
    </div>
  );
}
