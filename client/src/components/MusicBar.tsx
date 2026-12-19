import { useEffect, useState } from 'react';
import type { ClientToServer, HostMusic, HostView } from '@julquiz/shared';
import { call, socket } from '../socket';
import { musicControls } from '../musicControls';

/** Quizmasterns musikrad: pausa och fortsätt, spela igen och väntemusik. Ligger på samma ställe hela kvällen. */
export function MusicBar({ view, code, onReplay, onError }: { view: HostView; code: string; onReplay: () => void; onError: (text: string) => void }) {
  const [music, setMusic] = useState<HostMusic>({ spotify: false, playlist: false, state: 'off' });
  const [help, setHelp] = useState(false);
  const [link, setLink] = useState('');
  useEffect(() => {
    socket.on('music', setMusic);
    // Raden kan visas efter att servern skickade läget, så den frågar själv.
    call<{ music: HostMusic }>('host:musicStatus', { code }).then(r => setMusic(r.music)).catch(() => {});
    return () => { socket.off('music', setMusic); };
  }, [code]);
  const c = musicControls(view, music);
  const send = async (event: keyof ClientToServer, payload: object = {}) => {
    onError('');
    try { await call(event, { code, ...payload }); return true; } catch (e) { onError((e as Error).message); return false; }
  };
  const waiting = () => {
    if (c.waiting.problem) { setHelp(h => !h); return; }
    void send('host:music', { on: !c.waiting.on });
  };
  const savePlaylist = async () => {
    if (!await send('host:playlist', { playlist: link })) return;
    setHelp(false); setLink('');
    void send('host:music', { on: true });
  };
  return (
    <section className="music-bar" aria-label="Musik">
      {help && c.waiting.problem === 'spotify' && (
        <p className="music-help">Väntemusiken behöver Spotify. Koppla Spotify högst upp på sidan, så går knapparna att använda.</p>
      )}
      {help && c.waiting.problem === 'playlist' && (
        <form className="music-help" onSubmit={e => { e.preventDefault(); void savePlaylist(); }}>
          <label htmlFor="music-link">Quizet saknar spellista, så det finns ingen väntemusik. Klistra in en länk till en spellista i Spotify. Den gäller bara det här spelet; lägg in den i editorn för att spara den.</label>
          <span className="music-link">
            <input id="music-link" value={link} onChange={e => setLink(e.target.value)} placeholder="https://open.spotify.com/playlist/…" />
            <button className="btn" disabled={!link.trim()}>Spela</button>
          </span>
        </form>
      )}
      <p className="music-now" aria-live="polite">{c.status}</p>
      <div className="music-buttons">
        <button className="btn btn-quiet" disabled={c.toggle.disabled} onClick={() => send(c.toggle.event)}>{c.toggle.label}</button>
        <button className="btn btn-quiet" disabled={!c.replay} onClick={onReplay}>Spela igen</button>
        <button className={`btn btn-quiet${c.waiting.on ? ' btn-on' : ''}`} aria-pressed={c.waiting.on} aria-expanded={c.waiting.problem ? help : undefined} onClick={waiting}>
          {c.waiting.on ? 'Väntemusik: på' : 'Väntemusik'}
        </button>
      </div>
    </section>
  );
}
