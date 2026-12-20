import { useState } from 'react';
import type { PublicView, TeamView } from '@julquiz/shared';
import { pointsLabel } from '../taskText';
import { useBefore } from '../shared-ui';

/** Flervalets fyra symboler, i alternativens ordning. */
export const CHOICE_SYMBOLS = ['▲', '◆', '●', '■'] as const;

type Q = NonNullable<PublicView['questions']>[number];
type Act = (action: Record<string, unknown>) => Promise<unknown>;

/** "Fråga 1 av 2" när låten har flera frågor, annars inget. */
export const questionOf = (v: PublicView) => ((v.questionCount ?? 1) > 1 ? `Fråga ${v.questionNo} av ${v.questionCount}` : '');

export const symbolFor = (q: Q, choice: string) => CHOICE_SYMBOLS[(q.choices ?? []).indexOf(choice)] ?? '';

/**
 * Presenteras låten just nu? Då visas bara låten, på TV:n och i mobilen, och frågan först efteråt.
 * Öppnar quizmastern frågorna själv står låten kvar tills första frågan kommer.
 */
export function useSongIntro(v: PublicView | undefined): boolean {
  const before = useBefore(v?.songIntroUntil);
  if (!v?.song) return false;
  return (v.phase === 'playing' && !v.answersOpened && !v.questionReveal) || (v.phase === 'answering' && before);
}

/** Mobilen: låten som frågorna handlar om, stort medan den presenteras och sedan som en rad. */
export function SongPhone({ view, big }: { view: PublicView; big?: boolean }) {
  const s = view.song;
  if (!s) return null;
  if (!big) return <p className="song-line">♪ <strong>{s.title}</strong> {s.artist}, {s.year}</p>;
  return (
    <section className="wait">
      <p className="muted">Ni hör</p>
      <h2>{s.title}</h2>
      <p>{s.artist}, {s.year}</p>
      <p className="muted">Strax kommer en fråga om låten.</p>
    </section>
  );
}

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
      <p className="choice-legend">{questionOf(view) && <small className="q-of">{questionOf(view)}</small>}{q.text} <small className="q-pts-phone">{pointsLabel(view, q.points)}</small></p>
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
      <p className="muted">Nästa fråga kommer strax.</p>
    </section>
  );
}

/** TV:n: alternativen som brickor medan lagen svarar. Svaren visas på resultattavlan. */
export function ChoiceBoard({ q }: { q: Q }) {
  return (
    <div className="choice-board">
      {(q.choices ?? []).map((c, i) => (
        <div key={c} className={`choice choice-${i}`}>
          <span className="choice-sym" aria-hidden>{CHOICE_SYMBOLS[i]}</span>
          <span className="choice-text">{c}</span>
        </div>
      ))}
    </div>
  );
}
