import type { CSSProperties } from 'react';
import type { PublicView } from '@julquiz/shared';
import { fitText, resultRows, type ResultRow } from '../resultRows';
import { colorHex } from '../shared-ui';
import { taskText } from '../taskText';
import type { YearRange } from '../yearSlider';
import { Backdrop } from './Backdrop';
import { useMoveFrom, type At } from './motion';
import { Bubble, Roll, ScenePill, SceneTeam, u, verdictBubble, type SceneProps } from './parts';
import { lineSpot, silentX, teamXs, yearLineEnd, yearSpots } from './place';

type Team = PublicView['teams'][number];
const LINE = 12, FEET = 14.5, SIZE = 13;

/** Årtiondena under linjen, glesare om de annars krockar. Det som ligger under årslampan tas bort. */
function decades(range: YearRange, end: number, lamp?: number): { year: number; x: number }[] {
  const all = (step: number) => {
    const out: { year: number; x: number }[] = [];
    for (let y = Math.ceil(range.min / step) * step; y <= range.max; y += step) out.push({ year: y, x: lineSpot(y, range, end) });
    return out;
  };
  const ten = all(10);
  return ((end - 6) / Math.max(1, ten.length) < 7.5 ? all(20) : ten).filter(d => lamp === undefined || Math.abs(d.x - lamp) > 9);
}

/** Ett lag vid årslinjen. Vid facit ligger gissningen kvar i bubblan tills året har tänts. */
function YearTeam({ view, team, at, step, line, width, row, status, guess }: {
  view: PublicView; team: Team; at: At; step: number; line: boolean; width: number; row?: ResultRow; status?: 'done' | 'wait' | 'none'; guess?: number;
}) {
  const from = useMoveFrom(`${view.roundNo}-${view.itemNo}-${team.id}`, step, at);
  // Den som står närmast växer, men inte när raden om Grinchen ska få plats ovanför.
  const won = row?.verdict === 'right' && !row.grinch && !!view.reveal?.closest?.includes(team.id);
  const text = guess === undefined ? 'Inget svar' : String(guess);
  return (
    <div className={`${line ? 'rum-on-line' : ''}${won ? ' rum-won' : ''}`}>
      <SceneTeam team={team} at={at} from={from} nameWidth={line ? width : undefined} mood={won ? 'cheer' : undefined}
        base={won && <i className="rum-shine" aria-hidden />}>
        {row ? <>
          <div className="rum-turn">
            <div className="rum-before" aria-hidden><Bubble tone="neutral" text={text} width={width} /></div>
            <div className="rum-late"><Bubble {...verdictBubble(row)} {...(guess === undefined && { text })} width={width} /></div>
          </div>
          <ScenePill view={view} row={row} />
        </>
          : line ? <Bubble tone="neutral" text={text} width={width} />
          : status === 'done' ? <Bubble tone="ok" text="Har svarat ✓" />
          : status === 'wait' ? <Bubble tone="wait" text="Gissar …" />
          : status === 'none' && <Bubble tone="neutral" text="Inget svar" />}
      </SceneTeam>
    </div>
  );
}

/** Närmast året: lagen står på isen och ställer sig vid sitt år på linjen. Sedan tänds det rätta året. */
export function NearYearScene({ view, hold }: SceneProps) {
  const n = view.teams.length;
  const line = view.phase === 'revealed' && !!view.reveal;
  const reveal = line && !hold ? view.reveal : undefined;
  const rows = reveal ? resultRows(view) : [];
  const range = view.yearRange ?? { min: 1950, max: 2025 };
  const guesses = view.teams.map(t => (line ? view.reveal!.answers[t.id] : undefined));
  const silent = view.teams.filter((_, i) => guesses[i] === undefined);
  const nobody = silent.length === n;
  const spots = yearSpots(guesses, range);
  const end = yearLineEnd(guesses);
  const lamp = reveal && lineSpot(reveal.year, range, end);
  const row = teamXs(n);
  // Raden om Grinchen är hög: laget blir mindre så att den ryms under låtens titel.
  const place = (i: number): { at: At; width: number } => {
    if (!line) return { at: { x: row[i]!, bottom: 5.5, size: 16 }, width: 17 };
    if (nobody) return { at: { x: row[i]!, bottom: FEET, size: SIZE }, width: 17 };
    if (guesses[i] === undefined) return { at: { x: silentX(silent.indexOf(view.teams[i]!), silent.length), bottom: FEET, size: 8.5 }, width: 9.6 };
    return { at: { x: spots[i]!.x, bottom: FEET, size: rows[i]?.grinch ? 10 : SIZE }, width: 13.4 };
  };
  const over = view.phase === 'playing' && view.answersOpened;
  const status = (t: Team) => (view.answeredTeamIds.includes(t.id) ? 'done' as const : view.phase === 'answering' ? 'wait' as const : over ? 'none' as const : undefined);
  const title = over ? 'Tiden är ute!' : taskText(view);
  return (
    <>
      <Backdrop type="nearYear" />
      {reveal ? (
        <div className="rum-top rum-late">
          <h1 className="rum-year">{reveal.year}</h1>
          <p className="rum-song" style={{ fontSize: u(fitText(`${reveal.title}, ${reveal.artist}`, 2.3, 84, 1, .56, 1.5)) }}>{reveal.title}, {reveal.artist}</p>
        </div>
      ) : hold ? (nobody ? <Roll /> : (
        <div className="rum-top" role="status">
          <h1 className="rum-title">Så gissade lagen</h1>
          <p className="rum-song">Vem står närmast?</p>
        </div>
      )) : (
        <div className="rum-top">
          <h1 className="rum-title" style={{ fontSize: u(fitText(title, 4.8, 84, 1, .68)) }}>{title}</h1>
          {view.scoring && <p className="rum-kicker rum-scale">{view.scoring}</p>}
          {!over && <div className="rum-eq" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>}
        </div>
      )}
      {line && <>
        <div className="rum-years" aria-hidden>
          <i className="rum-years-line" style={{ width: u(end - 6) }} />
          {decades(range, end, lamp).map(d => <span key={d.year} style={{ left: u(d.x) }}>{d.year}</span>)}
        </div>
        <svg className="rum-strokes" viewBox="0 0 100 56.25" aria-hidden>
          {view.teams.map((t, i) => guesses[i] !== undefined && (
            <g key={t.id} className="rum-stroke" style={{ '--team': colorHex(t.color) } as CSSProperties}>
              <line x1={spots[i]!.x} y1={56.25 - FEET - .4} x2={spots[i]!.point} y2={56.25 - LINE} />
              <circle cx={spots[i]!.point} cy={56.25 - LINE} r={1} />
            </g>
          ))}
        </svg>
        {lamp !== undefined && <div className="rum-year-lamp" style={{ left: u(Math.min(93, Math.max(7, lamp))) }}><b className="rum-late">{reveal!.year}</b></div>}
      </>}
      {view.teams.map((t, i) => (
        <YearTeam key={t.id} view={view} team={t} {...place(i)} step={reveal ? 2 : hold ? 1 : 0} line={line} row={rows[i]} status={status(t)} guess={guesses[i]} />
      ))}
    </>
  );
}
