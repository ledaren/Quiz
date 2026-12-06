import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import type { HostActionIn, HostView, SpotifyDevice } from '@julquiz/shared';
import { call, socket, useConnected, useOnConnect, useView } from '../socket';
import { getClientId, startSpotifyLogin, takePendingTokens } from '../spotifyAuth';
import { Qr, TeamDot, useJoinBase, useSecondsLeft } from '../shared-ui';
import { fmtPts } from '../rounds/Powerups';
import { HostJudge, teamAnswerText } from '../rounds/HostRound';

type Step = { label: string; action: HostActionIn } | undefined;

function primaryStep(v: HostView): Step {
  switch (v.phase) {
    case 'lobby': return { label: `Starta runda 1`, action: { type: 'startRound' } };
    case 'roundIntro': return { label: v.roundType === 'film' ? 'Visa första bilden' : 'Spela första låten', action: { type: 'play' } };
    case 'playing':
      return v.roundType === 'intro' || v.roundType === 'thread'
        ? { label: v.roundType === 'intro' ? 'Ingen kunde – visa facit' : 'Visa låten', action: { type: 'reveal' } }
        : { label: 'Öppna för svar', action: { type: 'openAnswers' } };
    case 'buzzed': return undefined;
    case 'answering': return { label: 'Visa facit', action: { type: 'reveal' } };
    case 'revealed': {
      const lastItem = v.itemNo >= v.itemCount;
      const lastRound = v.roundNo >= v.roundCount;
      return { label: !lastItem ? 'Nästa låt' : !lastRound ? 'Nästa runda' : 'Avsluta quizet', action: { type: 'next' } };
    }
    default: return undefined;
  }
}

export default function Host() {
  const code = (useParams().code ?? '').toUpperCase();
  const view = useView<HostView>();
  const connected = useConnected();
  const [pin, setPin] = useState(() => sessionStorage.getItem(`julquiz:pin:${code}`) ?? '');
  const [authed, setAuthed] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [spotifyOk, setSpotifyOk] = useState(false);
  const [devices, setDevices] = useState<SpotifyDevice[]>([]);
  const [deviceId, setDeviceId] = useState<string>();
  const [clientId, setClientId] = useState(getClientId);

  const refreshDevices = useCallback(async () => {
    try {
      const r = await call<{ devices: SpotifyDevice[]; deviceId?: string }>('host:devices', { code });
      setDevices(r.devices); setSpotifyOk(true);
      setDeviceId(r.deviceId ?? r.devices.find(d => d.isActive)?.id);
    } catch { setSpotifyOk(false); }
  }, [code]);

  // Tar PIN som argument: återanslutningen nedan registreras en gång och får annars en gammal (tom) pin.
  const auth = useCallback(async (p: string) => {
    if (!p) return;
    try {
      await call('host:auth', { code, pin: p });
      sessionStorage.setItem(`julquiz:pin:${code}`, p);
      setAuthed(true); setError('');
      const pending = takePendingTokens();
      if (pending) await call('host:spotify', { code, tokens: pending });
      await refreshDevices();
    } catch (e) { setError((e as Error).message); setAuthed(false); }
  }, [code, refreshDevices]);

  useOnConnect(() => { const p = sessionStorage.getItem(`julquiz:pin:${code}`); if (p) void auth(p); }, [code]);

  useEffect(() => {
    const h = (n: { level: string; text: string }) => setNotice(n.text);
    socket.on('notice', h);
    return () => { socket.off('notice', h); };
  }, []);

  const act = async (action: HostActionIn) => {
    setNotice('');
    try { await call('host:action', { code, action }); } catch (e) { setNotice((e as Error).message); }
  };
  const chooseDevice = async (id: string) => {
    setDeviceId(id);
    await call('host:setDevice', { code, deviceId: id }).catch(e => setNotice(e.message));
  };

  const secondsLeft = useSecondsLeft(view?.phase === 'answering' ? view.answersClosesAt : undefined);
  const joinBase = useJoinBase();

  if (!authed) {
    return (
      <main className="page narrow">
        <h1 className="logo">Quizmaster <span className="room-code">{code}</span></h1>
        <form className="panel" onSubmit={e => { e.preventDefault(); void auth(pin); }}>
          <label className="field"><span>PIN</span>
            <input inputMode="numeric" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ''))} autoFocus />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-big">Logga in</button>
        </form>
      </main>
    );
  }
  if (!view) return <main className="page"><p className="muted">Laddar…</p></main>;

  const step = primaryStep(view);
  const item = view.item;
  const sorted = [...view.teams].sort((a, b) => b.score - a.score);
  const canPause = !view.intermission && (view.phase === 'roundIntro' || view.phase === 'playing' || view.phase === 'revealed');

  return (
    <main className="page host">
      <header className="host-bar">
        <span className="room-code" title="Rumskod">{code}</span>
        <span className="muted">Runda {view.roundNo} av {view.roundCount}</span>
        <span className="muted">Låt {view.itemNo} av {view.itemCount}</span>
        {!connected && <span className="badge badge-warn">Återansluter…</span>}
        <a className="link" href={`/screen/${code}`} target="_blank" rel="noreferrer">Öppna TV-vyn</a>
      </header>

      {notice && <p className="error" role="alert">{notice}</p>}

      <section className="panel spotify">
        {spotifyOk ? (
          <div className="row">
            <select value={deviceId ?? ''} onChange={e => chooseDevice(e.target.value)} aria-label="Spotify-enhet">
              <option value="" disabled>Välj enhet som ska spela</option>
              {devices.map(d => <option key={d.id} value={d.id}>{d.name} ({d.type})</option>)}
            </select>
            <button className="btn btn-quiet" onClick={refreshDevices}>Uppdatera</button>
          </div>
        ) : (
          <div className="stack">
            <p>Koppla din Spotify så att quizet kan spela låtarna.</p>
            <input value={clientId} onChange={e => setClientId(e.target.value.trim())} placeholder="Spotify Client ID" aria-label="Spotify Client ID" />
            <button className="btn" disabled={!clientId} onClick={() => startSpotifyLogin(clientId, `/host/${code}`).catch(e => setNotice((e as Error).message))}>Koppla Spotify</button>
          </div>
        )}
      </section>

      {view.phase === 'lobby' && (
        <section className="panel lobby-qr">
          <Qr text={`${joinBase}/join/${code}`} size={180} />
          <p>Lagen scannar koden eller går till <strong>{joinBase.replace(/^https?:\/\//, '')}/join</strong> och skriver <strong>{code}</strong>.</p>
        </section>
      )}

      {item && view.phase !== 'lobby' && view.phase !== 'finished' && (
        <section className="panel facit">
          <p className="muted">{view.roundTitle}</p>
          {view.roundType === 'film' ? <>
            {item.image && <img className="host-still" src={item.image} alt="Bilden från filmen" />}
            <p className="facit-song">{item.title}</p>
          </> : <>
            <p className="facit-year">{item.year}</p>
            {view.roundType === 'lyrics' && item.pauseMs !== undefined && <p className="muted">Pausar vid {Math.round(item.pauseMs / 1000)} s</p>}
            <p className="facit-song">{item.artist} – {item.title}</p>
          </>}
          <div className="row">
            <button className="btn btn-quiet" onClick={() => act({ type: 'play' })}>{view.roundType === 'film' ? 'Visa bilden' : 'Spela igen'}</button>
            {view.roundType !== 'film' && <button className="btn btn-quiet" onClick={() => call('host:pause', { code }).catch(e => setNotice(e.message))}>Pausa musiken</button>}
            {view.phase === 'playing' && <button className="btn btn-quiet" onClick={() => act({ type: 'reveal' })}>Visa facit direkt</button>}
            {item.video && !view.video && !view.intermission && ['roundIntro', 'playing', 'revealed'].includes(view.phase) && (
              <button className="btn btn-quiet" onClick={() => act({ type: 'showVideo' })}>Visa video</button>
            )}
            {view.video && <button className="btn" onClick={() => act({ type: 'closeVideo' })}>Stäng video</button>}
            {view.phase === 'answering' && <button className="btn btn-quiet" onClick={() => act({ type: 'closeAnswers' })}>Stäng svaren</button>}
          </div>
          {view.phase === 'answering' && <p className="countdown-small">{secondsLeft} s kvar</p>}
        </section>
      )}

      <HostJudge view={view} act={act} />

      <section className="panel">
        <h2>Lag</h2>
        {sorted.length === 0 && <p className="muted">Inga lag har gått med än.</p>}
        <ul className="team-list">
          {sorted.map(t => (
            <li key={t.id}>
              <TeamDot team={t} />
              <span className="team-name">{t.name}{view.jokers.includes(t.id) && !view.final ? ' 🃏' : ''}{view.blocked[t.id] ? ' ⛔' : ''}</span>
              <span className="team-answer">{teamAnswerText(view, t.id)}{view.final && view.phase !== 'revealed' ? ` satsar ${view.wagers[t.id] ?? 0}` : ''}</span>
              {view.phase === 'revealed' && view.awards[t.id] ? <span className="award">{fmtPts(view.awards[t.id])}</span> : null}
              <span className="team-score">{fmtPts(t.score, false)}</span>
              <button className="btn-mini" aria-label={`Ta bort en poäng från ${t.name}`} onClick={() => act({ type: 'adjustScore', teamId: t.id, delta: -1 })}>−</button>
              <button className="btn-mini" aria-label={`Ge ${t.name} en poäng`} onClick={() => act({ type: 'adjustScore', teamId: t.id, delta: 1 })}>+</button>
            </li>
          ))}
        </ul>
      </section>

      {view.phase === 'finished' && <section className="panel"><h2>Quizet är slut</h2><p>Vinnare: {sorted[0]?.name ?? '–'}</p></section>}

      {view.intermission ? (
        <div className="sticky-action">
          <p className="muted">Paus – ställningen visas på TV:n.</p>
          <button className="btn btn-big" onClick={() => act({ type: 'endIntermission' })}>Fortsätt</button>
        </div>
      ) : (step || canPause) && (
        <div className="sticky-action">
          {canPause && <button className="btn btn-quiet" onClick={() => act({ type: 'startIntermission' })}>Paus – visa ställningen</button>}
          {step && <button className="btn btn-big" onClick={() => act(step.action)}>{step.label}</button>}
        </div>
      )}
    </main>
  );
}
