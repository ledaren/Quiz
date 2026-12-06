import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { SpotifyDevice } from '@julquiz/shared';
import { api, ApiError, savePendingSpotify, setEditorToken, type EditorStatus, type QuizDoc, type QuizSummary } from '../editorApi';
import { getClientId, startSpotifyLogin } from '../spotifyAuth';

const when = (ms: number) => new Date(ms).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' });

/** Laddar ned ett quiz som JSON-fil. */
export async function downloadQuiz(id: string) {
  // Exporten bäddar in quizets bilder, så att filen fungerar på en annan server.
  const quiz = await api<Record<string, unknown>>('GET', `/api/quizzes/${id}/export`);
  const doc = { quiz };
  const blob = new Blob([JSON.stringify(doc.quiz, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${String(doc.quiz.title ?? 'quiz').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'quiz'}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

/** Startar ett sparat quiz med en PIN och går till quizmastervyn. */
export async function startQuiz(id: string, pin: string, nav: (to: string) => void) {
  const { code } = await api<{ code: string }>('POST', `/api/quizzes/${id}/start`, { pin });
  sessionStorage.setItem(`julquiz:pin:${code}`, pin);
  nav(`/host/${code}`);
}

function Login({ setup, onDone }: { setup: boolean; onDone: () => void }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const submit = async () => {
    setError('');
    try {
      const { token } = await api<{ token: string }>('POST', setup ? '/api/editor/login' : '/api/editor/setup', { password: pw });
      setEditorToken(token);
      onDone();
    } catch (e) { setError((e as Error).message); }
  };
  return (
    <section className="panel">
      <h2>{setup ? 'Logga in i editorn' : 'Välj ett lösenord för editorn'}</h2>
      {!setup && <p className="muted">Lösenordet skyddar dina quiz när appen ligger på nätet. Minst 6 tecken.</p>}
      <form className="stack" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <input type="password" value={pw} onChange={e => setPw(e.target.value)} aria-label="Lösenord" autoFocus
          autoComplete={setup ? 'current-password' : 'new-password'} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn" disabled={pw.length < (setup ? 1 : 6)}>{setup ? 'Logga in' : 'Spara lösenord'}</button>
      </form>
    </section>
  );
}

export function SpotifyPanel({ connected }: { connected: boolean }) {
  const [clientId, setClientId] = useState(getClientId);
  const [devices, setDevices] = useState<SpotifyDevice[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [error, setError] = useState('');
  const [showConnect, setShowConnect] = useState(false);

  const loadDevices = useCallback(async () => {
    setError('');
    try {
      const r = await api<{ devices: SpotifyDevice[]; deviceId: string | null }>('GET', '/api/editor/devices');
      setDevices(r.devices);
      setDeviceId(r.deviceId ?? '');
    } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { if (connected) void loadDevices(); }, [connected, loadDevices]);

  const choose = async (id: string) => {
    setDeviceId(id);
    await api('POST', '/api/editor/device', { deviceId: id }).catch(e => setError(e.message));
  };
  const connect = () => startSpotifyLogin(clientId, location.pathname).catch(e => setError((e as Error).message));

  return (
    <section className="panel">
      <h2>Spotify</h2>
      {connected ? (
        <div className="stack">
          <p className="muted">Kopplat. Alla quiz du startar spelar på enheten nedan om quizmastern inte väljer en annan.</p>
          <div className="row">
            <select value={deviceId} onChange={e => void choose(e.target.value)} aria-label="Uppspelningsenhet">
              <option value="">Välj enhet…</option>
              {devices.map(d => <option key={d.id} value={d.id}>{d.name} ({d.type})</option>)}
            </select>
            <button className="btn btn-quiet" onClick={() => void loadDevices()}>Uppdatera</button>
            <button className="btn btn-quiet" onClick={() => setShowConnect(s => !s)}>Koppla om</button>
          </div>
          {devices.length === 0 && <p className="muted">Ingen enhet hittades. Öppna Spotify på datorn eller högtalaren och tryck Uppdatera.</p>}
        </div>
      ) : <p className="muted">Koppla Spotify en gång här, så kan du importera spellistor, lyssna fram tider och spela quizet på julafton.</p>}
      {(!connected || showConnect) && (
        <div className="row">
          <input value={clientId} onChange={e => setClientId(e.target.value.trim())} placeholder="Spotify Client ID" aria-label="Spotify Client ID" />
          <button className="btn" disabled={!clientId} onClick={() => void connect()}>Koppla Spotify</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

export default function EditorHome() {
  const nav = useNavigate();
  const [status, setStatus] = useState<EditorStatus>();
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState<string>();
  const [pin, setPin] = useState('');
  const [startProblems, setStartProblems] = useState<string[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await api<EditorStatus>('GET', '/api/editor/status');
      if (s.authed) {
        if (await savePendingSpotify()) s.spotify = true;
        setQuizzes(await api<QuizSummary[]>('GET', '/api/quizzes'));
      }
      setStatus(s);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return void setStatus(st => st && { ...st, authed: false });
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);

  const guard = async (fn: () => Promise<unknown>) => {
    setError('');
    try { await fn(); } catch (e) {
      if (e instanceof ApiError && e.status === 401) return void refresh();
      setError((e as Error).message);
    }
  };

  const create = () => guard(async () => {
    const { id } = await api<{ id: string }>('POST', '/api/quizzes', {});
    nav(`/editor/${id}`);
  });
  const importFile = (f?: File) => guard(async () => {
    if (!f) return;
    let quiz: unknown;
    try { quiz = JSON.parse(await f.text()); } catch { throw new Error('Filen är inte giltig JSON'); }
    const { id } = await api<{ id: string }>('POST', '/api/quizzes', { quiz });
    if (fileRef.current) fileRef.current.value = '';
    nav(`/editor/${id}`);
  });
  const remove = (q: QuizSummary) => guard(async () => {
    if (!confirm(`Ta bort "${q.title}"? Det går inte att ångra.`)) return;
    await api('DELETE', `/api/quizzes/${q.id}`);
    await refresh();
  });
  const start = (id: string) => guard(async () => {
    setStartProblems([]);
    try { await startQuiz(id, pin, nav); } catch (e) {
      if (e instanceof ApiError && e.problems) setStartProblems(e.problems);
      throw e;
    }
  });

  if (!status) return <main className="page"><p className="muted">{error || 'Laddar editorn…'}</p></main>;

  return (
    <main className="page page-wide">
      <div className="host-bar">
        <h1 className="logo">Quizeditor</h1>
        <Link className="link" to="/">Till startsidan</Link>
      </div>
      {!status.authed ? <Login setup={status.setup} onDone={() => void refresh()} /> : (
        <>
          <section className="panel">
            <div className="row editor-head">
              <h2>Dina quiz</h2>
              <button className="btn" onClick={() => void create()}>Nytt quiz</button>
              <label className="btn btn-quiet">
                Importera JSON
                <input ref={fileRef} type="file" accept=".json,application/json" hidden onChange={e => void importFile(e.target.files?.[0])} />
              </label>
            </div>
            {error && <p className="error" role="alert">{error}</p>}
            {quizzes.length === 0 ? <p className="muted">Inga quiz än. Skapa ett nytt eller importera en JSON-fil.</p> : (
              <ul className="quiz-list">
                {quizzes.map(q => (
                  <li key={q.id} className="quiz-row">
                    <div className="quiz-row-main">
                      <Link className="quiz-title" to={`/editor/${q.id}`}>{q.title}</Link>
                      <span className="muted">{q.roundCount} {q.roundCount === 1 ? 'runda' : 'rundor'} · ändrat {when(q.updated)}</span>
                    </div>
                    {q.problems ? <span className="badge badge-warn">{q.problems} problem</span> : <span className="badge badge-ok">Klart att spela</span>}
                    <div className="row">
                      <button className="btn btn-quiet" onClick={() => void guard(() => downloadQuiz(q.id))}>Exportera</button>
                      <button className="btn btn-quiet" onClick={() => void remove(q)}>Ta bort</button>
                      <button className="btn" disabled={q.problems > 0} title={q.problems ? 'Rätta problemen först' : undefined}
                        onClick={() => { setStarting(s => s === q.id ? undefined : q.id); setPin(''); setStartProblems([]); }}>Starta</button>
                    </div>
                    {starting === q.id && (
                      <form className="row start-form" onSubmit={e => { e.preventDefault(); void start(q.id); }}>
                        <label className="field">
                          <span>Välj en PIN (4–8 siffror) så att bara du kan styra quizet</span>
                          <input inputMode="numeric" value={pin} autoFocus aria-label="PIN"
                            onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} />
                        </label>
                        <button className="btn" disabled={pin.length < 4}>Starta quizet</button>
                        {startProblems.length > 0 && <ul className="problems">{startProblems.map(p => <li key={p}>{p}</li>)}</ul>}
                      </form>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
          <SpotifyPanel connected={status.spotify} />
        </>
      )}
    </main>
  );
}
