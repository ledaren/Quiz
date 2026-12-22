import { useEffect, useRef, useState } from 'react';
import type { PublicView, TeamView, ThreadView } from '@julquiz/shared';
import { fitText } from '../resultRows';
import { fmtPts } from './Powerups';

const u = (n: number) => `calc(var(--u) * ${Number(n.toFixed(2))})`;
/** Trådens bredd i --u. Korten delar på den, så att även sex låtar får plats. */
const WIDTH = 94;

/** Var kortet hänger: tråden är lägst på mitten. `x` och `y` går från 0 till 1, `tilt` är i grader. */
export function hangAt(i: number, count: number): { x: number; y: number; tilt: number } {
  const x = (i + 0.5) / count;
  return { x, y: 4 * x * (1 - x), tilt: [-2, 1.4, -0.8, 1.6, -1.6, 1.2][i % 6] };
}

/** Titeln delad runt ordet som avslöjar tråden, oavsett stora och små bokstäver. */
export function splitWord(text: string, word?: string): [string, string, string] {
  const at = word ? text.toLowerCase().indexOf(word.toLowerCase()) : -1;
  return at < 0 ? [text, '', ''] : [text.slice(0, at), text.slice(at, at + word!.length), text.slice(at + word!.length)];
}

function Marked({ text, word }: { text: string; word?: string }) {
  const [before, hit, after] = splitWord(text, word);
  return <>{before}{hit && <mark>{hit}</mark>}{after}</>;
}

/** Den röda tråden med ett kort per låt. `now` är låten som spelas eller just fick facit. */
export function ThreadLine({ thread, now, playing }: { thread: ThreadView; now?: number; playing?: boolean }) {
  const n = thread.cards.length;
  const w = Math.min(17, WIDTH / n - 1.6);
  const lit = !!thread.reveal;
  return (
    <div className={`thread-line${lit ? ' thread-lit' : ''}`} style={{ width: u(WIDTH) }}>
      <svg viewBox="0 0 1208 100" preserveAspectRatio="none" aria-hidden><path d="M-10 4 Q604 92 1218 4" /></svg>
      <ol>
        {thread.cards.map((c, i) => {
          const { x, y, tilt } = hangAt(i, n);
          const here = now === i + 1;
          const word = c?.word;
          const inTitle = !!c && !!splitWord(c.title, word)[1];
          return (
            <li key={i} className={`thread-card${c ? '' : ' thread-empty'}${here ? ' thread-now' : ''}`}
              style={{ left: `${x * 100}%`, top: u(0.3 + y * 3.3), width: u(w), ['--tilt' as string]: `${tilt}deg` }}>
              {c ? <>
                <b style={{ fontSize: u(fitText(c.title, 2.2, w - 1.8, 3, 0.56, 1.2)) }}><Marked text={c.title} word={inTitle ? word : undefined} /></b>
                <span style={{ fontSize: u(fitText(c.artist, 1.75, w - 1.8, 2, 0.54, 1.1)) }}><Marked text={c.artist} word={inTitle ? undefined : word} /></span>
              </> : <><strong>{i + 1}</strong>{here && playing && <span>spelas nu</span>}</>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Rader för trådens facit: lagets gissning och bonusen. */
export function threadRows(view: Pick<PublicView, 'teams' | 'thread'>) {
  const r = view.thread!.reveal!;
  return view.teams.map(t => {
    const guess = r.guesses[t.id];
    const right = r.right.includes(t.id);
    return { teamId: t.id, answer: guess || 'Ingen gissning', verdict: !guess ? 'none' as const : right ? 'right' as const : 'wrong' as const, pill: right ? `✓ ${fmtPts(view.thread!.points)}` : guess ? '✗ 0' : '0' };
  });
}

type Act = (action: Record<string, unknown>) => Promise<unknown>;

/**
 * Den röda tråden i mobilen. Under låtarna är den en ruta under svaret, och i rundans sista steg hela skärmen.
 * Samma komponent hela rundan, så att det laget har skrivit står kvar när låten byts.
 */
export function ThreadPhone({ view, act, secondsLeft, holding }: { view: TeamView; act: Act; secondsLeft?: number; holding?: boolean }) {
  const thread = view.thread!;
  const saved = view.myThread ?? '';
  const [text, setText] = useState(saved);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const last = useRef(saved);
  // Någon annan i laget skrev i en annan mobil: visa det, om inget är på gång här.
  useEffect(() => {
    if (text.trim() === last.current) setText(saved);
    last.current = saved;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved]);
  const closed = thread.step === 'shown' || (thread.step === 'guess' && view.phase !== 'answering');
  const changed = !closed && text.trim() !== saved;
  const submit = async (done = false) => {
    setSending(true); setError('');
    try { await act({ type: 'guessThread', text, ...(done ? { done: true } : {}) }); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  useEffect(() => {
    if (!changed) return;
    const t = setTimeout(() => { void submit(); }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, changed]);
  // När tiden går ut skickas det som inte hunnit sparas; servern tar emot det en kort stund.
  const unsent = useRef<() => void>(undefined);
  if (!closed) unsent.current = changed ? () => { act({ type: 'guessThread', text }).catch(() => { /* för sent, eller utan nät */ }); } : undefined;
  useEffect(() => { if (closed) { unsent.current?.(); unsent.current = undefined; } }, [closed]);
  useEffect(() => () => unsent.current?.(), []);

  const bonus = `${fmtPts(thread.points)} bonus`;
  const input = <input value={text} maxLength={120} onChange={e => setText(e.target.value)} autoComplete="off" enterKeyHint="done" aria-label="Vad har låtarna gemensamt?" placeholder="Vad har låtarna gemensamt?" />;
  const songs = <ol className="thread-songs">{thread.cards.map((c, i) => c && <li key={i}><Marked text={c.title} word={c.word} /></li>)}</ol>;

  if (thread.step === 'shown') {
    if (holding) return <section className="wait"><h2>Den röda tråden är…</h2><p>Titta på TV:n!</p></section>;
    const right = !!thread.reveal?.right.includes(view.me.id);
    return (
      <section className="reveal-mini">
        {right && <p className="right-burst" aria-hidden>Rätt!</p>}
        <p className="result">Den röda tråden är</p>
        <p className="facit-title">{thread.reveal?.answer}</p>
        <p className="result">{saved ? `Ni gissade: ${saved}` : 'Ni gissade inte på tråden.'}</p>
        <p className="result">{right ? bonus : 'Ingen bonus den här gången'}</p>
      </section>
    );
  }
  if (thread.step === 'guess') {
    if (closed) return <section className="wait"><h2>Röda tråden</h2><p>Tiden är ute – quizmastern rättar. Titta på TV:n!</p></section>;
    const ready = view.answeredTeamIds.includes(view.me.id) && !changed;
    return (
      <section className="answer">
        <p className="answer-head">🧶 Röda tråden <span className="countdown-small">{secondsLeft} s</span></p>
        {songs}
        <form className="thread-box" onSubmit={e => { e.preventDefault(); void submit(true); }}>
          <label className="field"><span>Vad har låtarna gemensamt? <small>{bonus}</small></span>{input}</label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className={`btn btn-big${ready ? ' btn-done' : ''}`} disabled={sending || ready}>{ready ? 'Klara ✓ – väntar på de andra' : text.trim() ? 'Vi är klara!' : 'Vi vet inte'}</button>
        </form>
        <p className="sent">Ni kan ändra tills tiden är ute.</p>
      </section>
    );
  }
  return (
    <form className="thread-box" onSubmit={e => { e.preventDefault(); void submit(); (document.activeElement as HTMLElement | null)?.blur(); }}>
      <p className="thread-box-head">🧶 Röda tråden <span>{bonus}</span></p>
      {input}
      {error && <p className="error" role="alert">{error}</p>}
      <p className="thread-note">{changed ? 'Sparas automatiskt …' : saved ? '✓ Sparat. Ni kan ändra fram till slutet.' : 'Gissa när ni vill. Ni kan ändra fram till slutet.'}</p>
    </form>
  );
}
