import type { PublicView } from '@julquiz/shared';
import { fitText, questionRows, resultRows, type ResultRow } from '../resultRows';
import { CHOICE_SYMBOLS, questionOf, symbolFor, useSongIntro } from '../rounds/choices';
import { pointsLabel, taskText } from '../taskText';
import { Backdrop } from './Backdrop';
import { Gift, type GiftState } from './Gift';
import { Bubble, Roll, ScenePill, SceneTeam, Sign, u, verdictBubble, type SceneProps } from './parts';
import { teamXs } from './place';

type Q = NonNullable<PublicView['questions']>[number];

/** Raden över frågan: låten på en liten skylt och vilken fråga det är. */
function SongLine({ view, q }: { view: PublicView; q?: Q }) {
  const s = view.song;
  const text = s ? `♪ ${s.title}, ${s.artist}, ${s.year}` : '';
  const of = [questionOf(view), q && pointsLabel(view, q.points)].filter(Boolean).join(' · ');
  return (
    <p className="rum-songline">
      {s && <span className="rum-songsign" style={{ fontSize: u(fitText(text, 1.8, 62, 1, .56, 1.4)) }}>♪ <b>{s.title}</b> {s.artist}, {s.year}</span>}
      {of && <span>{of}</span>}
    </p>
  );
}

/** Svaret på en fråga, med samma symbol som i mobilen. */
const withSymbol = (q: Q | undefined, answer: string) => `${q ? symbolFor(q, answer) : ''} ${answer}`.trim();

/** Bubblan vid facit. Laget som hade rätt valde det svar som redan står på skylten, så där räcker ordet. */
function Verdict({ row }: { row: ResultRow }) {
  if (!row.parts) return row.verdict === 'right' ? <Bubble tone="ok" mark="✓" text="Rätt!" /> : <Bubble {...verdictBubble(row)} />;
  const marks = row.parts.map(p => p.mark).join(' ');
  return <Bubble tone={row.verdict === 'right' ? 'ok' : 'wrong'} text={row.answer} sub={[marks, row.sub].filter(Boolean).join(' ')} />;
}

const GIFT: Record<ResultRow['verdict'], GiftState> = { right: 'open', half: 'open', wrong: 'coal', none: 'closed' };

/** Låt + följdfrågor: varje lag har ett paket under granen. Vid frågans facit öppnas det, och till nästa fråga är det stängt igen. */
export function QuestionsScene({ view, hold }: SceneProps) {
  const songIntro = useSongIntro(view);
  const reveal = view.phase === 'revealed' && !hold ? view.reveal : undefined;
  const qr = view.phase === 'playing' ? view.questionReveal : undefined;
  const qs = view.questions ?? [];
  // Vid låtens facit finns alla frågor. Avslutar quizmastern tidigare är det frågan som var uppe som visas.
  const q = qr ? qs.find(x => x.id === qr.questionId) : view.phase === 'revealed' ? qs[(view.questionNo ?? qs.length) - 1] : qs[0];
  const answer = qr?.answer ?? (q && reveal?.questionAnswers?.[q.id]);
  const rows = qr ? questionRows(view) : reveal ? resultRows(view) : [];
  const asking = view.phase === 'answering' && !songIntro;
  const gift = (id: string, i: number): GiftState => {
    if (qr) return GIFT[rows[i]!.verdict];
    const pick = q && reveal?.texts?.[id]?.[q.id];
    return !pick ? 'closed' : pick === answer ? 'open' : 'coal';
  };
  const xs = teamXs(view.teams.length);
  return (
    <>
      <Backdrop type="questions" />
      {hold ? <Roll /> : songIntro && view.song ? (
        <div className="rum-top">
          <p className="rum-kicker">Ni hör</p>
          <h1 className="rum-title" style={{ fontSize: u(fitText(view.song.title, 6, 88, 2, .72, 2.6)) }}>{view.song.title}</h1>
          <p className="rum-song" style={{ fontSize: u(fitText(`${view.song.artist}, ${view.song.year}`, 2.8, 88, 1, .56, 1.5)) }}>{view.song.artist}, {view.song.year}</p>
          <div className="rum-eq" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
        </div>
      ) : answer !== undefined ? <Sign head={<><SongLine view={view} />{q && <p className="rum-ask" style={{ fontSize: u(fitText(q.text, 3.6, 90, 1, .7, 2.1)) }}>{q.text}</p>}</>} title={withSymbol(q, answer)} />
        : (
          <div className="rum-top">
            <SongLine view={view} q={asking ? q : undefined} />
            <h1 className="rum-title" style={{ fontSize: u(fitText(asking && q ? q.text : taskText(view), 4, 88, 2, .7, 2.2)) }}>{asking && q ? q.text : taskText(view)}</h1>
            {asking && (
              <div className="rum-choices">
                {(q?.choices ?? []).map((c, i) => (
                  <div key={c} className={`rum-choice choice-${i}`} style={{ fontSize: u(fitText(c, 2.3, 28.5, c.length > 21 ? 2 : 1, .6, 1.2)) }}>
                    <span className="choice-sym" aria-hidden>{CHOICE_SYMBOLS[i]}</span><span>{c}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      {view.teams.map((t, i) => {
        const row = rows[i];
        const state = gift(t.id, i);
        // Raden om Grinchen är hög: laget blir mindre så att den och poängen ryms under skylten.
        const size = reveal && row?.grinch ? 9 : 14;
        return (
          <SceneTeam key={t.id} team={t} at={{ x: xs[i]! - 2.5, bottom: 6, size }} mood={row && state === 'open' ? 'cheer' : undefined} front={<Gift state={state} />}>
            {asking && (view.answeredTeamIds.includes(t.id) ? <Bubble tone="ok" text="Har svarat ✓" /> : <Bubble tone="wait" text="Svarar …" />)}
            {reveal && row && <ScenePill view={view} row={row} />}
            {row && <Verdict row={row} />}
          </SceneTeam>
        );
      })}
    </>
  );
}
