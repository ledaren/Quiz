import { useLayoutEffect, useRef, useState } from 'react';
import type { PublicView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { linePos } from '../yearSlider';
import { placeLabels } from '../yearLabels';

/** Radavstånd och avstånd till linjen för etiketterna, i em (linjens teckenstorlek). */
const PITCH = 1.75;
const ABOVE = 1.1; // linjen → närmaste etikettens underkant ovanför
const BELOW = 1.9; // linjen → närmaste etikettens överkant under (årtiondena står emellan)
const LABEL_H = 1.5;

/** TV:ns facit i Närmast året: lagens gissningar som prickar, sedan faller rätt år ner och träffarna lyser. */
export function YearLine({ view }: { view: PublicView }) {
  const r = view.reveal!;
  const range = view.yearRange ?? { min: 1950, max: 2025 };
  const points = r.points ?? {};
  const closest = new Set(r.closest ?? []);
  const decades: number[] = [];
  for (let d = Math.ceil(range.min / 10) * 10; d <= range.max; d += 10) decades.push(d);
  const guesses = view.teams
    .filter(t => r.answers[t.id] !== undefined)
    .sort((a, b) => r.answers[a.id] - r.answers[b.id]);
  const pos = guesses.map(t => linePos(r.answers[t.id], range));
  const correct = linePos(r.year, range);

  // Etiketternas bredd mäts (procent av linjen) innan något ritas; första gången används en uppskattning.
  const track = useRef<HTMLDivElement>(null);
  const labels = useRef<(HTMLSpanElement | null)[]>([]);
  const [measured, setMeasured] = useState<number[]>();
  const estimate = guesses.map(t => (t.name.length + 5 + (points[t.id] ? 3 : 0) + (closest.has(t.id) ? 9 : 0)) * 1.1 + 2);
  const widths = measured?.length === guesses.length ? measured : estimate;
  useLayoutEffect(() => {
    const tw = track.current?.offsetWidth;
    if (!tw) return;
    const w = guesses.map((_, i) => ((labels.current[i]?.offsetWidth ?? 0) / tw) * 100);
    if (w.some((x, i) => Math.abs(x - (widths[i] ?? 0)) > 0.5)) setMeasured(w);
  });

  const spots = placeLabels(pos, widths, correct);
  const levels = (side: number) => Math.max(0, ...spots.filter(s => s.lane % 2 === side).map(s => Math.floor(s.lane / 2) + 1));
  // Linjen står så långt ner att alla rader ovanför ryms, och banan är så hög att raderna under ryms.
  const up = Math.max(6, ABOVE + levels(0) * PITCH + 0.3);
  const down = Math.max(3, BELOW + levels(1) * PITCH);
  const top = (lane: number) => lane % 2 ? up + BELOW + Math.floor(lane / 2) * PITCH : up - ABOVE - Math.floor(lane / 2) * PITCH - LABEL_H;
  return (
    <div className="yl">
      <p className="year-flip yl-year">{String(r.year).split('').map((d, i) => <span key={i} style={{ animationDelay: `${900 + i * 120}ms` }}>{d}</span>)}</p>
      <div className="yl-track" ref={track} style={{ height: `${up + down}em`, ['--up' as string]: `${up}em` }}>
        <div className="yl-line" />
        {decades.map(d => <span key={d} className="yl-tick" style={{ left: `${linePos(d, range)}%` }}>{d}</span>)}
        <span className="yl-correct" style={{ left: `${correct}%` }} aria-label={`Rätt år ${r.year}`} />
        {guesses.map((t, i) => {
          const s = spots[i];
          const above = s.lane % 2 === 0;
          const labelTop = top(s.lane);
          // Strecket går från pricken till etiketten.
          const stem = above ? { top: `${labelTop + LABEL_H}em`, height: `${up - labelTop - LABEL_H}em` } : { top: `${up}em`, height: `${labelTop - up}em` };
          return <span key={`s${t.id}`} className="yl-stem" style={{ left: `${pos[i]}%`, ...stem, ['--team' as string]: colorHex(t.color), animationDelay: `${i * 120}ms` }} />;
        })}
        {guesses.map((t, i) => {
          const p = points[t.id];
          return (
            <span key={t.id} className={`yl-dot${p ? ' yl-hit' : ''}${closest.has(t.id) ? ' yl-closest' : ''}`}
              style={{ left: `${pos[i]}%`, ['--team' as string]: colorHex(t.color), animationDelay: `${i * 120}ms` }} />
          );
        })}
        {guesses.map((t, i) => {
          const p = points[t.id];
          return (
            <span key={`l${t.id}`} className={`yl-spot${p ? ' yl-hit' : ''}${closest.has(t.id) ? ' yl-closest' : ''}`}
              style={{ left: `${spots[i].center}%`, top: `${top(spots[i].lane)}em`, ['--team' as string]: colorHex(t.color), animationDelay: `${i * 120}ms` }}>
              <span className="yl-label" ref={el => { labels.current[i] = el; }}>
                {closest.has(t.id) && <b className="yl-best">{r.answers[t.id] === r.year ? 'Exakt!' : 'Närmast!'}</b>}<strong>{t.name}</strong> {r.answers[t.id]}{p ? <em> +{p}</em> : null}
              </span>
            </span>
          );
        })}
      </div>
      <p className="reveal-song">{r.artist} – {r.title}</p>
      <NoGuess view={view} ids={view.teams.filter(t => r.answers[t.id] === undefined).map(t => t.id)} />
    </div>
  );
}

/** Lag som inte gissade, så att ingen tror att deras svar försvann. */
export function NoGuess({ view, ids }: { view: PublicView; ids: string[] }) {
  if (!ids.length) return null;
  return (
    <ul className="no-guess">
      {ids.map(id => {
        const t = view.teams.find(x => x.id === id);
        return t ? <li key={id} style={{ ['--team' as string]: colorHex(t.color) }}><span className="dot" aria-hidden /> {t.name} – ingen gissning</li> : null;
      })}
    </ul>
  );
}
