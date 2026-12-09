import { useState } from 'react';
import type { HostView, PublicView, TeamView } from '@julquiz/shared';
import { colorHex } from '../shared-ui';
import { ChoiceAnswers, ChoiceBoard } from './choices';

type Act = (action: Record<string, unknown>) => Promise<unknown>;
type SackRow = NonNullable<PublicView['sack']>[string];

/** Vad aktuell fråga lägger i säcken och vad nästa skulle ge. */
const valueNow = (v: PublicView) => v.sackValue ?? 0;
const valueNext = (v: PublicView) => v.sackLadder?.[v.itemNo] ?? 0;
const isLast = (v: PublicView) => v.itemNo >= v.itemCount;

/** Ett lags säck i ord, som TV:n och quizmastern visar den. */
export function sackStatus(row: SackRow | undefined, phase: PublicView['phase']): string {
  if (!row) return '';
  if (row.status === 'bust') return row.lost ? `Sprack – ${row.lost} p förlorade` : 'Sprack';
  if (row.status === 'stayed') return row.canChoose ? `Stannar med ${row.pot} p` : `Tog hem ${row.pot} p`;
  return phase === 'revealed' && row.canChoose ? `Kör vidare med ${row.pot} p` : `${row.pot} p i säcken`;
}

/** TV:n: varje lags säck som en bricka med potten. */
export function SackRowBoard({ view }: { view: PublicView }) {
  return (
    // En rad för alla lag: radbrytningen gjorde scenen så hög att TV:n krympte allt.
    <div className="sack-row" style={{ ['--n' as string]: view.teams.length }}>
      {view.teams.map(t => {
        const row = view.sack?.[t.id];
        const state = row?.status === 'bust' ? 'sack-bust' : row?.status === 'stayed' && !row.canChoose ? 'sack-home' : row?.status === 'stayed' ? 'sack-stay' : 'sack-in';
        return (
          <div key={t.id} className={`sack ${state}`} style={{ ['--team' as string]: colorHex(t.color) }}>
            <span className="sack-icon" aria-hidden>{row?.status === 'bust' ? '💥' : '🎅'}</span>
            <span className="sack-name">{t.name}</span>
            <strong className="sack-pot">{row?.status === 'bust' ? 0 : row?.pot ?? 0} p</strong>
            <span className="sack-state">{sackStatus(row, view.phase)}</span>
          </div>
        );
      })}
    </div>
  );
}

/** TV:n: frågan, alternativen och säckarna – medan lagen svarar och vid svaret. */
export function SackScreen({ view }: { view: PublicView }) {
  const q = view.questions?.[0];
  return (
    <div className="screen-center sack-screen">
      {/* "Fråga N av M" står redan i studioskylten. */}
      <p className="screen-kicker sack-value">+{valueNow(view)} p i säcken</p>
      {q && <h1 className="task-title sack-q">{q.text}</h1>}
      {q && <ChoiceBoard view={view} q={q} />}
      {view.phase === 'revealed' && !isLast(view) && Object.values(view.sack ?? {}).some(r => r.canChoose) && (
        <p className="sack-ask">Stanna eller fortsätta? Nästa fråga ger +{valueNext(view)} p</p>
      )}
      <SackRowBoard view={view} />
    </div>
  );
}

/** Mobilen medan frågan är öppen: alternativen, eller varför laget inte svarar. */
export function SackAnswer({ view, act, head }: { view: TeamView; act: Act; head: React.ReactNode }) {
  const row = view.sack?.[view.me.id];
  if (row?.status === 'in') {
    return (
      <section className="answer">
        {head}
        <p className="muted sack-mine">I er säck: <strong>{row.pot} p</strong> · rätt svar ger +{valueNow(view)} p, fel svar tömmer säcken</p>
        <ChoiceAnswers view={view} act={act} />
      </section>
    );
  }
  return (
    <section className="wait">
      <h2>{row?.status === 'bust' ? 'Säcken sprack' : 'Ni har stannat'}</h2>
      <p>{row?.status === 'bust' ? 'Ni är ute ur Tomtesäcken. Håll tummarna för de andra – eller emot dem.' : `${row?.pot ?? 0} p är era. Se hur det går för de andra på TV:n.`}</p>
    </section>
  );
}

/** Mobilen vid svaret: rätt eller fel, och valet att stanna eller fortsätta. */
export function SackReveal({ view, act }: { view: TeamView; act: Act }) {
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const row = view.sack?.[view.me.id];
  const q = view.questions?.[0];
  const answer = q ? view.reveal?.questionAnswers?.[q.id] : undefined;
  if (!row) return null;
  const choose = async (stay: boolean) => {
    setError(''); setSending(true);
    try { await act({ type: 'sackChoice', stay }); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  if (row.canChoose) {
    const staying = row.status === 'stayed';
    return (
      <section className="answer sack-choice">
        <p className="right-burst" aria-hidden>Rätt!</p>
        <p>I er säck: <strong>{row.pot} p</strong></p>
        <div className="sack-buttons">
          <button type="button" className={`btn btn-big${staying ? ' on' : ' btn-quiet'}`} aria-pressed={staying} disabled={sending} onClick={() => void choose(true)}>
            Stanna – ta hem {row.pot} p
          </button>
          <button type="button" className={`btn btn-big btn-wrong${!staying ? ' on' : ' btn-quiet'}`} aria-pressed={!staying} disabled={sending} onClick={() => void choose(false)}>
            Fortsätt – nästa fråga ger +{valueNext(view)} p
          </button>
        </div>
        <p className="muted">{staying ? 'Väljer ni inget stannar ni och tar hem potten.' : 'Ni fortsätter: svarar ni fel på nästa fråga tömmer säcken.'} Ni kan ändra er tills nästa fråga visas.</p>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    );
  }
  const title = row.status === 'bust' ? (row.lost === undefined ? 'Säcken sprack' : 'Fel – säcken sprack!')
    : row.status === 'stayed' ? `${row.pot} p i hamn` : 'Ni står över';
  return (
    <section className="wait">
      <h2>{title}</h2>
      {answer && <p>Rätt svar: <strong>{answer}</strong></p>}
      {row.status === 'bust' && !!row.lost && <p className="muted">{row.lost} p gick förlorade.</p>}
    </section>
  );
}

/** Quizmastern: säckarna och vad lagen valt. */
export function SackHost({ view }: { view: HostView }) {
  const q = view.item?.questions?.[0];
  return (
    <section className="panel">
      <h2>Tomtesäcken <span className="muted">fråga {view.itemNo} av {view.itemCount} · +{valueNow(view)} p</span></h2>
      {q && <p><strong>{q.text}</strong> <span className="muted">Rätt svar: {q.answer}</span></p>}
      <ul className="judge-list">
        {view.teams.map(t => (
          <li key={t.id}>
            <span className="judge-team">{t.name}</span>
            <span className="judge-answer">{q && view.texts[t.id]?.[q.id] !== undefined ? view.texts[t.id][q.id] : ''}</span>
            <em className={view.sack?.[t.id]?.status === 'bust' ? 'nok' : 'ok'}>{sackStatus(view.sack?.[t.id], view.phase)}</em>
          </li>
        ))}
      </ul>
      {view.phase === 'revealed' && !isLast(view) && <p className="muted">Lagen väljer stanna eller fortsätta i mobilen. Den som inte väljer stannar.</p>}
    </section>
  );
}
