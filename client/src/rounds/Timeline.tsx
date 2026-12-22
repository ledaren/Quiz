import { useState } from 'react';
import type { PublicView, TeamView } from '@julquiz/shared';
import { guessLine, rightSlot, slotLabel, slotLetter } from '../timeline';
import { BULB_COLORS } from '../components/Festive';
import type { Act } from './TeamRound';

/** Luckans, lampans och den nya lampans bredd i slingans egen enhet. */
export const GAP = 5, LAMP = 9, NEW = 10;

/** Få lampor ritas större. Slingan är lika stor i alla tre bilderna, därför räknas den nya lampan alltid med. */
export const lampScale = (lamps: number) => Math.min(1.25, 93 / (lamps * (GAP + LAMP) + NEW));

/**
 * Tidslinjen på TV:n: en ljusslinga med årtal som alla lag delar, och luckor med bokstäver emellan.
 * `fresh` är luckan där låtens nya lampa tänds. Lagen under slingan ritas i TimelineScene.
 */
export function LampLine({ years, fresh, year }: { years: number[]; fresh?: number; year?: number }) {
  const slots = Array.from({ length: years.length + 1 }, (_, i) => i);
  return (
    <div className="lamps" style={{ ['--k' as string]: lampScale(years.length), gridTemplateColumns: slots.flatMap(i => [`calc(var(--lu) * ${fresh === i ? NEW : GAP})`, ...(i < years.length ? [`calc(var(--lu) * ${LAMP})`] : [])]).join(' ') }}>
      <div className="lamps-wire" aria-hidden />
      {slots.map(i => (
        <div key={`g${i}`} className="lamp-slot" style={{ gridColumn: i * 2 + 1 }}>
          {fresh === i ? <span className="lamp lamp-new">{year}</span> : <span className="lamp-gap">{slotLetter(i)}</span>}
        </div>
      ))}
      {years.map((y, i) => <span key={`y${i}`} className="lamp" style={{ gridColumn: i * 2 + 2, ['--bulb' as string]: BULB_COLORS[i % 4] }}>{y}</span>)}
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
