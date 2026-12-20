import { useEffect, useState } from 'react';
import type { HostView, PublicView, TeamView } from '@julquiz/shared';
import { ChoiceAnswers } from './choices';
import { SackFigure, type SackState } from './SackFigure';

type Act = (action: Record<string, unknown>) => Promise<unknown>;
type SackRow = NonNullable<PublicView['sack']>[string];

/** Vad aktuell fråga lägger i säcken och vad nästa skulle ge. */
export const valueNow = (v: PublicView) => v.sackValue ?? 0;
export const valueNext = (v: PublicView) => v.sackLadder?.[v.itemNo] ?? 0;
/** En frågas värde för laget: jokern dubblar den fråga den gäller, inte hela säcken. */
const mine = (value: number, jokers: string[], teamId: string) => value * (jokers.includes(teamId) ? 2 : 1);

/**
 * Ett lags säck i ord, som quizmastern ser den. Medan valet pågår och laget inte har tryckt
 * står det "Väljer …", så att förvalet (stanna) inte ser ut som ett beslut.
 */
export function sackStatus(row: SackRow | undefined, phase: PublicView['phase'], choosing = false): string {
  if (!row) return '';
  if (row.status === 'bust') return row.lost ? `Sprack – ${row.lost} p förlorade` : 'Sprack';
  if (row.canChoose && choosing && !row.chose) return 'Väljer …';
  if (row.status === 'stayed') return row.canChoose ? `${choosing ? '✓ ' : ''}Stannar, ${row.pot} p` : `Tog hem ${row.pot} p`;
  return phase === 'revealed' && row.canChoose ? `${choosing ? '✓ ' : ''}Fortsätter, ${row.pot} p` : `${row.pot} p i säcken`;
}

/** Så länge står facit ensamt innan valet kommer fram, på TV:n och i mobilen. */
export const SACK_FACIT_MS = 2600;

/** "Nissarna", "Nissarna och Rävarna", "A, B och C". */
export const listNames = (names: string[]) => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} och ${names[names.length - 1]}`;

/** Säckens bild. Innan alla har valt är den öppen, så att förvalet (stanna) inte ser ut som ett beslut. */
export function sackFigureState(row: SackRow | undefined, chosen: boolean): SackState {
  if (row?.status === 'bust') return 'burst';
  return row?.status === 'stayed' && (!row.canChoose || chosen) ? 'tied' : 'open';
}

/** Lag som ska välja men inte har tryckt än. */
export function sackWaitingFor(view: PublicView): string[] {
  return view.teams.filter(t => { const r = view.sack?.[t.id]; return r?.canChoose && !r.chose; }).map(t => t.name);
}

/** Mobilen medan frågan är öppen: alternativen, eller varför laget inte svarar. */
export function SackAnswer({ view, act, head }: { view: TeamView; act: Act; head: React.ReactNode }) {
  const row = view.sack?.[view.me.id];
  if (row?.status === 'in') {
    const value = mine(valueNow(view), view.jokers, view.me.id);
    return (
      <section className="answer">
        {head}
        <p className="muted sack-mine">I er säck: <strong>{row.pot} p</strong> · rätt svar ger +{value} p (säcken blir {row.pot + value} p), fel svar tömmer säcken</p>
        <ChoiceAnswers view={{ ...view, sackValue: value }} act={act} />
      </section>
    );
  }
  // Utan säck på spel svarar laget för äran: inga poäng, men ett 👻 på TV:n vid rätt svar.
  if (!row) return null;
  return (
    <section className="answer">
      {head}
      <p className="muted sack-mine sack-honor">{row.status === 'bust' ? 'Er säck sprack' : `Ni har stannat med ${row.pot} p`} – svara ändå, för äran! Rätt svar ger inga poäng, men ett 👻 på TV:n.</p>
      {/* Utan sackValue visar frågan inga poäng: för äran ger inget. */}
      <ChoiceAnswers view={{ ...view, sackValue: undefined }} act={act} />
    </section>
  );
}

/** Mobilen vid svaret: rätt eller fel, och sedan valet att stanna eller fortsätta. `waiting`: Grinchen är på väg på TV:n. */
export function SackReveal({ view, act, waiting = false }: { view: TeamView; act: Act; waiting?: boolean }) {
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [asked, setAsked] = useState(false);
  const [changing, setChanging] = useState(false);
  const row = view.sack?.[view.me.id];
  const q = view.questions?.[0];
  const answer = q ? view.reveal?.questionAnswers?.[q.id] : undefined;
  const canChoose = !!row?.canChoose;
  // Valet kommer efter facit och Grinchen, samtidigt som på TV:n. Mobilen vibrerar då, för alla tittar på TV:n.
  useEffect(() => {
    if (!canChoose || waiting) return;
    const t = setTimeout(() => {
      setAsked(true);
      try { navigator.vibrate?.([120, 80, 120, 80, 240]); } catch { /* inte alla webbläsare */ }
    }, SACK_FACIT_MS);
    return () => clearTimeout(t);
  }, [canChoose, waiting]);
  if (!row) return null;
  const mascot = view.me.mascot;
  // Grinchen tar det laget tar hem, så den som stannar är inte säker just nu.
  const robbed = view.reveal?.grinch?.targetId === view.me.id;
  const choose = async (stay: boolean) => {
    setError(''); setSending(true);
    try { await act({ type: 'sackChoice', stay }); setChanging(false); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  if (row.canChoose && !asked && !row.chose) {
    return (
      <section className="sack-choice">
        <h2>Rätt!</h2>
        <div className="sack-phone-fig sack-phone-big"><SackFigure mascot={mascot} pot={row.pot} state="open" /></div>
        <p>Ni har <strong>{row.pot} p</strong> i säcken.</p>
        <p className="muted">Snart får ni välja: stanna eller fortsätta.</p>
      </section>
    );
  }
  if (row.canChoose && (!row.chose || changing)) {
    const next = mine(valueNext(view), view.nextJokers, view.me.id);
    return (
      <section className="sack-choice">
        <h2>Stanna eller fortsätta?</h2>
        <div className="sack-phone-fig"><SackFigure mascot={mascot} pot={row.pot} state="open" /></div>
        <button type="button" className="sack-btn sack-btn-stay" disabled={sending} onClick={() => void choose(true)}>
          <strong>Stanna</strong><span>{robbed ? `Grinchen tar era ${row.pot} p` : `${row.pot} p är säkra`}</span>
        </button>
        <button type="button" className="sack-btn sack-btn-go" disabled={sending} onClick={() => void choose(false)}>
          <strong>Fortsätt</strong><span>Rätt: {row.pot + next} p. Fel: 0 p.</span>
        </button>
        <p className="muted">Ta den tid ni behöver.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    );
  }
  if (row.canChoose) {
    const staying = row.status === 'stayed';
    const others = sackWaitingFor(view);
    return (
      <section className="sack-choice">
        <h2>{staying ? 'Ni stannar!' : 'Ni fortsätter!'}</h2>
        <div className="sack-phone-fig sack-phone-big"><SackFigure mascot={mascot} pot={row.pot} state={staying ? 'tied' : 'open'} /></div>
        <p>{staying ? (robbed ? `Grinchen tar era ${row.pot} p.` : `${row.pot} p är säkra.`) : `Rätt på nästa fråga ger ${row.pot + mine(valueNext(view), view.nextJokers, view.me.id)} p. Fel tömmer säcken.`}</p>
        <p className="muted" role="status">{others.length ? `Väntar på ${listNames(others)}` : 'Alla har valt. Titta på TV:n!'}</p>
        <button type="button" className="btn btn-quiet" onClick={() => setChanging(true)}>Ändra vårt val</button>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    );
  }
  const title = row.ghost ? '👻 Rätt – för äran!' : row.honor ? 'Fel – men bara äran stod på spel'
    : row.status === 'bust' ? (row.lost === undefined ? 'Säcken sprack' : 'Fel – säcken sprack!')
    : row.status === 'stayed' ? `${row.pot} p i hamn` : 'Ni står över';
  return (
    <section className="wait sack-choice">
      <h2>{title}</h2>
      <div className="sack-phone-fig sack-phone-big"><SackFigure mascot={mascot} pot={row.pot} state={sackFigureState(row, true)} /></div>
      {answer && <p>Rätt svar: <strong>{answer}</strong></p>}
      {row.status === 'bust' && !!row.lost && <p className="muted">{row.lost} p gick förlorade.</p>}
    </section>
  );
}

/** Quizmastern: säckarna och vad lagen valt. */
export function SackHost({ view }: { view: HostView }) {
  const q = view.item?.questions?.[0];
  /** Medan frågan är öppen: vad säcken blir vid rätt svar. */
  const status = (id: string) => {
    const row = view.sack?.[id];
    if (row?.status === 'in' && view.phase !== 'revealed') return `Säcken: ${row.pot} → ${row.pot + mine(valueNow(view), view.jokers, id)} p`;
    return sackStatus(row, view.phase, view.sackChoosing);
  };
  return (
    <section className="panel">
      <h2>Tomtesäcken <span className="muted">fråga {view.itemNo} av {view.itemCount} · +{valueNow(view)} p</span></h2>
      {q && <p><strong>{q.text}</strong> <span className="muted">Rätt svar: {q.answer}</span></p>}
      <ul className="judge-list">
        {view.teams.map(t => (
          <li key={t.id}>
            <span className="judge-team">{t.name}</span>
            <span className="judge-answer">{q && view.texts[t.id]?.[q.id] !== undefined ? view.texts[t.id][q.id] : ''}</span>
            <em className={view.sack?.[t.id]?.status === 'bust' ? 'nok' : 'ok'}>{status(t.id)}</em>
          </li>
        ))}
      </ul>
      {view.sackChoosing && <p className="muted">Lagen väljer stanna eller fortsätta i mobilen. Den som inte väljer stannar.</p>}
    </section>
  );
}
