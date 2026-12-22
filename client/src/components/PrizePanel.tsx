import { prizeNeighbours, type Team, type TeamPrize } from '@julquiz/shared';
import { MascotFigure } from '../mascots/MascotFigure';
import { colorHex } from '../shared-ui';

/** Quizmasterns mobil under prisutdelningen: priset som är framme, att läsa upp, och hela listan. Stora knappen ligger i Host. */
export function PrizePanel({ teams, show, prizes }: { teams: Team[]; show: string; prizes: TeamPrize[] }) {
  const team = teams.find(t => t.id === show);
  const prize = prizes.find(p => p.teamId === show);
  const name = (id: string) => teams.find(t => t.id === id)?.name ?? '';
  return (
    <section className="present" aria-label="Prisutdelningen">
      <div className="panel present-now" aria-live="polite">
        <p className="muted">På TV:n nu</p>
        {team && prize ? (
          <div className="present-team" style={{ ['--team' as string]: colorHex(team.color) }}>
            {team.mascot && <span className="present-figure" aria-hidden><MascotFigure id={team.mascot} /></span>}
            <div className="present-text">
              <p className="present-name">{prize.title}</p>
              <p className="present-motto"><strong>{team.name}</strong></p>
              <p className="present-motto">{prize.reason}</p>
            </div>
          </div>
        ) : <p className="present-name">{show === 'lineup' ? 'Alla lag med sina priser' : show === 'title' ? 'Kvällens priser!' : 'Strax: kvällens priser'}</p>}
      </div>
      <div className="panel">
        <p className="muted">Priserna – lagen ser dem ett i taget</p>
        <ol className="present-order">
          {prizes.map(p => <li key={p.teamId} aria-current={p.teamId === show ? 'step' : undefined}>{name(p.teamId)}: {p.title}{p.teamId === show && ' ← nu'}</li>)}
        </ol>
      </div>
    </section>
  );
}

/** De små knapparna ovanför den stora. Efter priserna finns bara vägen tillbaka kvar. */
export function PrizeButtons({ teams, show, locked, onShow }: { teams: Team[]; show: string; locked: boolean; onShow: (show: string) => void }) {
  const { prev } = prizeNeighbours(show, teams.map(t => t.id));
  const small = (label: string, to: string) => <button className="btn btn-quiet" disabled={locked} onClick={() => onShow(to)}>{label}</button>;
  return (
    <div className="present-buttons">
      {prev && small(show === 'done' ? 'Tillbaka till priserna' : 'Tillbaka', prev)}
      {show !== 'done' && show !== 'lineup' && small('Hoppa över priserna', 'done')}
    </div>
  );
}
