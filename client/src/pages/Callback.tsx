import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { finishSpotifyLogin } from '../spotifyAuth';

export default function Callback() {
  const nav = useNavigate();
  const [error, setError] = useState('');
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const p = new URLSearchParams(location.search);
    const code = p.get('code');
    if (!code) { setError(`Spotify svarade: ${p.get('error') ?? 'ingen kod'}`); return; }
    finishSpotifyLogin(code).then(path => nav(path, { replace: true })).catch(e => setError(e.message));
  }, [nav]);

  return (
    <main className="page narrow">
      {error ? <><p className="error" role="alert">{error}</p><a className="btn" href={localStorage.getItem('julquiz:spotifyReturn') ?? '/'}>Tillbaka</a></>
        : <p className="muted">Kopplar Spotify…</p>}
    </main>
  );
}
