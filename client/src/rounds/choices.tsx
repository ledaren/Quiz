import { useState } from 'react';
import type { PublicView, TeamView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { pointsLabel } from '../taskText';

/** Flervalets fyra symboler, i alternativens ordning. */
export const CHOICE_SYMBOLS = ['▲', '◆', '●', '■'] as const;

type Q = NonNullable<PublicView['questions']>[number];
type Act = (action: Record<string, unknown>) => Promise<unknown>;

/** Mobilen: fyra stora färgknappar per fråga. Ett tryck väljer (och byter) svar tills tiden är ute. */
export function ChoiceAnswers({ view, act }: { view: TeamView; act: Act }) {
  const [error, setError] = useState('');
  const [sending, setSending] = useState<string>();
  const mine = view.myTexts ?? {};
  const pick = async (q: Q, choice: string) => {
    setError(''); setSending(q.id);
    try { await act({ type: 'submitTexts', texts: { ...mine, [q.id]: choice } }); } catch (e) { setError((e as Error).message); } finally { setSending(undefined); }
  };
  const qs = view.questions ?? [];
  const done = qs.every(q => mine[q.id] !== undefined);
  return (
    <div className="stack">
      {qs.map(q => {
        const hidden = view.myFifty?.hidden?.[q.id] ?? [];
        return (
          <fieldset key={q.id} className="choice-q">
            <legend>{q.text} <small className="q-pts-phone">{pointsLabel(view.roundType, q.points)}</small></legend>
            <div className="choices">
              {(q.choices ?? []).map((c, i) => {
                const on = mine[q.id] === c;
                const gone = hidden.includes(c);
                return (
                  <button key={c} type="button" className={`choice choice-${i}${on ? ' on' : ''}`} aria-pressed={on}
                    disabled={gone || sending === q.id} onClick={() => void pick(q, c)}>
                    <span className="choice-sym" aria-hidden>{CHOICE_SYMBOLS[i]}</span>
                    <span className="choice-text">{gone ? '–' : c}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="sent">{done ? 'Svaret är låst. Ni kan byta tills tiden är ute.' : 'Tryck på ett alternativ.'}</p>
    </div>
  );
}

/** TV:n: alternativen som brickor. Vid facit lyser rätt svar och lagen står vid det de valde. */
export function ChoiceBoard({ view, q }: { view: PublicView; q: Q }) {
  const r = view.reveal;
  const answer = r?.questionAnswers?.[q.id];
  return (
    <div className="choice-board">
      {(q.choices ?? []).map((c, i) => {
        const teams = r ? view.teams.filter(t => r.texts?.[t.id]?.[q.id] === c) : [];
        const state = answer === undefined ? '' : c === answer ? ' choice-right' : ' choice-out';
        return (
          <div key={c} className={`choice choice-${i}${state}`}>
            <span className="choice-sym" aria-hidden>{CHOICE_SYMBOLS[i]}</span>
            <span className="choice-text">{c}</span>
            {teams.length > 0 && (
              <span className="choice-teams">
                {teams.map(t => <span key={t.id} className="chip chip-on" style={{ ['--team' as string]: colorHex(t.color) }}>{t.name}</span>)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
