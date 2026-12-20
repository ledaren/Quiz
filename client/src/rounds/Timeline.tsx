import { useState, type ReactNode } from 'react';
import type { PublicView, TeamView } from '@julquiz/shared';
import { colorHex, TeamDot } from '../shared-ui';
import { resultRows } from '../resultRows';
import { guessLine, rightSlot, slotLabel, slotLetter } from '../timeline';
import { BULB_COLORS } from '../components/Festive';
import { boardDelay } from './GrinchHeist';
import { LootLine, ResultPill } from './ResultBoard';
import type { Act } from './TeamRound';

/** Luckans, lampans och den nya lampans bredd i slingans egen enhet. */
const GAP = 5, LAMP = 9, NEW = 10;

/**
 * Tidslinjen på TV:n: en ljusslinga med årtal som alla lag delar, och luckor med bokstäver emellan.
 * `fresh` är luckan där låtens nya lampa tänds, `under` det som står under varje lucka (lagen).
 */
export function LampLine({ years, fresh, year, under }: { years: number[]; fresh?: number; year?: number; under?: (slot: number) => ReactNode }) {
  // Få lampor ritas större. Slingan är lika stor i alla tre bilderna, därför räknas den nya lampan alltid med.
  const scale = Math.min(1.25, 93 / (years.length * (GAP + LAMP) + NEW));
  const slots = Array.from({ length: years.length + 1 }, (_, i) => i);
  return (
    <div className="lamps" style={{ ['--k' as string]: scale, gridTemplateColumns: slots.flatMap(i => [`calc(var(--lu) * ${fresh === i ? NEW : GAP})`, ...(i < years.length ? [`calc(var(--lu) * ${LAMP})`] : [])]).join(' ') }}>
      <div className="lamps-wire" aria-hidden />
      {slots.map(i => (
        <div key={`g${i}`} className="lamp-slot" style={{ gridColumn: i * 2 + 1 }}>
          {fresh === i ? <span className="lamp lamp-new">{year}</span> : <span className="lamp-gap">{slotLetter(i)}</span>}
        </div>
      ))}
      {years.map((y, i) => <span key={`y${i}`} className="lamp" style={{ gridColumn: i * 2 + 2, ['--bulb' as string]: BULB_COLORS[i % 4] }}>{y}</span>)}
      {under && slots.map(i => <div key={`u${i}`} className={`lamp-under${i === 0 ? ' lamp-under-first' : i === years.length ? ' lamp-under-last' : ''}`} style={{ gridColumn: i * 2 + 1 }}>{under(i)}</div>)}
    </div>
  );
}

/** Lagens figurer under luckorna de valde. Med `result` står poängen under varje figur. */
function Placed({ view, result = false }: { view: PublicView; result?: boolean }) {
  const r = view.reveal!;
  const line = guessLine(view);
  const rows = resultRows(view);
  const wait = boardDelay(view.roundType);
  const tiles = (slot: number | undefined) => view.teams.filter(t => r.placements?.[t.id] === slot).map(t => {
    const row = rows.find(x => x.teamId === t.id);
    return (
      <li key={t.id} className={`lamp-team${result && row ? ` rb-${row.verdict}` : ''}`} style={{ ['--team' as string]: colorHex(t.color) }} aria-label={t.name}>
        <TeamDot team={t} />
        {result && row && slot !== undefined && <ResultPill view={view} row={row} delay={wait} />}
      </li>
    );
  });
  const stack = (slot: number) => {
    const ts = tiles(slot);
    return ts.length ? <ul className="lamp-teams" style={{ gridTemplateColumns: `repeat(${Math.ceil(ts.length / 2)}, auto)` }}>{ts}</ul> : null;
  };
  const none = tiles(undefined);
  return (
    <div className="lamp-below">
      <LampLine years={line} under={stack} {...(result ? { fresh: rightSlot(line, r.year), year: r.year } : {})} />
      {none.length > 0 && <div className="lamp-none"><span>Inget svar</span><ul className="lamp-teams">{none}</ul></div>}
      {result && rows.map(row => row.grinch && <LootLine key={row.teamId} view={view} row={row} />)}
    </div>
  );
}

/** TV:n under trumvirveln: var lagen lade låten. Året är fortfarande hemligt. */
export function TimelineGuesses({ view }: { view: PublicView }) {
  return (
    <div className="screen-center lamp-scene" role="status">
      <div className="lamp-head"><h1 className="task-small">Så gissade lagen</h1></div>
      <Placed view={view} />
    </div>
  );
}

/** TV:n vid facit: låtens lampa tänds på sin plats, och poängen kommer under lagens figurer. */
export function TimelineFacit({ view }: { view: PublicView }) {
  const r = view.reveal!;
  return (
    <div className="screen-center lamp-scene">
      <div className="lamp-head">
        <h1 className="lamp-year">{r.year}</h1>
        <p className="lamp-song">{r.title}, {r.artist}</p>
      </div>
      <Placed view={view} result />
    </div>
  );
}

/** Mobilen: alla luckor som knappar, med samma bokstäver som på TV:n. */
export function TimelinePlacer({ view, act }: { view: TeamView; act: Act }) {
  const [error, setError] = useState('');
  const years = guessLine(view);
  const pick = (slot: number) => { setError(''); act({ type: 'place', slot }).catch(e => setError((e as Error).message)); };
  return (
    <>
      <ol className="slots">
        {Array.from({ length: years.length + 1 }, (_, i) => (
          <li key={i}>
            <button type="button" className={`slot-btn${view.myPlacement === i ? ' picked' : ''}`} onClick={() => pick(i)} aria-pressed={view.myPlacement === i}>
              <b>{slotLetter(i)}</b> {slotLabel(years, i)}{view.myPlacement === i ? ' ✓' : ''}
            </button>
          </li>
        ))}
      </ol>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

/** Mobilens rad vid facit: vad laget valde och var låten hörde hemma. */
export function placementLine(view: PublicView, teamId: string): string {
  const r = view.reveal!;
  const slot = r.placements?.[teamId];
  if (slot === undefined) return 'Ni valde ingen lucka.';
  const line = guessLine(view);
  const mine = `Ni valde ${slotLetter(slot)}: ${slotLabel(line, slot)}.`;
  return r.winners.includes(teamId) ? `${mine} Rätt plats!` : `${mine} Rätt var ${slotLetter(rightSlot(line, r.year))}.`;
}
