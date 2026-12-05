import { useEffect, useState } from 'react';

const MIN = 1900, MAX = 2030;

/** Fyra siffror i stora rutor och en egen knappsats, så att man kan svara snabbt med tummen. */
export default function YearKeypad({ initial, disabled, onSubmit }: { initial?: number; disabled?: boolean; onSubmit: (year: number) => Promise<void> }) {
  const [digits, setDigits] = useState(initial ? String(initial) : '');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { if (initial) setDigits(String(initial)); }, [initial]);

  const press = (d: string) => { setError(''); setDigits(s => (s.length < 4 ? s + d : s)); };
  const back = () => { setError(''); setDigits(s => s.slice(0, -1)); };
  const year = Number(digits);
  const valid = digits.length === 4 && year >= MIN && year <= MAX;

  const submit = async () => {
    if (!valid) return setError(`Skriv ett år mellan ${MIN} och ${MAX}`);
    setSending(true);
    try { await onSubmit(year); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (disabled) return;
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') back();
      else if (e.key === 'Enter') void submit();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  return (
    <div className="keypad-wrap">
      <div className="year-slots" aria-live="polite" aria-label={`Ditt årtal: ${digits || 'tomt'}`}>
        {[0, 1, 2, 3].map(i => <span key={i} className={`slot${digits[i] ? ' filled' : ''}`}>{digits[i] ?? ''}</span>)}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="keypad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(d => (
          <button key={d} className="key" disabled={disabled} onClick={() => press(d)}>{d}</button>
        ))}
        <button className="key key-fn" disabled={disabled} onClick={back} aria-label="Sudda">⌫</button>
        <button className="key" disabled={disabled} onClick={() => press('0')}>0</button>
        <button className="key key-send" disabled={disabled || sending || !valid} onClick={submit}>Skicka</button>
      </div>
    </div>
  );
}
