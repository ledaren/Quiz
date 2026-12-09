import { useState } from 'react';
import type { PublicView, TeamView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { pointsLabel } from '../taskText';

/** Flervalets fyra symboler, i alternativens ordning. */
export const CHOICE_SYMBOLS = ['▲', '◆', '●', '■'] as const;

type Q = NonNullable<PublicView['questions']>[number];
type Act = (action: Record<string, unknown>) => Promise<unknown>;

/** "Fråga 1 av 2" när låten har flera frågor, annars inget. */
export const questionOf = (v: PublicView) => ((v.questionCount ?? 1) > 1 ? `Fråga ${v.questionNo} av ${v.questionCount}` : '');

const symbolFor = (q: Q, choice: string) => CHOICE_SYMBOLS[(q.choices ?? []).indexOf(choice)] ?? '';

/** Mobilen: aktuell fråga med fyra stora färgknappar. Första trycket låser svaret. */
export function ChoiceAnswers({ view, act }: { view: TeamView; act: Act }) {
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const q = view.questions?.[0];
  if (!q) return null;
  const mine = view.myTexts?.[q.id];
  const hidden = view.myFifty?.hidden?.[q.id] ?? [];
  const pick = async (choice: string) => {
    setError(''); setSending(true);
    try { await act({ type: 'submitTexts', texts: { [q.id]: choice } }); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  return (
    <div className="choice-q">
      <p className="choice-legend">{questionOf(view) && <small className="q-of">{questionOf(view)}</small>}{q.text} <small className="q-pts-phone">{pointsLabel(view.roundType, q.points)}</small></p>
      <div className="choices">
        {(q.choices ?? []).map((c, i) => {
          const on = mine === c;
          const gone = hidden.includes(c);
          return (
            <button key={c} type="button" className={`choice choice-${i}${on ? ' on' : ''}${mine !== undefined && !on ? ' choice-dim' : ''}`} aria-pressed={on}
              disabled={gone || sending || mine !== undefined} onClick={() => void pick(c)}>
              <span className="choice-sym" aria-hidden>{CHOICE_SYMBOLS[i]}</span>
              <span className="choice-text">{gone ? '–' : c}</span>
            </button>
          );
        })}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="sent">{mine !== undefined ? `Svar låst: ${symbolFor(q, mine)} ${mine}` : 'Tryck på ett alternativ – svaret låses direkt.'}</p>
    </div>
  );
}

/** Mobilen mellan frågorna: låst svar i väntan på svaret, eller rätt/fel när värden visat det. */
export function ChoiceResult({ view }: { view: TeamView }) {
  const q = view.questions?.[0];
  if (!q) return null;
  const mine = view.myTexts?.[q.id];
  const r = view.questionReveal;
  if (!r) {
    return mine === undefined ? null : (
      <section className="wait">
        <h2>Svar låst</h2>
        <p>{symbolFor(q, mine)} {mine}</p>
        <p className="muted">Titta på TV:n – svaret kommer.</p>
      </section>
    );
  }
  const right = mine === r.answer;
  return (
    <section className="wait">
      {right && <p className="right-burst" aria-hidden>Rätt!</p>}
      {!right && <p className={`wrong-note${mine === undefined ? ' wrong-none' : ''}`}>{mine === undefined ? 'Inget svar' : 'Fel'}</p>}
      {!right && <p>Rätt svar: <strong>{symbolFor(q, r.answer)} {r.answer}</strong></p>}
      <p className="muted">{(view.questionNo ?? 1) < (view.questionCount ?? 1) ? 'Nästa fråga kommer strax.' : 'Poängen räknas vid facit.'}</p>
    </section>
  );
}

/** TV:n: alternativen som brickor. När svaret visas lyser rätt svar och lagen står vid det de valde. */
export function ChoiceBoard({ view, q }: { view: PublicView; q: Q }) {
  const qr = view.questionReveal?.questionId === q.id ? view.questionReveal : undefined;
  const answer = qr ? qr.answer : view.reveal?.questionAnswers?.[q.id];
  const pickOf = (teamId: string) => (qr ? qr.picks[teamId] : view.reveal?.texts?.[teamId]?.[q.id]);
  return (
    <div className="choice-board">
      {(q.choices ?? []).map((c, i) => {
        const teams = answer === undefined ? [] : view.teams.filter(t => pickOf(t.id) === c);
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

/** TV:n vid låtens facit: frågorna i kortform med rätt svar och vilka lag som hade rätt. */
export function ChoiceSummary({ view }: { view: PublicView }) {
  const r = view.reveal;
  return (
    <ol className="mc-summary">
      {(view.questions ?? []).map(q => {
        const answer = r?.questionAnswers?.[q.id] ?? '';
        const right = view.teams.filter(t => r?.texts?.[t.id]?.[q.id] === answer);
        return (
          <li key={q.id}>
            <span className="mc-q">{q.text}</span>
            <span className="mc-a">{symbolFor(q, answer)} {answer}</span>
            <span className="mc-teams">{right.map(t => <span key={t.id} className="chip chip-on" style={{ ['--team' as string]: colorHex(t.color) }}>{t.name}</span>)}</span>
          </li>
        );
      })}
    </ol>
  );
}
