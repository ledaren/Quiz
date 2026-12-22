import { fitText, resultRows } from '../resultRows';
import { pointsLabel } from '../taskText';
import { Backdrop } from './Backdrop';
import { Judging } from './FilmScene';
import { Roll, ScenePill, SceneTeam, Sign, u, type SceneProps } from './parts';
import { teamXs } from './place';
import { Slip } from './Slip';

/** Textraden utan sina egna punkter i den änden där den sitter ihop med resten. */
const before = (line: string) => `${line.replace(/[.…\s]+$/, '')} …`;
const after = (line: string) => `… ${line.replace(/^[.…\s]+/, '')}`;

/** Fortsätt texten: lagen är en luciakör med nothäften. När musiken tystnar skriver de hur raden fortsätter. */
export function LyricsScene({ view, hold }: SceneProps) {
  const reveal = !hold && view.phase === 'revealed' ? view.reveal : undefined;
  const judging = !!view.answerTexts && view.phase === 'playing';
  const answering = view.phase === 'answering';
  const rows = reveal ? resultRows(view) : [];
  const q = view.questions?.[0];
  const answer = q && reveal?.questionAnswers?.[q.id];
  const line = answering && view.lineBefore ? `”${before(view.lineBefore)}”` : undefined;
  const ask = q ? `${q.text} ${pointsLabel(view, q.points)}` : '';
  const title = answering ? line ?? ask : 'Lyssna noga!';
  const xs = teamXs(view.teams.length);
  return (
    <>
      <Backdrop type="lyrics" />
      {reveal ? <Sign kicker={answer ? `${reveal.title} – ${reveal.artist} (${reveal.year})` : undefined} title={answer ? after(answer) : reveal.title} />
        : hold ? <Roll /> : judging ? <Judging />
        : (
          <div className="rum-top">
            {line && <p className="rum-kicker">{ask}</p>}
            <h1 className="rum-title" style={{ fontSize: u(fitText(title, 4.8, 84, 2, .68, 2.4)) }}>{title}</h1>
            {!answering && <>
              <p className="rum-kicker">Snart tystnar musiken. Då skriver ni hur raden fortsätter.</p>
              <div className="rum-eq" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
            </>}
          </div>
        )}
      <div className="rum-bench rum-bench-back" aria-hidden />
      <div className="rum-bench" aria-hidden><i className="rum-candle" /><i className="rum-candle" /></div>
      {view.teams.map((t, i) => {
        const row = rows[i];
        // Bakre raden når upp mot skylten: laget med raden om Grinchen blir mindre så att den syns.
        const size = i % 2 && row?.grinch ? 12.5 : 16;
        const turned = !row && (!!hold || judging);
        return (
          <div key={t.id} className={i % 2 ? 'rum-row-back' : 'rum-row-front'}>
            <SceneTeam team={t} at={{ x: xs[i]!, bottom: i % 2 ? 14 : 7, size }} mood={row?.verdict === 'right' ? 'cheer' : undefined}
              front={<Slip row={row} turned={turned} note={!answering ? '♪ ♫ ♪' : view.answeredTeamIds.includes(t.id) ? 'Klara ✓' : 'Skriver …'} width={15.5} height={6.4} />}>
              {row && <ScenePill view={view} row={row} />}
            </SceneTeam>
          </div>
        );
      })}
    </>
  );
}
