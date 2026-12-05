import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { TeamView } from '@julquiz/shared';
import { call, useConnected, useOnConnect, useView } from '../socket';
import { colorHex, TEAM_COLORS, useSecondsLeft } from '../shared-ui';
import YearKeypad from '../components/YearKeypad';

interface Saved { token: string; name: string; color: string }
const key = (code: string) => `julquiz:${code}`;
const loadSaved = (code: string): Saved | undefined => {
  try { return JSON.parse(localStorage.getItem(key(code)) ?? 'null') ?? undefined; } catch { return undefined; }
};

export default function Join() {
  const nav = useNavigate();
  const code = (useParams().code ?? '').toUpperCase();
  const view = useView<TeamView>();
  const connected = useConnected();
  const [saved, setSaved] = useState(() => (code ? loadSaved(code) : undefined));
  const [name, setName] = useState(saved?.name ?? '');
  const [color, setColor] = useState(saved?.color ?? TEAM_COLORS[0].id);
  const [error, setError] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [joining, setJoining] = useState(false);

  const join = useCallback(async (n: string, c: string, token?: string) => {
    setJoining(true);
    try {
      const r = await call<{ token: string }>('team:join', { code, name: n, color: c, token });
      const s = { token: r.token, name: n, color: c };
      localStorage.setItem(key(code), JSON.stringify(s));
      setSaved(s); setError('');
    } catch (e) { setError((e as Error).message); } finally { setJoining(false); }
  }, [code]);

  useOnConnect(() => { const s = loadSaved(code); if (code && s) void join(s.name, s.color, s.token); }, [code]);

  const secondsLeft = useSecondsLeft(view?.phase === 'answering' ? view.answersClosesAt : undefined);

  if (!code) {
    return (
      <main className="page narrow">
        <h1 className="logo">Julquiz</h1>
        <form className="panel" onSubmit={e => { e.preventDefault(); if (codeInput.length === 4) nav(`/join/${codeInput}`); }}>
          <label className="field"><span>Rumskod</span>
            <input className="code-input" value={codeInput} onChange={e => setCodeInput(e.target.value.toUpperCase().slice(0, 4))} autoFocus />
          </label>
          <button className="btn btn-big">Gå med</button>
        </form>
      </main>
    );
  }

  if (!saved || !view) {
    return (
      <main className="page narrow">
        <h1 className="logo">Julquiz <span className="room-code">{code}</span></h1>
        <form className="panel" onSubmit={e => { e.preventDefault(); if (name.trim()) void join(name.trim(), color, saved?.token); }}>
          <label className="field"><span>Lagnamn</span>
            <input value={name} onChange={e => setName(e.target.value.slice(0, 24))} maxLength={24} autoFocus />
          </label>
          <fieldset className="colors">
            <legend>Lagfärg</legend>
            {TEAM_COLORS.map(c => (
              <label key={c.id} className={`swatch${color === c.id ? ' picked' : ''}`} style={{ background: c.hex }}>
                <input type="radio" name="color" value={c.id} checked={color === c.id} onChange={() => setColor(c.id)} />
                <span>{c.name}</span>
              </label>
            ))}
          </fieldset>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-big" disabled={!name.trim() || joining}>{joining ? 'Går med…' : 'Gå med i quizet'}</button>
        </form>
      </main>
    );
  }

  const me = view.me;
  const award = view.reveal?.awards[me.id];
  return (
    <main className="page team" style={{ ['--team' as string]: colorHex(me.color) }}>
      <header className="team-bar">
        <span className="team-name">{me.name}</span>
        <span className="team-score">{me.score} p</span>
        {!connected && <span className="badge badge-warn">Återansluter…</span>}
      </header>

      {view.phase === 'lobby' && <Wait title="Ni är med!" text="Quizet börjar snart." />}
      {view.phase === 'roundIntro' && <Wait title={view.roundTitle ?? ''} text={`Runda ${view.roundNo}: gissa vilket år låten kom ut.`} />}
      {view.phase === 'playing' && <Wait title="Lyssna…" text={view.myAnswer ? `Ert svar: ${view.myAnswer}` : 'Ni kan svara när quizmastern öppnar.'} />}
      {view.phase === 'answering' && (
        <section className="answer">
          <p className="answer-head">Vilket år? <span className="countdown-small">{secondsLeft} s</span></p>
          <YearKeypad initial={view.myAnswer} onSubmit={year => call('team:answer', { code, token: saved.token, year }).then(() => {})} />
          {view.myAnswer && <p className="sent">Svar skickat: {view.myAnswer}. Ni kan ändra tills tiden är ute.</p>}
        </section>
      )}
      {view.phase === 'revealed' && view.reveal && (
        <section className="reveal-mini">
          <p className="facit-year">{view.reveal.year}</p>
          <p className="facit-song">{view.reveal.artist} – {view.reveal.title}</p>
          <p className="result">{view.myAnswer ? `Ni gissade ${view.myAnswer}.` : 'Ni hann inte svara.'} {award ? `+${award} poäng!` : 'Inga poäng den här gången.'}</p>
        </section>
      )}
      {view.phase === 'finished' && <Wait title="Quizet är slut" text={`Ni fick ${me.score} poäng.`} />}
    </main>
  );
}

function Wait({ title, text }: { title: string; text: string }) {
  return <section className="wait"><h2>{title}</h2><p>{text}</p></section>;
}
