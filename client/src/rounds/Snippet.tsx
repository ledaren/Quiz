import { useEffect, useState } from 'react';
import { NoGuess } from '../components/YearLine';
import type { HostActionIn, HostView, PublicView, TeamView } from '@julquiz/shared';
import { TeamDot } from '../shared-ui';
import { clueStepPoints } from './TeamRound';

type Act = (action: Record<string, unknown>) => Promise<unknown>;
type HostAct = (action: HostActionIn) => void;

/** "1 s", "2,5 s". */
export const secs = (ms: number) => `${(ms / 1000).toLocaleString('sv-SE')} s`;

/** Steg-intro: tänketiden efter varje klipp, innan quizmastern spelar nästa (bara en vägledning – quizmastern trycker). */
export const SNIPPET_GAP_S = 10;

/** Texten för nedräkningen mellan klippen. */
export const nextClipText = (left: number) => (left > 0 ? `Nästa klipp om ${left} s` : 'Nästa klipp strax…');

/**
 * Sekunder kvar av tänketiden efter klippet: undefined medan klippet spelar, på sista steget och utanför spelet.
 * Räknas från när steget syns (klippet startar samtidigt) plus klippets längd.
 */
export function useNextClipIn(view: PublicView): number | undefined {
  const step = view.clueStep ?? 0;
  const active = view.roundType === 'snippet' && view.phase === 'playing' && step < (view.clueCount ?? 0) - 1;
  const clip = view.snippetSteps?.[step] ?? 0;
  const key = `${view.roundNo}-${view.itemNo}-${step}`;
  const [start, setStart] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { setStart(Date.now()); setNow(Date.now()); }, [key]);
  useEffect(() => {
    if (!active) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [active, key]);
  if (!active) return undefined;
  const sinceClipEnd = now - start - clip;
  if (sinceClipEnd < 0) return undefined;
  return Math.max(0, Math.ceil(SNIPPET_GAP_S - sinceClipEnd / 1000));
}

/** Stegen som en rad: klippets längd och poängen, där passerade steg är släckta och aktuellt steg lyser. */
export function SnippetLadder({ view, small }: { view: PublicView; small?: boolean }) {
  const steps = view.snippetSteps ?? [];
  const now = view.phase === 'revealed' ? -1 : view.clueStep ?? 0;
  return (
    <ol className={`snippet-ladder${small ? ' snippet-ladder-small' : ''}`} aria-label="Stegen">
      {steps.map((ms, i) => (
        <li key={i} className={i === now ? 'now' : i < now ? 'past' : ''} aria-current={i === now ? 'step' : undefined} style={{ flexGrow: Math.max(ms, 800) }}>
          <span className="snippet-len">{secs(ms)}</span>
          <span className="snippet-pts">{clueStepPoints(view, i)} p</span>
        </li>
      ))}
    </ol>
  );
}

/** TV:n medan klippen spelas. */
export function SnippetScreen({ view, eq, answered }: { view: PublicView; eq: React.ReactNode; answered: React.ReactNode }) {
  const step = view.clueStep ?? 0;
  return (
    <div className="screen-center snippet-screen">
      <div className="clue-head">
        <p className="screen-kicker">Steg {step + 1} av {view.clueCount} · {secs(view.snippetSteps?.[step] ?? 0)}</p>
        <p className="clue-points" key={step}>★ {view.cluePointsNow} p</p>
      </div>
      <h1 className="task-title">Vilken låt är det?</h1>
      {eq}
      <SnippetLadder view={view} />
      <NextClip view={view} />
      {answered}
    </div>
  );
}

/** TV och quizmaster: diskret nedräkning mellan klippen. */
export function NextClip({ view, host }: { view: PublicView; host?: boolean }) {
  const left = useNextClipIn(view);
  if (left === undefined) return null;
  return <p className={`snippet-next${left === 0 ? ' snippet-next-now' : ''}`} role="timer">{nextClipText(left)}{host ? (left > 0 ? ' – tryck Nästa klipp när du vill' : ' – tryck Nästa klipp') : ''}</p>;
}

/** TV:ns facit: låten och alla lags gissningar med steget de låste på. */
export function SnippetReveal({ view, head, burst }: { view: PublicView; head: React.ReactNode; burst: (teamId: string) => React.ReactNode }) {
  const guesses = view.reveal?.clueGuesses ?? {};
  const order = view.teams.filter(t => guesses[t.id]).sort((a, b) => guesses[a.id].step - guesses[b.id].step);
  return (
    <div className="screen-center reveal">
      {head}
      {order.length === 0 ? <p className="screen-sub">Ingen vågade gissa!</p> : (
        <ul className="guesses">
          {order.map(team => {
            const g = guesses[team.id];
            return (
              <li key={team.id} className={g.verdict === 'right' ? 'win' : ''}>
                <TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>{g.text}</span>
                <span className="muted clue-step">efter {secs(view.snippetSteps?.[g.step] ?? 0)}</span>
                {g.verdict === 'right' ? <><em>✓</em>{burst(team.id)}</> : null}
              </li>
            );
          })}
        </ul>
      )}
      <NoGuess view={view} ids={view.teams.filter(t => !guesses[t.id]).map(t => t.id)} />
    </div>
  );
}

/** Mobilen: en enda gissning, låst vid stegets poäng. */
export function SnippetGuess({ view, act }: { view: TeamView; act: Act }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { setText(''); setError(''); }, [view.itemNo]);
  const mine = view.myClueGuess;
  const pts = view.cluePointsNow ?? 0;
  const step = view.clueStep ?? 0;
  const last = step >= (view.clueCount ?? 1) - 1;
  const submit = async () => {
    setSending(true); setError('');
    try { await act({ type: 'guessClue', text }); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  return (
    <section className="answer">
      <p className="answer-head">Låt {view.itemNo} av {view.itemCount} <span className="countdown-small">{pts} p</span></p>
      <SnippetLadder view={view} small />
      {mine ? <p className="sent">Ni gissade <strong>{mine.text}</strong> efter {secs(view.snippetSteps?.[mine.step] ?? 0)}. Låst på {clueStepPoints(view, mine.step)} poäng – vänta på facit.</p> : (
        <form className="stack" onSubmit={e => { e.preventDefault(); if (text.trim()) void submit(); }}>
          <p className="muted">{last ? `Sista chansen: gissa nu för ${pts} p.` : `Gissa nu för ${pts} p, eller vänta på ett längre klipp och färre poäng.`} Ni har bara en gissning.</p>
          <input value={text} onChange={e => setText(e.target.value)} maxLength={120} placeholder="Låtens titel" aria-label="Låtens titel" autoComplete="off" />
          <button className="btn btn-big" disabled={sending || !text.trim()}>Lås in gissning ({pts} p)</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

/** Quizmastern: gissningarna med autorättningens dom, som går att ändra (Steg-intro och Vart är vi på väg). */
export function SnippetHost({ view, act }: { view: HostView; act: HostAct }) {
  const guesses = view.teams.filter(team => view.allClueGuesses[team.id]);
  const accept = view.item?.accept ?? [];
  const journey = view.roundType === 'journey';
  return (
    <section className="panel">
      <h2>Gissningar <span className="muted">{guesses.length} av {view.teams.length} lag</span></h2>
      {!journey && <NextClip view={view} host />}
      <p className="muted">Rättas automatiskt mot {journey ? 'resmålet' : 'titeln'}{accept.length ? ` (och ${accept.join(', ')})` : ''}; småfel{journey ? '' : ' och "the"'} går bra. Tryck för att ändra domen.{journey ? ' Lagen ser domen först vid facit.' : ''}</p>
      {guesses.length === 0 && <p className="muted">Inga gissningar än.</p>}
      <ul className="judge-list">
        {guesses.map(team => {
          const g = view.allClueGuesses[team.id];
          const right = g.verdict === 'right';
          return (
            <li key={team.id}>
              <span className="judge-team">{team.name}</span>
              <span className="judge-answer">{g.text} <span className="muted">{journey ? 'ledtråd' : 'steg'} {g.step + 1} · {clueStepPoints(view, g.step)} p</span></span>
              <span className="verdicts" role="group" aria-label={`Dom för ${team.name}`}>
                <button type="button" className={`verdict verdict-right${right ? ' on' : ''}`} aria-pressed={right} onClick={() => !right && act({ type: 'judgeClue', teamId: team.id, correct: true })}>Rätt</button>
                <button type="button" className={`verdict verdict-wrong${!right ? ' on' : ''}`} aria-pressed={!right} onClick={() => right && act({ type: 'judgeClue', teamId: team.id, correct: false })}>Fel</button>
              </span>
              {g.auto && <span className="muted snippet-auto">auto</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
