import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { roomCodeError, roomCodeInput } from '../roomCode';
import { call } from '../socket';

export default function Home() {
  const nav = useNavigate();
  const [quizText, setQuizText] = useState('');
  const [pin, setPin] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadFile = async (f?: File) => { if (f) setQuizText(await f.text()); };

  const create = async () => {
    setError('');
    let quiz: unknown;
    try { quiz = JSON.parse(quizText); } catch { return setError('Quizfilen är inte giltig JSON. Kontrollera att hela filen kom med.'); }
    setBusy(true);
    try {
      const { code } = await call<{ code: string }>('host:create', { quiz, pin });
      sessionStorage.setItem(`julquiz:pin:${code}`, pin);
      nav(`/host/${code}`);
    } catch (e) {
      setError((e as Error).message);
    } finally { setBusy(false); }
  };

  const join = () => {
    const problem = roomCodeError(joinCode);
    if (problem) setJoinError(problem); else nav(`/join/${joinCode}`);
  };

  return (
    <main className="page narrow">
      <h1 className="logo">Julquiz</h1>

      <section className="panel">
        <h2>Gå med i ett quiz</h2>
        <form className="row" onSubmit={e => { e.preventDefault(); join(); }}>
          <input className="code-input" value={joinCode} onChange={e => { setJoinCode(roomCodeInput(e.target.value)); setJoinError(''); }}
            placeholder="KOD" aria-label="Rumskod" autoCapitalize="characters" />
          <button className="btn">Gå med</button>
          {joinError && <p className="error" role="alert">{joinError}</p>}
        </form>
      </section>

      <section className="panel">
        <h2>Starta ett quiz som quizmaster</h2>
        <label className="field">
          <span>Quizfil (JSON)</span>
          <input type="file" accept=".json,application/json" onChange={e => loadFile(e.target.files?.[0])} />
        </label>
        <textarea value={quizText} onChange={e => setQuizText(e.target.value)} rows={6} placeholder="…eller klistra in quizet här" aria-label="Quiz-JSON" />
        <label className="field">
          <span>Välj en PIN (4–8 siffror) så att bara du kan styra quizet</span>
          <input inputMode="numeric" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))} aria-label="PIN" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn btn-big" disabled={busy || !quizText || pin.length < 4} onClick={create}>Skapa quiz</button>
      </section>

      <p className="muted">Bygg och spara quiz med Spotify-spellistor i <Link className="link" to="/editor">quizeditorn</Link> (på datorn).</p>
    </main>
  );
}
