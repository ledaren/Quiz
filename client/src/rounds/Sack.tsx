import { useState } from 'react';
import type { HostView, PublicView, TeamView } from '@julquiz/shared';
import { colorHex, useSecondsLeft } from '../shared-ui';
import { ChoiceAnswers, ChoiceBoard } from './choices';

type Act = (action: Record<string, unknown>) => Promise<unknown>;
type SackRow = NonNullable<PublicView['sack']>[string];

/** Vad aktuell fråga lägger i säcken och vad nästa skulle ge. */
const valueNow = (v: PublicView) => v.sackValue ?? 0;
const valueNext = (v: PublicView) => v.sackLadder?.[v.itemNo] ?? 0;
const isLast = (v: PublicView) => v.itemNo >= v.itemCount;

/**
 * Ett lags säck i ord, som TV:n och quizmastern visar den. Medan valet pågår och laget inte har tryckt
 * står det "Funderar…", så att förvalet (stanna) inte ser ut som ett beslut.
 */
export function sackStatus(row: SackRow | undefined, phase: PublicView['phase'], choosing = false): string {
  if (!row) return '';
  if (row.status === 'bust') return row.lost ? `Sprack – ${row.lost} p förlorade` : 'Sprack';
  if (row.canChoose && choosing && !row.chose) return 'Funderar…';
  if (row.status === 'stayed') return row.canChoose ? `Stannar ✋ ${row.pot} p` : `Tog hem ${row.pot} p`;
  return phase === 'revealed' && row.canChoose ? `Kör vidare 🛷 ${row.pot} p` : `${row.pot} p i säcken`;
}

/** Sekunder kvar av valet stanna eller fortsätta; 0 när tiden är ute, undefined när inget val pågår. */
export function useSackChoiceLeft(view: PublicView): number | undefined {
  return useSecondsLeft(view.phase === 'revealed' ? view.sackChoiceUntil : undefined);
}

/** Lag som ska välja men inte har tryckt än. */
export function sackWaitingFor(view: PublicView): string[] {
  return view.teams.filter(t => { const r = view.sack?.[t.id]; return r?.canChoose && !r.chose; }).map(t => t.name);
}

/** TV:n: varje lags säck som en bricka med potten. */
export function SackRowBoard({ view }: { view: PublicView }) {
  const left = useSackChoiceLeft(view);
  const choosing = !!left;
  return (
    // En rad för alla lag: radbrytningen gjorde scenen så hög att TV:n krympte allt.
    <div className="sack-row" style={{ ['--n' as string]: view.teams.length }}>
      {view.teams.map(t => {
        const row = view.sack?.[t.id];
        const thinking = !!row?.canChoose && choosing && !row.chose;
        const state = row?.status === 'bust' ? 'sack-bust' : thinking ? 'sack-think' : row?.status === 'stayed' && !row.canChoose ? 'sack-home' : row?.status === 'stayed' ? 'sack-stay' : 'sack-in';
        return (
          <div key={t.id} className={`sack ${state}`} style={{ ['--team' as string]: colorHex(t.color) }}>
            <span className="sack-icon" aria-hidden>{row?.ghost ? '👻' : row?.status === 'bust' ? '💥' : '🎅'}</span>
            <span className="sack-name">{t.name}</span>
            <strong className="sack-pot">{row?.status === 'bust' ? 0 : row?.pot ?? 0} p</strong>
            <span className="sack-state">{row?.ghost ? 'Rätt för äran 👻' : sackStatus(row, view.phase, choosing)}</span>
          </div>
        );
      })}
    </div>
  );
}

/** TV:n: frågan, alternativen och säckarna – medan lagen svarar och vid svaret. */
export function SackScreen({ view }: { view: PublicView }) {
  const q = view.questions?.[0];
  const left = useSackChoiceLeft(view);
  return (
    <div className="screen-center sack-screen">
      {/* "Fråga N av M" står redan i studioskylten. */}
      <p className="screen-kicker sack-value">+{valueNow(view)} p i säcken</p>
      {q && <h1 className="task-title sack-q">{q.text}</h1>}
      {q && <ChoiceBoard view={view} q={q} />}
      {view.phase === 'revealed' && !isLast(view) && Object.values(view.sack ?? {}).some(r => r.canChoose) && (
        <p className="sack-ask">Stanna eller fortsätta? Nästa fråga ger +{valueNext(view)} p{left ? <span className="sack-clock" role="timer" aria-label={`${left} sekunder kvar att välja`}> · ⏱ {left} s</span> : null}</p>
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
        <p className="muted sack-mine">I er säck: <strong>{row.pot} p</strong> · rätt svar ger +{valueNow(view)} p (säcken blir {row.pot + valueNow(view)} p), fel svar tömmer säcken</p>
        <ChoiceAnswers view={view} act={act} />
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

/** Mobilen vid svaret: rätt eller fel, och valet att stanna eller fortsätta. */
export function SackReveal({ view, act }: { view: TeamView; act: Act }) {
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const row = view.sack?.[view.me.id];
  const q = view.questions?.[0];
  const answer = q ? view.reveal?.questionAnswers?.[q.id] : undefined;
  const left = useSackChoiceLeft(view);
  if (!row) return null;
  const choose = async (stay: boolean) => {
    setError(''); setSending(true);
    try { await act({ type: 'sackChoice', stay }); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  if (row.canChoose) {
    const staying = row.status === 'stayed';
    // Jokern dubblar det som tas hem: knappen visar det laget faktiskt får.
    const joker = view.jokers.includes(view.me.id);
    // Tiden är ute: valet står, och knapparna låses (servern tar inte emot fler val).
    const closed = left === 0;
    const verdict = !row.chose ? 'Ni har inte valt än' : staying ? 'Ni stannar' : 'Ni kör vidare';
    return (
      <section className="answer sack-choice">
        <p className="right-burst" aria-hidden>Rätt!</p>
        <p>I er säck: <strong>{row.pot} p</strong></p>
        <div className="sack-buttons">
          <button type="button" className={`btn btn-big${row.chose && staying ? ' btn-right on' : ' btn-quiet'}`} aria-pressed={!!row.chose && staying} disabled={sending || closed} onClick={() => void choose(true)}>
            {joker ? `Stanna – ta hem ${row.pot * 2}\u00a0p (jokern dubblar)` : `Stanna – ta hem ${row.pot}\u00a0p`}
          </button>
          <button type="button" className={`btn btn-big${!staying ? ' btn-wrong on' : ' btn-quiet'}`} aria-pressed={!staying} disabled={sending || closed} onClick={() => void choose(false)}>
            Fortsätt – nästa fråga ger +{valueNext(view)}{'\u00a0'}p
          </button>
        </div>
        {closed
          ? <p className="sack-time">Tiden är ute – {staying ? `ni stannar och tar hem ${row.pot} p.` : 'ni kör vidare.'}</p>
          : <p className="sack-time" role="timer">{verdict} · <strong>{left ?? ''} s</strong> kvar att välja</p>}
        {!closed && <p className="muted">{staying ? 'Väljer ni inget stannar ni och tar hem potten.' : 'Svarar ni fel på nästa fråga tömmer säcken.'} Ni kan ändra er tills tiden är ute.</p>}
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    );
  }
  const title = row.ghost ? '👻 Rätt – för äran!' : row.honor ? 'Fel – men bara äran stod på spel'
    : row.status === 'bust' ? (row.lost === undefined ? 'Säcken sprack' : 'Fel – säcken sprack!')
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
  const left = useSackChoiceLeft(view);
  /** Medan frågan är öppen: vad säcken blir vid rätt svar. */
  const status = (id: string) => {
    const row = view.sack?.[id];
    if (row?.status === 'in' && view.phase !== 'revealed') return `Säcken: ${row.pot} → ${row.pot + valueNow(view)} p`;
    return sackStatus(row, view.phase, !!left);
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
      {view.phase === 'revealed' && !isLast(view) && view.sackChoiceUntil !== undefined && <p className="muted">Lagen väljer stanna eller fortsätta i mobilen{left ? ` – ${left} s kvar` : ''}. Den som inte väljer stannar.</p>}
    </section>
  );
}
