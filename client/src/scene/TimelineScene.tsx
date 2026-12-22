import type { CSSProperties } from 'react';
import type { PublicView } from '@julquiz/shared';
import { fitText, resultRows, type ResultRow } from '../resultRows';
import { lampScale, LampLine } from '../rounds/Timeline';
import { colorHex } from '../shared-ui';
import { taskText } from '../taskText';
import { guessLine, rightSlot } from '../timeline';
import { Backdrop } from './Backdrop';
import { useMoveFrom, type At } from './motion';
import { Bubble, ScenePill, SceneTeam, u, type SceneProps } from './parts';
import { silentX, slotXs, spaceOut, teamXs } from './place';

type Team = PublicView['teams'][number];
/** Var slingans luckor och lagens fötter är. */
const LAMPS = 25, FEET = 4;

function LampTeam({ view, team, at, step, width, row, status }: {
  view: PublicView; team: Team; at: At; step: number; width?: number; row?: ResultRow; status?: 'done' | 'wait' | 'none';
}) {
  const from = useMoveFrom(`${view.roundNo}-${view.itemNo}-${team.id}`, step, at);
  const right = row?.verdict === 'right';
  return (
    <SceneTeam team={team} at={at} from={from} nameWidth={width} mood={right ? 'cheer' : row ? 'dim' : undefined} base={right && <i className="rum-shine" aria-hidden />}>
      {status === 'done' && <Bubble tone="ok" text="Har valt ✓" />}
      {status === 'wait' && <Bubble tone="wait" text="Väljer …" />}
      {status === 'none' && <Bubble tone="neutral" text="Inget svar" width={width} />}
      {row && <ScenePill view={view} row={row} />}
    </SceneTeam>
  );
}

/** Tidslinjen: lagen står under ljusslingan och går till luckan de valde. Sedan tänds låtens lampa. */
export function TimelineScene({ view, hold }: SceneProps) {
  const n = view.teams.length;
  const placed = view.phase === 'revealed' && !!view.reveal;
  const reveal = placed && !hold ? view.reveal : undefined;
  const rows = reveal ? resultRows(view) : [];
  const years = guessLine(view);
  const fresh = reveal && rightSlot(years, reveal.year);
  const slots = slotXs(years.length, fresh);
  const chosen = view.teams.map(t => (placed ? view.reveal!.placements?.[t.id] : undefined));
  const silent = chosen.filter(s => s === undefined).length;
  const row = teamXs(n);
  // Lagen utan svar står i egna kolumner längst till höger. Har ingen valt står alla kvar på sin rad.
  const xs = spaceOut(chosen.flatMap(s => (s === undefined ? [] : [slots[s]!])), 14, 8, silent ? 90.5 - silent * 10 : 92);
  let k = 0, q = 0;
  const places = view.teams.map((_, i): { at: At; width?: number } => {
    // Raden om en stöld är hög: laget blir mindre så att den ryms under slingan.
    const size = rows[i]?.grinch ? 8.5 : rows[i]?.verdict === 'right' ? 16 : rows[i] ? 13 : 15;
    if (!placed || silent === n) return { at: { x: row[i]!, bottom: FEET, size } };
    if (chosen[i] === undefined) return { at: { x: silentX(q++, silent), bottom: FEET, size: 8.5 }, width: 9.6 };
    return { at: { x: xs[k++]!, bottom: FEET, size }, width: 13.4 };
  });
  const over = view.phase === 'playing' && view.answersOpened;
  const status = (t: Team, i: number) => (placed ? (chosen[i] === undefined ? 'none' as const : undefined)
    : view.answeredTeamIds.includes(t.id) ? 'done' as const : view.phase === 'answering' ? 'wait' as const : over ? 'none' as const : undefined);
  const title = over ? 'Tiden är ute!' : taskText(view);
  const step = reveal ? 2 : hold ? 1 : 0;
  return (
    <>
      <Backdrop type="timeline" />
      {reveal ? (
        <div className="rum-top">
          <h1 className="rum-year">{reveal.year}</h1>
          <p className="rum-song" style={{ fontSize: u(fitText(`${reveal.title}, ${reveal.artist}`, 2.3, 84, 1, .56, 1.5)) }}>{reveal.title}, {reveal.artist}</p>
        </div>
      ) : hold ? (
        <div className="rum-top" role="status"><h1 className="rum-title">Så gissade lagen</h1></div>
      ) : (
        <div className="rum-top">
          <h1 className="rum-title">{title}</h1>
          {/* De första låtarna: en rad som säger hur man svarar. Sedan kan alla det. */}
          {view.phase === 'answering' && view.itemNo <= 2 && <p className="rum-kicker rum-scale">Välj en lucka i mobilen</p>}
          {!over && <div className="rum-eq" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>}
        </div>
      )}
      {placed && (
        <svg className="rum-strokes" viewBox="0 0 100 56.25" aria-hidden>
          {view.teams.map((t, i) => chosen[i] !== undefined && (
            <g key={t.id} className="rum-stroke" style={{ '--team': colorHex(t.color) } as CSSProperties}>
              <line x1={places[i]!.at.x} y1={56.25 - FEET - places[i]!.at.size - .6} x2={slots[chosen[i]!]} y2={56.25 - LAMPS - lampScale(years.length)} />
            </g>
          ))}
        </svg>
      )}
      <div className="rum-lamps"><LampLine years={years} fresh={fresh} year={reveal?.year} /></div>
      <div className={reveal ? 'rum-landed' : undefined}>
        {/* Nytt steg, ny figur: annars börjar rörelsen inte om när lagen redan har gått en gång. */}
        {view.teams.map((t, i) => <LampTeam key={`${t.id}-${step}`} view={view} team={t} {...places[i]!} step={step} row={rows[i]} status={status(t, i)} />)}
      </div>
    </>
  );
}
