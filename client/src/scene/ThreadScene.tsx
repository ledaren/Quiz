import type { PublicView, ThreadView } from '@julquiz/shared';
import { QuizmasterFigure } from '../mascots/Quizmaster';
import { fitText, resultRows, type ResultRow } from '../resultRows';
import { ThreadLine, threadRows } from '../rounds/Thread';
import { Backdrop } from './Backdrop';
import { useMoveFrom, type At } from './motion';
import { Bubble, Roll, ScenePill, SceneTeam, shorten, u, verdictBubble, type SceneProps } from './parts';
import { teamGap, teamXs } from './place';

type Team = PublicView['teams'][number];
type FinalRow = ReturnType<typeof threadRows>[number];
/** Lagens fötter på mattan, och hur högt bubblor och poäng får nå innan de når korten. */
const FEET = 4, CEILING = 25;

/** Tråden som den såg ut före facit: låtens kort är tomt och inget ord är märkt. */
function secret(thread: ThreadView, itemNo: number): ThreadView {
  const cards = thread.cards.map((c, i) => (c && (thread.step || i !== itemNo - 1) ? { title: c.title, artist: c.artist } : null));
  return { ...thread, cards, reveal: undefined };
}

/** Så stor får figuren vara när svaret, poängen och raden om Grinchen ska få plats under korten. */
function facitSize(answer: string, width: number, grinch: boolean): number {
  const long = answer.length > width / .84 - 5;
  return Math.max(6.5, Math.min(12.5, CEILING - FEET - (long ? 10.3 : 7.5) - (grinch ? 3.5 : 0)));
}

function RugTeam({ view, team, at, step, width, status, row, final }: {
  view: PublicView; team: Team; at: At; step: number; width: number; status?: 'done' | 'wait'; row?: ResultRow; final?: FinalRow;
}) {
  const from = useMoveFrom(`${view.roundNo}-${view.itemNo}-${team.id}`, step, at);
  const verdict = (row ?? final)?.verdict;
  const said = row ? verdictBubble(row) : final && { tone: final.verdict === 'right' ? 'ok' as const : final.verdict === 'wrong' ? 'wrong' as const : 'neutral' as const, text: final.answer, ...(final.verdict !== 'none' && { mark: final.verdict === 'right' ? '✓' as const : '✗' as const }) };
  return (
    <SceneTeam team={team} at={at} from={from} nameWidth={width} mood={verdict === 'right' ? 'cheer' : verdict ? 'dim' : undefined}>
      {status === 'done' && <Bubble tone="ok" text={view.thread?.step ? 'Klara ✓' : 'Har svarat ✓'} width={width} />}
      {status === 'wait' && <Bubble tone="wait" text="Skriver …" width={width} />}
      {said && <Bubble {...said} text={row?.verdict === 'none' ? 'Inget svar' : shorten(said.text, width)} width={width} />}
      {row && <ScenePill view={view} row={row} />}
      {final && <div className={`rum-pill rb-${final.verdict}`}><em className="rb-pill" data-team={final.teamId}>{final.pill}</em></div>}
    </SceneTeam>
  );
}

/** Röda tråden: en stickstuga där låtarna hänger på tråden. Lagen står på trasmattan under den. */
export function ThreadScene({ view, hold }: SceneProps) {
  const thread = view.thread;
  if (!thread) return <Backdrop type="thread" />;
  const n = view.teams.length;
  const open = view.phase === 'answering';
  const shown = !hold && thread.step === 'shown' ? thread.reveal : undefined;
  const reveal = !hold && !thread.step && view.phase === 'revealed' ? view.reveal : undefined;
  const rows = reveal ? resultRows(view) : [];
  const finals = shown ? threadRows(view) : [];
  // Quizmastern rättar till vänster på mattan, och står kvar där tills tråden avslöjas. Lagen gör plats.
  const aside = !!thread.step && !open && !shown;
  const gap = aside ? Math.min(teamGap(n), 72 / n) : teamGap(n);
  const xs = aside ? view.teams.map((_, i) => 61 + (i - (n - 1) / 2) * gap) : teamXs(n);
  const width = Math.min(gap - 1, 26);
  const facit = reveal ? rows : finals;
  const size = facit.length ? Math.min(...facit.map(r => facitSize(r.answer, width, 'grinch' in r && !!r.grinch))) : aside ? 12 : 14;
  const step = shown ? 4 : aside ? 3 : thread.step ? 2 : reveal ? 1 : 0;
  const line = hold ? secret(thread, view.itemNo) : thread;
  const by = reveal && `${reveal.artist} (${reveal.year})`;
  const title = thread.step ? 'Vad är den röda tråden?' : 'Vilken låt är det?';
  return (
    <>
      <Backdrop type="thread" />
      {shown ? (
        <div className="rum-top rum-thread-answer">
          <p className="rum-kicker">Den röda tråden är</p>
          <h1 className="rum-title" style={{ fontSize: u(Math.max(fitText(shown.answer, 3.8, 88, 1, .68, 1.3), fitText(shown.answer, 2.1, 88, 2, .68))) }}>{shown.answer}</h1>
        </div>
      ) : reveal ? (
        <div className="rum-top">
          <h1 className="rum-title" style={{ fontSize: u(Math.max(fitText(reveal.title, 3.8, 88, 1, .68), fitText(reveal.title, 1.7, 88, 2, .68))) }}>{reveal.title}</h1>
          <p className="rum-by" style={{ fontSize: u(fitText(by!, 1.9, 44, 1, .56, 1.3)) }}>{by}</p>
        </div>
      ) : hold ? <Roll text={thread.step ? 'Den röda tråden är…' : undefined} /> : (
        <div className={`rum-top${thread.step ? ' rum-thread-answer' : ''}`}>
          {thread.step && <p className="rum-kicker">{open ? 'Sista chansen att skriva eller ändra' : 'Svaren är inne. Quizmastern rättar'}</p>}
          <h1 className="rum-title">{title}</h1>
        </div>
      )}
      <div className="rum-yarn"><ThreadLine thread={line} now={thread.step ? undefined : view.itemNo} playing={!hold && !reveal} /></div>
      {aside && <div className="rum-knitter" aria-hidden><QuizmasterFigure pose="pen" /></div>}
      {view.teams.map((t, i) => (
        <RugTeam key={t.id} view={view} team={t} at={{ x: xs[i]!, bottom: FEET, size }} step={step} width={width} row={rows[i]} final={finals[i]}
          status={hold || facit.length ? undefined : view.answeredTeamIds.includes(t.id) ? 'done' : open ? 'wait' : undefined} />
      ))}
    </>
  );
}
