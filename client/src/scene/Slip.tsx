import type { CSSProperties } from 'react';
import { fitText, type ResultRow } from '../resultRows';
import { u } from './parts';

/**
 * Lappen laget håller upp. turned visar baksidan: svaret finns då inte ens i sidan, så att ingen kan läsa det i förväg.
 * Utan row står bara note på den. Lappen växer uppåt när svaren är långa.
 */
export function Slip({ row, turned, note = '', width, height }: { row?: ResultRow; turned: boolean; note?: string; width: number; height: number }) {
  const tone = turned || !row ? '' : row.verdict === 'right' || row.verdict === 'half' ? ' rum-slip-ok' : ' rum-slip-wrong';
  const lines = turned ? [{ mark: '', text: '?' }] : !row ? [{ mark: '', text: note }] : row.parts ?? [{ mark: '', text: row.answer }];
  // Fem rader rymmer det längsta svaret, 80 tecken. Flera svar får två rader var, och det som inte ryms klipps.
  const rows = lines.length > 1 ? 2 : 5;
  const size = turned ? 3.2 : !row ? 2.3 : Math.min(...lines.map(l => {
    const text = l.mark ? `${l.mark} ${l.text}` : l.text;
    const room = width - 1.6;
    return Math.max(fitText(text, 2, room, 1, .6, 1.4), fitText(text, 1.6, room, rows, .62, 1.1));
  }));
  return (
    <div className={`rum-slip${turned ? ' rum-slip-turned' : ''}${tone}`} style={{ width: u(width), minHeight: u(height), marginLeft: u(-width / 2), fontSize: u(size) }}>
      {lines.map((l, i) => <p key={i} style={{ WebkitLineClamp: rows } as CSSProperties}>{l.mark && <b>{l.mark} </b>}{l.text}</p>)}
    </div>
  );
}
