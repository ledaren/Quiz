import { useEffect, useRef, useState } from 'react';
import { clampYear, crossedDecade, startYear, type YearRange } from '../yearSlider';

/** Årtal med slider och ±1-knappar, så att man når exakt år utan att dra pixelnoggrant. */
export default function YearSlider({ range, initial, locked, disabled, onSubmit }: { range: YearRange; initial?: number; locked?: number; disabled?: boolean; onSubmit: (year: number) => Promise<void> }) {
  const [year, setYear] = useState(() => startYear(range, initial));
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const last = useRef(year);
  useEffect(() => { setYear(y => clampYear(y, range)); }, [range.min, range.max]);

  const set = (next: number) => {
    const y = clampYear(next, range);
    if (crossedDecade(last.current, y)) navigator.vibrate?.(10);
    last.current = y;
    setError('');
    setYear(y);
  };
  const submit = async () => {
    setSending(true);
    try { await onSubmit(year); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };

  return (
    <div className="ys">
      <p className="ys-year" aria-live="polite">{year}</p>
      <div className="ys-row">
        <button className="ys-step" disabled={disabled || year <= range.min} onClick={() => set(year - 1)} aria-label="Ett år tidigare">−1</button>
        <input className="ys-range" type="range" min={range.min} max={range.max} step={1} value={year} disabled={disabled}
          aria-label="Årtal" onChange={e => set(Number(e.target.value))} />
        <button className="ys-step" disabled={disabled || year >= range.max} onClick={() => set(year + 1)} aria-label="Ett år senare">+1</button>
      </div>
      <div className="ys-ends" aria-hidden><span>{range.min}</span><span>{range.max}</span></div>
      {error && <p className="error" role="alert">{error}</p>}
      {/* Knappen säger om det som syns är det som är låst, så att ingen tror att ett ändrat år redan gäller. */}
      <button className={`btn ys-send${locked === year ? ' btn-quiet' : ''}`} disabled={disabled || sending || locked === year} onClick={submit}>
        {locked === year ? `${year} är låst ✓` : locked !== undefined ? `Ändra till ${year}` : 'Lås svaret'}
      </button>
    </div>
  );
}
