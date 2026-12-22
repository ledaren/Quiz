import type { PublicView } from '@julquiz/shared';
import { QuizmasterFigure } from '../mascots/Quizmaster';
import { fitText, resultRows } from '../resultRows';
import { taskText } from '../taskText';
import { Backdrop } from './Backdrop';
import { Roll, ScenePill, SceneTeam, Sign, u, type SceneProps } from './parts';
import { teamXs } from './place';
import { Slip } from './Slip';

const same = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Quizmastern rättar med rödpennan medan lagens lappar är vända. Delas av Film och Fortsätt texten. */
export function Judging() {
  return (
    <>
      <div className="rum-top">
        <h1 className="rum-title">Svaren är inne</h1>
        <p className="rum-kicker">Quizmastern rättar</p>
      </div>
      <div className="rum-judge" aria-hidden><QuizmasterFigure pose="pen" /></div>
    </>
  );
}

/** Frågorna med rätt svar, när filmen har flera eller när man frågar om något annat än titeln. */
function Answers({ view }: { view: PublicView }) {
  const qs = view.questions ?? [];
  const max = qs.length > 2 ? 1.6 : 2;
  return (
    <ul className="rum-sheet">
      {qs.map(q => {
        const answer = view.reveal?.questionAnswers?.[q.id] ?? '';
        return <li key={q.id} style={{ fontSize: u(fitText(`${q.text} ${answer}`, max, 34, 3, .6, 1.2)) }}>{q.text} <strong>{answer}</strong></li>;
      })}
    </ul>
  );
}

/** Filmrundan: lagen sitter på första raden i en biosalong och håller upp sina svar på lappar. */
export function FilmScene({ view, hold }: SceneProps) {
  const reveal = !hold && view.phase === 'revealed' ? view.reveal : undefined;
  const judging = !!view.answerTexts && view.phase === 'playing';
  const rows = reveal ? resultRows(view) : [];
  const qs = view.questions ?? [];
  // Filmtiteln är oftast själva svaret. Annars står frågan och svaret bredvid duken.
  const extra = !!reveal && (qs.length > 1 || (!!qs[0] && !same(reveal.questionAnswers?.[qs[0].id], reveal.title)));
  const task = taskText(view);
  const xs = teamXs(view.teams.length);
  return (
    <>
      <Backdrop type="film" />
      {reveal ? <Sign title={reveal.title} /> : hold ? <Roll /> : judging ? <Judging /> : <h1 className="rum-caption" style={{ fontSize: u(fitText(task, 2.8, 42, 1, .68, 1.4)) }}>{task}</h1>}
      {view.image && !hold && !judging && (
        <div className={`rum-screen${reveal ? ' rum-screen-small' : ''}`} style={extra ? { left: 0, right: u(42) } : undefined}>
          <img src={view.image} alt="Bild från filmen" />
        </div>
      )}
      {extra && <div className="rum-sheet-box" style={view.image ? undefined : { left: u(30) }}><Answers view={view} /></div>}
      {view.teams.map((t, i) => {
        const row = rows[i];
        const slip = row || hold || judging;
        return (
          <SceneTeam key={t.id} team={t} at={{ x: xs[i]!, bottom: 3.6, size: 13 }} nameWidth={16} mood={row?.verdict === 'right' ? 'cheer' : undefined}
            base={<i className="rum-chair" />}
            front={<>
              <i className="rum-seat" aria-hidden />
              {slip ? <Slip row={row} turned={!row} width={14} height={5.4} />
                : view.phase === 'answering' && view.answeredTeamIds.includes(t.id) && <div className="rum-ready">Klara ✓</div>}
            </>}>
            {row && <ScenePill view={view} row={row} />}
          </SceneTeam>
        );
      })}
    </>
  );
}
