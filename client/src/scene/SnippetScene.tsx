import type { CSSProperties } from 'react';
import type { PublicView } from '@julquiz/shared';
import { fitText, resultRows, type ResultRow } from '../resultRows';
import { secs } from '../rounds/Snippet';
import { clueStepPoints } from '../rounds/TeamRound';
import { taskText } from '../taskText';
import { Backdrop } from './Backdrop';
import { useMoveFrom, type At } from './motion';
import { Bubble, Roll, ScenePill, SceneTeam, u, verdictBubble, type SceneProps } from './parts';
import { stairs, type Stair } from './place';

type Team = PublicView['teams'][number];
/** Så brett vill ett lag stå medan klippen spelas och vid facit, då gissningen också ska få plats. */
const CELL = 9.4, CELL_FACIT = 11;
/** Vid facit når lagen med bubbla och poäng hit upp, precis under titeln. */
const CEILING = 37;

/** "1 sekund", "2,5 sekunder". */
const seconds = (ms: number) => (ms === 1000 ? '1 sekund' : `${(ms / 1000).toLocaleString('sv-SE')} sekunder`);

/** En gissning får högst tre rader i bubblan. Mobilen tillåter 120 tecken. */
const shorten = (text: string, width: number) => {
  const max = Math.floor((width / .63 - 3) * 1.7);
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
};

/** Ett trappsteg med poäng och klippets längd. Blir det bredare glider det dit från sin förra bredd. */
function Step({ id, stair, step, points, ms, state }: { id: string; stair: Stair; step: number; points: number; ms: number; state: 'now' | 'past' | 'next' }) {
  const from = useMoveFrom(id, step, { x: stair.x, bottom: 0, size: stair.width });
  const low = stair.height < 8;
  const style = {
    left: u(stair.x - stair.width / 2), width: u(stair.width), height: u(stair.height),
    ...(from && { '--dx': u(from.x - stair.x), '--dy': '0px', '--ds': Number((from.size / stair.width).toFixed(3)) }),
  } as CSSProperties;
  return (
    <div className="rum-stair" style={style}>
      <i className={`rum-block rum-block-${state}${from ? ' rum-widen' : ''}`} aria-hidden />
      <p className={`rum-step${from ? ' rum-follow' : ''}${low ? ' rum-step-low' : ''}`}><b>{points} p</b> <span>{secs(ms)}</span></p>
    </div>
  );
}

function StairTeam({ view, team, at, step, width, locked, row }: {
  view: PublicView; team: Team; at: At; step: number; width: number; locked: boolean; row?: ResultRow;
}) {
  const from = useMoveFrom(`${view.roundNo}-${view.itemNo}-${team.id}`, step, at);
  const silent = row && row.verdict === 'none';
  const bubble = row && !silent ? verdictBubble(row) : undefined;
  return (
    <SceneTeam team={team} at={at} from={from} nameWidth={width} mood={row?.verdict === 'right' ? 'cheer' : row ? 'dim' : undefined}>
      {locked && <Bubble tone="ok" text="Låst ✓" width={width} />}
      {silent && <Bubble tone="neutral" text="Inget svar" width={width} />}
      {bubble && <Bubble tone={bubble.tone} mark={bubble.mark} text={shorten(bubble.text, width)} width={width} />}
      {row && <ScenePill view={view} row={row} />}
    </SceneTeam>
  );
}

/** Steg-intro: en snötrappa med ett steg per klipp. Laget som gissar stannar på sitt steg, de andra kliver ned till nästa. */
export function SnippetScene({ view, hold }: SceneProps) {
  const reveal = !hold && view.phase === 'revealed' ? view.reveal : undefined;
  const rows = reveal ? resultRows(view) : [];
  const lengths = view.snippetSteps ?? [];
  const last = Math.max(lengths.length - 1, 0);
  const now = Math.min(view.clueStep ?? 0, last);
  const locked = view.clueGuessSteps ?? {};
  // Den som aldrig gissat står vid facit på sista steget, även om facit kom innan alla klipp hade spelats.
  const on = view.teams.map(t => Math.min(reveal ? reveal.clueGuesses?.[t.id]?.step ?? last : locked[t.id] ?? now, last));
  // Grinchens rad är en hel mening, så laget som har den får bredare plats.
  const share = (i: number) => (rows[i]?.grinch ? 1.7 : 1);
  const crowd = lengths.map((_, s) => on.reduce((sum, at, i) => (at === s ? sum + share(i) : sum), 0));
  const steps = stairs(lengths.length, crowd, reveal ? CELL_FACIT : CELL);
  const moment = reveal ? 100 : now;
  const taken = lengths.map(() => 0);
  const spots = view.teams.map((t, i) => {
    const stair = steps[on[i]!];
    if (!stair) return { at: { x: 50, bottom: 0, size: 10 }, width: 10 };
    const cell = Math.min(stair.width / crowd[on[i]!]!, 16), width = Math.min(cell * share(i), 18) - .4;
    const x = stair.x + (taken[on[i]!]! + share(i) / 2 - crowd[on[i]!]! / 2) * cell;
    taken[on[i]!]! += share(i);
    // Bubblan får två rader om svaret är långt, och då blir figuren lite mindre.
    const long = (rows[i]?.answer.length ?? 0) > width / .63 - 3;
    const room = CEILING - stair.height - (rows[i]?.grinch ? 11 : long ? 10.3 : 7.5);
    return { at: { x, bottom: stair.height, size: Math.min(cell - .4, reveal ? Math.max(6.5, Math.min(13, room)) : 11) }, width };
  });
  const by = reveal && `${reveal.artist}, ${reveal.year}`;
  return (
    <>
      <Backdrop type="snippet" />
      {reveal ? (
        <div className="rum-top rum-right">
          <h1 className="rum-title" style={{ fontSize: u(Math.max(fitText(reveal.title, 4.4, 88, 1, .68, 1.3), fitText(reveal.title, 2.6, 80, 2, .68))) }}>{reveal.title}</h1>
          <p className="rum-clip" style={{ fontSize: u(fitText(by!, 2.3, 88, 1, .56, 1.5)) }}>{by}</p>
        </div>
      ) : hold ? <Roll /> : (
        <div className="rum-top rum-right">
          <h1 className="rum-title">{taskText(view)}</h1>
          <p className="rum-clip">Klippet är {seconds(lengths[now] ?? 1000)}, värt {view.cluePointsNow ?? clueStepPoints(view, now)} p</p>
        </div>
      )}
      {steps.map((stair, i) => (
        <Step key={`${i}-${moment}`} id={`${view.roundNo}-${view.itemNo}-steg-${i}`} stair={stair} step={moment} points={clueStepPoints(view, i)} ms={lengths[i]!}
          state={reveal ? 'next' : i === now ? 'now' : i < now ? 'past' : 'next'} />
      ))}
      {view.teams.map((t, i) => (
        <div key={`${t.id}-${moment}`} className={reveal ? 'rum-stand' : 'rum-hop'} style={{ '--loot': u(spots[i]!.width) } as CSSProperties}>
          <StairTeam view={view} team={t} {...spots[i]!} step={moment} locked={!reveal && locked[t.id] !== undefined} row={rows[i]} />
        </div>
      ))}
    </>
  );
}
