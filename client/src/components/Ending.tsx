import type { PublicView, StandingRow } from '@julquiz/shared';
import { LiftFigure } from '../mascots/Lift';
import { MascotFigure } from '../mascots/MascotFigure';
import { colorHex } from '../shared-ui';
import { fitText } from '../resultRows';
import { fmtPts } from '../rounds/Powerups';
import { winnersText } from '../podium';
import { Confetti, CountUp } from './Standings';

/** Display-typsnittet är brett: ungefär 0,8 em per tecken. */
const DISPLAY = 0.8;
const COUNT = ['Inga', 'Ett', 'Två', 'Tre', 'Fyra', 'Fem'];
const u = (n: number) => `calc(${n} * var(--u))`;

/** "Två lag kvar …" */
export const leftText = (n: number) => `${COUNT[n] ?? n} lag kvar …`;

/** Ett lag som inte kom bland de sista: platsen, namnet och poängen. */
function Placed({ view, row }: { view: PublicView; row: StandingRow }) {
  return (
    <div className="ending ending-place" role="status" style={{ ['--team' as string]: colorHex(row.color) }}>
      <p className="ending-kicker">Plats {row.place}{view.teams.length > 2 ? ` av ${view.teams.length}` : ''}</p>
      {row.mascot && <div className="ending-mascot mf-live"><MascotFigure id={row.mascot} /></div>}
      <p className="ending-name" style={{ fontSize: u(fitText(row.name, 7, 86, 2, DISPLAY)) }}>{row.name}</p>
      <p className="ending-score"><CountUp to={row.score} /> poäng</p>
    </div>
  );
}

/** De sista lagen bredvid varandra i bokstavsordning. TV:n väntar på quizmastern. */
function Duel({ view, left }: { view: PublicView; left: string[] }) {
  const teams = left.flatMap(id => view.teams.filter(t => t.id === id));
  const width = 88 / Math.max(1, teams.length) - 6;
  return (
    <div className="ending ending-duel" role="status">
      <p className="ending-title">{leftText(teams.length)}</p>
      <ul className="ending-left">
        {teams.map(t => (
          <li key={t.id} style={{ ['--team' as string]: colorHex(t.color) }}>
            {t.mascot && <span className="ending-mascot mf-live"><MascotFigure id={t.mascot} /></span>}
            <span className="ending-left-name" style={{ fontSize: u(fitText(t.name, 4, width, 3, DISPLAY, 1)) }}>{t.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Vinnaren lyfter bucklan i strålkastaren, eller alla vinnare vid delad seger. Står kvar tills quizmastern visar pallen. */
function Winner({ winners, song, answer }: { winners: StandingRow[]; song: boolean; answer?: string }) {
  const names = winnersText(winners);
  const shared = winners.length > 1;
  const figures = winners.filter(w => w.mascot);
  return (
    <div className={`ending ending-winner${figures.length ? ' ending-lift' : ''}`} role="status" style={{ ['--team' as string]: colorHex(winners[0].color) }}>
      {figures.length > 0 && (
        <div className="ending-figures">
          {figures.map(w => (
            <div key={w.id} style={{ ['--team' as string]: colorHex(w.color), width: u(Math.min(30, 39 / figures.length)) }}><LiftFigure id={w.mascot!} /></div>
          ))}
        </div>
      )}
      <div className="ending-text">
        <p className="ending-kicker">{shared ? 'Delad seger i julquizet' : 'Julquizets vinnare'}</p>
        <p className="ending-name" style={{ fontSize: u(fitText(names, figures.length ? 6.5 : 10, figures.length ? 48 : 88, shared || figures.length ? 3 : 2, DISPLAY, 2.4)) }}>{names}</p>
        {!shared && winners[0].motto && <p className="ending-motto">”{winners[0].motto}”</p>}
        <p className="ending-score">{fmtPts(winners[0].score, false)} poäng</p>
        {answer && <p className="ending-answer">Rätt svar i finalen: <strong>{answer}</strong></p>}
        {song && <p className="ending-song">♪ We Are the Champions – Queen</p>}
      </div>
      <Confetti count={110} />
    </div>
  );
}

/** Avslutningen före prispallen: ett steg per tryck från quizmastern. */
export function EndingScreen({ view }: { view: PublicView }) {
  const e = view.ending;
  if (e?.stage === 'place' && e.teams?.[0]) return <Placed key={e.teams[0].id} view={view} row={e.teams[0]} />;
  if (e?.stage === 'duel') return <Duel view={view} left={e.left ?? []} />;
  if (e?.stage === 'winner' && e.teams?.length) return <Winner winners={e.teams} song={!!e.song} answer={e.answer} />;
  return null;
}
