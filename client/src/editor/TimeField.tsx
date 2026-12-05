import { useEffect, useState } from 'react';
import { formatTime, parseTime } from './quizDraft';

/** Tid som m:ss. Tomt fält = ingen tid (om fältet är frivilligt). */
export function TimeField({ label, value, onChange, optional, children }: {
  label: string; value?: number; onChange: (ms: number | undefined) => void; optional?: boolean; children?: React.ReactNode;
}) {
  const [text, setText] = useState(value === undefined ? '' : formatTime(value));
  const [bad, setBad] = useState(false);
  useEffect(() => { setText(value === undefined ? '' : formatTime(value)); setBad(false); }, [value]);
  const commit = () => {
    if (!text.trim()) {
      setBad(!optional);
      if (optional) onChange(undefined);
      return;
    }
    const ms = parseTime(text);
    setBad(ms === undefined);
    if (ms !== undefined) onChange(ms);
  };
  return (
    <div className="field">
      <span>{label}</span>
      <div className="row">
        <input className="time-input" value={text} placeholder={optional ? '–' : '0:00'} aria-label={label} aria-invalid={bad}
          onChange={e => setText(e.target.value)} onBlur={commit} onKeyDown={e => { if (e.key === 'Enter') commit(); }} />
        {children}
      </div>
      {bad && <small className="field-error">Skriv tiden som m:ss, till exempel 1:05</small>}
    </div>
  );
}
