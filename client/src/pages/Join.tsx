import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { TeamView } from '@julquiz/shared';
import { call, useConnected, useOnConnect, useView } from '../socket';
import { colorHex, TEAM_COLORS, useSecondsLeft } from '../shared-ui';
import { useCountdownCues } from '../countdown';
import { ruleText, TeamReveal, TeamRound, TimelineList } from '../rounds/TeamRound';
import { fmtPts, PowerupBar, WagerForm } from '../rounds/Powerups';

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
  const cueActive = !!view?.me && view.phase === 'answering' && !view.answeredTeamIds.includes(view.me.id) && !view.blocked[view.me.id];
  const pulse = useCountdownCues(secondsLeft, cueActive);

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
  const act = (action: Record<string, unknown>) => call('team:action', { code, token: saved.token, action });
  const active = view.blocked[me.id] ? null : TeamRound({ view, act, secondsLeft });
  return (
    <main className={`page team${pulse ? ' countdown-pulse' : ''}`} style={{ ['--team' as string]: colorHex(me.color) }}>
      <header className="team-bar">
        <span className="team-name">{me.name}</span>
        {!connected && <span className="badge badge-warn">Återansluter…</span>}
      </header>

      {view.intermission ? <Intermission view={view} /> : view.video ? <Wait title="Titta på TV:n" text="En video spelas." /> : <>
      <PowerupBar view={view} act={act} />
      <WagerForm view={view} act={act} />
      {view.phase === 'lobby' && <Wait title="Ni är med!" text="Quizet börjar snart." />}
      {view.phase === 'roundIntro' && <Wait title={view.roundTitle ?? ''} text={`${view.final ? 'FINAL! ' : ''}Runda ${view.roundNo}: ${ruleText(view)}`} />}
      {view.phase === 'revealed' && view.reveal && <TeamReveal view={view} />}
      {active ?? (!view.blocked[me.id] && (view.phase === 'playing' || view.phase === 'buzzed' || view.phase === 'answering') && (
        <Wait title={view.roundType === 'film' ? 'Titta på TV:n…' : 'Lyssna…'} text={['timeline', 'year', 'nearYear', 'questions', 'lyrics', 'film'].includes(view.roundType) ? 'Ni kan svara när quizmastern öppnar.' : ''} />
      ))}
      {view.roundType === 'timeline' && view.phase === 'playing' && (
        <section className="answer"><p className="muted">Er tidslinje</p><TimelineList years={view.timelines[me.id] ?? []} /></section>
      )}
      {view.phase === 'finished' && <FinalStandings view={view} />}
      </>}
    </main>
  );
}

function Intermission({ view }: { view: TeamView }) {
  const mine = view.standings?.teams.find(t => t.id === view.me.id);
  return (
    <section className="wait">
      <h2>Paus – titta på TV:n</h2>
      {mine && <p>Ni ligger på plats {mine.place} med {fmtPts(mine.score, false)} poäng.</p>}
    </section>
  );
}

function FinalStandings({ view }: { view: TeamView }) {
  return (
    <section className="wait">
      <h2>Quizet är slut</h2>
      <ol className="final-list">
        {(view.standings?.teams ?? []).map(t => (
          <li key={t.id} className={t.id === view.me.id ? 'mine' : ''}>
            <span>{t.place}. {t.name}</span> <strong>{fmtPts(t.score, false)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Wait({ title, text }: { title: string; text: string }) {
  return <section className="wait"><h2>{title}</h2><p>{text}</p></section>;
}
