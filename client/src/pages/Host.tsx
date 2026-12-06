import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { cluePointsAt, type HostActionIn, type HostView, type SpotifyDevice } from '@julquiz/shared';
import { call, socket, useConnected, useOnConnect, useView } from '../socket';
import { getClientId, startSpotifyLogin, takePendingTokens } from '../spotifyAuth';
import { Qr, TeamDot, useJoinBase, useSecondsLeft } from '../shared-ui';
import { fmtPts } from '../rounds/Powerups';
import { HostJudge, teamAnswerText } from '../rounds/HostRound';
import { winnersText } from '../podium';

/** Ledtrådar: quizmastern är på rebusens sista ledtråd. */
const onLastClue = (v: HostView) => (v.clueStep ?? 0) >= (v.clueCount ?? 1) - 1;
const itemWord = (v: HostView) => (v.roundType === 'film' ? 'Bild' : v.roundType === 'clues' ? 'Rebus' : 'Låt');

type Step = { label: string; action: HostActionIn } | undefined;

/** Svar som väntar på dom (frågor och rebusar). Går att döma även efter facit, men det är lätt att glömma. */
export function unjudged(v: HostView): number {
  if (v.roundType === 'clues') return Object.values(v.allClueGuesses).filter(g => !g.verdict).length;
  if (v.roundType === 'questions' || v.roundType === 'lyrics' || v.roundType === 'film') {
    return Object.entries(v.texts).reduce((n, [t, qs]) => n + Object.keys(qs).filter(q => !v.judgments[t]?.[q]).length, 0);
  }
  return 0;
}
const withUnjudged = (label: string, v: HostView) => (unjudged(v) ? `${label} (${unjudged(v)} odömda)` : label);

function primaryStep(v: HostView): Step {
  switch (v.phase) {
    case 'lobby': return { label: `Starta runda 1`, action: { type: 'startRound' } };
    case 'roundIntro': return { label: v.roundType === 'film' ? 'Visa första bilden' : v.roundType === 'clues' ? 'Visa första ledtråden' : 'Spela första låten', action: { type: 'play' } };
    case 'playing':
      if (v.roundType === 'clues') {
        if (onLastClue(v)) return { label: withUnjudged('Visa facit', v), action: { type: 'reveal' } };
        return { label: `Nästa ledtråd (${cluePointsAt(v.cluePoints ?? [0], (v.clueStep ?? 0) + 1)} p)`, action: { type: 'nextClue' } };
      }
      return v.roundType === 'intro' || v.roundType === 'thread'
        ? { label: v.roundType === 'intro' ? 'Ingen kunde – visa facit' : 'Visa låttiteln på TV:n', action: { type: 'reveal' } }
        : { label: 'Öppna för svar', action: { type: 'openAnswers' } };
    case 'buzzed': return undefined;
    case 'answering': return { label: withUnjudged('Visa facit', v), action: { type: 'reveal' } };
    case 'revealed': {
      const lastItem = v.itemNo >= v.itemCount;
      const lastRound = v.roundNo >= v.roundCount;
      return { label: !lastItem ? `Nästa ${v.roundType === 'clues' ? 'rebus' : 'låt'}` : !lastRound ? 'Nästa runda' : 'Avsluta quizet', action: { type: 'next' } };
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
  const [spotifyOpen, setSpotifyOpen] = useState(false);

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
        <span className="muted">{itemWord(view)} {view.itemNo} av {view.itemCount}</span>
        {!connected && <span className="badge badge-warn">Återansluter…</span>}
        <a className="link" href={`/screen/${code}`} target="_blank" rel="noreferrer">Öppna TV-vyn</a>
      </header>

      {notice && <p className="error" role="alert">{notice}</p>}

      {!view.intermission && (spotifyOk && deviceId && !spotifyOpen ? (
        <section className="panel spotify spotify-mini">
          <span>Spelar på: <strong>{devices.find(d => d.id === deviceId)?.name ?? 'vald enhet'}</strong></span>
          <button className="btn btn-quiet" onClick={() => { setSpotifyOpen(true); void refreshDevices(); }}>Byt</button>
        </section>
      ) : (
      <section className="panel spotify">
        {spotifyOk ? (
          <div className="row">
            <select value={deviceId ?? ''} onChange={e => chooseDevice(e.target.value)} aria-label="Spotify-enhet">
              <option value="" disabled>Välj enhet som ska spela</option>
              {devices.map(d => <option key={d.id} value={d.id}>{d.name} ({d.type})</option>)}
            </select>
            <button className="btn btn-quiet" onClick={refreshDevices}>Uppdatera</button>
            {deviceId && <button className="btn btn-quiet" onClick={() => setSpotifyOpen(false)}>Klar</button>}
          </div>
        ) : (
          <div className="stack">
            <p>Koppla din Spotify så att quizet kan spela låtarna.</p>
            <input value={clientId} onChange={e => setClientId(e.target.value.trim())} placeholder="Spotify Client ID" aria-label="Spotify Client ID" />
            <button className="btn" disabled={!clientId} onClick={() => startSpotifyLogin(clientId, `/host/${code}`).catch(e => setNotice((e as Error).message))}>Koppla Spotify</button>
          </div>
        )}
      </section>
      ))}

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
          </> : view.roundType === 'clues' ? <>
            <p className="facit-song">{item.title}</p>
            {item.artist && <p className="muted">{item.artist}{item.year ? ` (${item.year})` : ''}</p>}
            <ol className="clue-lines clue-lines-host">
              {(item.clues ?? []).map((c, i) => {
                const step = view.phase === 'roundIntro' || view.phase === 'revealed' ? -1 : view.clueStep ?? 0;
                return <li key={i} className={i === step ? 'clue-now' : i < step || view.phase === 'revealed' ? 'clue-shown' : ''} aria-current={i === step ? 'step' : undefined}>{c}</li>;
              })}
            </ol>
          </> : view.roundType === 'year' || view.roundType === 'nearYear' || view.roundType === 'timeline' ? <>
            <p className="facit-year">{item.year}</p>
            <p className="facit-song">{item.artist} – {item.title}</p>
          </> : <>
            <p className="facit-title-host">{item.title}</p>
            <p className="facit-song">{item.artist} <span className="muted">({item.year})</span></p>
            {view.roundType === 'lyrics' && item.pauseMs !== undefined && <p className="muted">Pausar vid {Math.round(item.pauseMs / 1000)} s</p>}
          </>}
          {item.questions && view.roundType !== 'film' && (
            <ul className="facit-qs">{item.questions.map(q => <li key={q.id}>{q.text} <strong>{q.answer}</strong> <span className="muted">{q.points} p</span></li>)}</ul>
          )}
          {!view.intermission && <div className="row">
            {(view.roundType !== 'clues' || (view.phase === 'revealed' && item.spotifyUri)) && (
              <button className="btn btn-quiet" onClick={() => act({ type: 'play' })}>{view.roundType === 'film' ? 'Visa bilden' : 'Spela igen'}</button>
            )}
            {view.roundType !== 'film' && (view.roundType !== 'clues' || item.spotifyUri) && <button className="btn btn-quiet" onClick={() => call('host:pause', { code }).catch(e => setNotice(e.message))}>Pausa musiken</button>}
            {item.video && !view.video && !view.intermission && (view.roundType === 'clues' ? ['revealed'] : ['roundIntro', 'playing', 'revealed']).includes(view.phase) && (
              <button className="btn btn-quiet" onClick={() => act({ type: 'showVideo' })}>Visa video</button>
            )}
            {view.video && <button className="btn" onClick={() => act({ type: 'closeVideo' })}>Stäng video</button>}
          </div>}
          {view.phase === 'answering' && <p className="countdown-small">{secondsLeft} s kvar</p>}
        </section>
      )}

      {!view.intermission && ((view.phase === 'playing' && view.roundType !== 'intro' && view.roundType !== 'thread' && !(view.roundType === 'clues' && onLastClue(view))) || view.phase === 'answering') && (
        <div className="row host-secondary">
          {view.phase === 'playing' && <button className="btn btn-quiet" onClick={() => act({ type: 'reveal' })}>Visa facit direkt</button>}
          {view.phase === 'answering' && <button className="btn btn-quiet" onClick={() => act({ type: 'closeAnswers' })}>Stäng svaren</button>}
        </div>
      )}

      {!view.intermission && <HostJudge view={view} act={act} />}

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

      {view.phase === 'finished' && <section className="panel"><h2>Quizet är slut</h2><p>Vinnare: {winnersText(view.standings?.teams ?? []) || '–'}</p></section>}

      <section className="panel sfx-panel" aria-label="Ljudeffekter på TV:n">
        <label className="check">
          <input type="checkbox" checked={view.sfx.on} onChange={e => act({ type: 'setSfx', on: e.target.checked, volume: view.sfx.volume })} />
          <span>Effekter på/av</span>
        </label>
        <span className="sfx-vol">
        <span className="muted">Volym</span>
        {([1, 2, 3] as const).map(v => (
          <button key={v} className={`btn-mini${view.sfx.volume === v ? ' btn-mini-on' : ''}`} aria-pressed={view.sfx.volume === v} aria-label={`Volym ${v}`}
            onClick={() => act({ type: 'setSfx', on: view.sfx.on, volume: v })}>{v}</button>
        ))}
        </span>
      </section>

      {view.intermission ? (
        <div className="sticky-action">
          <div className="sticky-row">
            <p className="muted">Paus – ställningen visas på TV:n.</p>
            {view.canUndo && <button className="btn btn-quiet" onClick={() => act({ type: 'undo' })}>Ångra</button>}
          </div>
          <button className="btn btn-big" onClick={() => act({ type: 'endIntermission' })}>Fortsätt</button>
        </div>
      ) : (step || canPause || view.canUndo || view.phase === 'buzzed') && (
        <div className="sticky-action">
          {(view.canUndo || canPause) && (
            <div className="sticky-row">
              {view.canUndo && <button className="btn btn-quiet" onClick={() => act({ type: 'undo' })}>Ångra</button>}
              {canPause && <button className="btn btn-quiet" onClick={() => act({ type: 'startIntermission' })}>Paus – visa ställningen</button>}
            </div>
          )}
          {step && <button className="btn btn-big" onClick={() => act(step.action)}>{step.label}</button>}
          {view.phase === 'buzzed' && view.buzzTeamId && (
            <div className="judge-sticky">
              <button className="btn btn-big btn-right" onClick={() => act({ type: 'judgeBuzz', correct: true })}>Rätt</button>
              <button className="btn btn-big btn-wrong" onClick={() => act({ type: 'judgeBuzz', correct: false })}>Fel</button>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
