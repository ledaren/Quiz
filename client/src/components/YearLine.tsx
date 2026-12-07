import type { PublicView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { linePos } from '../yearSlider';
import { labelLanes } from '../podium';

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
  // Etiketterna får egna rader så att de inte krockar med varandra eller med den gula stapeln.
  // Etikettens bredd i procent av linjen, uppskattad från antalet tecken ("Pepparkakorna 1978 +3").
  const widths = guesses.map(t => (t.name.length + 5 + (points[t.id] ? 3 : 0) + (r.closest?.includes(t.id) ? 9 : 0)) * 1.1 + 2);
  const lanes = labelLanes(guesses.map(t => linePos(r.answers[t.id], range)), linePos(r.year, range), 9, widths);
  return (
    <div className="yl">
      <p className="year-flip yl-year">{String(r.year).split('').map((d, i) => <span key={i} style={{ animationDelay: `${900 + i * 120}ms` }}>{d}</span>)}</p>
      <div className="yl-track">
        <div className="yl-line" />
        {decades.map(d => <span key={d} className="yl-tick" style={{ left: `${linePos(d, range)}%` }}>{d}</span>)}
        <span className="yl-correct" style={{ left: `${linePos(r.year, range)}%` }} aria-label={`Rätt år ${r.year}`} />
        {guesses.map((t, i) => {
          const p = points[t.id];
          return (
            <span key={t.id} className={`yl-dot ${lanes[i] % 2 ? 'yl-below' : 'yl-above'}${p ? ' yl-hit' : ''}${closest.has(t.id) ? ' yl-closest' : ''}`}
              style={{ left: `${linePos(r.answers[t.id], range)}%`, ['--team' as string]: colorHex(t.color), ['--lv' as string]: Math.floor(lanes[i] / 2), animationDelay: `${i * 120}ms` }}>
              <span className="yl-label">{closest.has(t.id) && <b className="yl-best">{r.answers[t.id] === r.year ? 'Exakt!' : 'Närmast!'}</b>}<strong>{t.name}</strong> {r.answers[t.id]}{p ? <em> +{p}</em> : null}</span>
            </span>
          );
        })}
      </div>
      <p className="reveal-song">{r.artist} – {r.title}</p>
    </div>
  );
}
