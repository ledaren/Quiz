import { useRef } from 'react';

export type GiftState = 'closed' | 'open' | 'coal';

/** Lagets paket i lagets färg. Rätt svar: locket flyger upp och det ligger en stjärna i. Fel svar: en kolbit. */
export function Gift({ state }: { state: GiftState }) {
  // Locket lyfter bara om paketet har varit stängt på den här skärmen, inte när TV:n laddas om mitt i facit.
  const seenClosed = useRef(false);
  if (state === 'closed') seenClosed.current = true;
  return (
    <svg className={`rum-gift rum-gift-${state}${state !== 'closed' && seenClosed.current ? ' rum-unwrap' : ''}`} viewBox="0 0 100 100" aria-hidden>
      {state === 'open' && <g className="rum-inside"><path d="M12 42 0 -8h100L88 42z" fill="#ffe9a8" opacity=".4" /><path d="m50 -4 7.6 15.6 17 2.4-12.3 12 3 17L50 35l-15.3 8 3-17-12.3-12 17-2.4z" fill="#ffd34d" stroke="#8a5a00" strokeWidth="2.5" /></g>}
      <path className="rum-paper" d="M12 42h76v56H12z" />
      <path d="M42 42h16v56H42z" fill="#fff0c9" />
      {state === 'coal' && <path className="rum-inside" d="m27 98 3-20 14-11 18 3 12 13 1 15z" fill="#1c1818" stroke="#6d6463" strokeWidth="2.5" />}
      <g className="rum-lid">
        <path d="M50 24C38 2 20 6 24 15c3 7 16 9 26 9 10 0 23-2 26-9 4-9-14-13-26 9z" fill="none" stroke="#fff0c9" strokeWidth="6" strokeLinejoin="round" />
        <path className="rum-paper" d="M6 24h88v20H6z" />
        <path d="M42 24h16v20H42z" fill="#fff0c9" />
      </g>
    </svg>
  );
}
