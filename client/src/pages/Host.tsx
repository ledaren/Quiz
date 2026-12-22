import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { cluePointsAt, itemNet, presentNeighbours, prizeNeighbours, type HostActionIn, type HostView, type SoundCheck, type SpotifyDevice } from '@julquiz/shared';
import { call, socket, useConnected, useOnConnect, useView } from '../socket';
import { getClientId, startSpotifyLogin, takePendingTokens } from '../spotifyAuth';
import { Qr, TeamDot, useBefore, useJoinBase, useSecondsLeft } from '../shared-ui';
import { fmtPts } from '../rounds/Powerups';
import { HostJudge, teamAnswerText } from '../rounds/HostRound';
import { secs } from '../rounds/Snippet';
import { winnersText } from '../podium';
import { itemWord, pointsLabel } from '../taskText';
import { endingStep, finalRevealStep, questionStep, useAutoNextQuestion } from '../questionStep';
import { grinchScript, phoneSwapSay } from '../grinchScript';
import { answersFirst, earlyCloseLabel, notWagered, notWageredLabel, skipLabel, stillWaiting, facitJustArrived } from '../earlyClose';
import { netLine } from '../netPoints';
import { listNames, sackWaitingFor } from '../rounds/Sack';
import { MusicBar } from '../components/MusicBar';
import { PresentButtons, PresentPanel } from '../components/PresentPanel';
import { PrizeButtons, PrizePanel } from '../components/PrizePanel';
import { givingPrizes } from '../prizes';
import { usePresentationStep } from '../gala';

/** Vart är vi på väg: quizmastern är på resmålets sista ledtråd. */
const onLastClue = (v: HostView) => (v.clueStep ?? 0) >= (v.clueCount ?? 1) - 1;

type Step = { label: string; action: HostActionIn; disabled?: boolean; quiet?: boolean } | undefined;

/** Svar som väntar på dom (fritext och resmål). Går att döma även efter facit, men det är lätt att glömma. */
export function unjudged(v: HostView): number {
  if (v.thread?.step) return Object.values(v.threadKey?.guesses ?? {}).filter(g => !g.verdict).length;
  if (v.roundType === 'journey') return Object.values(v.allClueGuesses).filter(g => !g.verdict).length;
  if (v.roundType === 'questions' || v.roundType === 'lyrics' || v.roundType === 'film' || v.roundType === 'final' || v.roundType === 'thread') {
    return Object.entries(v.texts).reduce((n, [t, qs]) => n + Object.keys(qs).filter(q => !v.judgments[t]?.[q]).length, 0);
  }
  return 0;
}
const withUnjudged = (label: string, v: HostView) => (unjudged(v) ? `${label} (${unjudged(v)} odömda)` : label);

/** Lobbyn: lagen presenteras på TV:n ett steg i taget (när det finns lag), sedan börjar runda 1. building: det laddas upp inför quizmasterns entré. */
function lobbyStep(v: HostView, building: boolean): Step {
  const start: Step = { label: 'Starta runda 1', action: { type: 'startRound' } };
  if (!v.teams.length) return start;
  if (!v.present) return { label: 'Presentera lagen', action: { type: 'present', show: 'host' } };
  if (building) return { label: 'Hoppa till smällen', action: { type: 'presentHit' }, quiet: true };
  const { next } = presentNeighbours(v.present.show, v.teams.map(t => t.id));
  if (!next) return start;
  const name = v.teams.find(t => t.id === next)?.name;
  return { label: name ? `Nästa: ${name}` : 'Visa alla lag', action: { type: 'present', show: next } };
}

/** Före finalen: kvällens priser delas ut ett i taget. Efter dem är det finalens vanliga rundintro. */
function prizeStep(v: HostView, show: string): Step {
  const next = prizeNeighbours(show, v.teams.map(t => t.id)).next!;
  const name = v.teams.find(t => t.id === next)?.name;
  const label = name ? `Nästa: ${name}` : next === 'title' ? 'Dela ut kvällens priser' : next === 'lineup' ? 'Visa alla priser' : 'Till finalen';
  return { label, action: { type: 'prizes', show: next } };
}

/** Så länge är Visa facit spärrad när den ersätter Nästa klipp eller Nästa ledtråd, presentationens knappar efter varje steg och svaret på ljudkollsfrågan. */
const FACIT_GUARD_MS = 1500;

/** Ett tryck som vill starta runda 1: startar det, ställer det frågan om ljudkollen eller är svaret spärrat än? */
export function startPress({ unchecked, asked, guarded }: { unchecked: boolean; asked: boolean; guarded: boolean }): 'start' | 'ask' | 'blocked' {
  if (!unchecked) return 'start';
  if (!asked) return 'ask';
  return guarded ? 'blocked' : 'start';
}

/**
 * Quizmasterns nästa steg. I Tomtesäcken är knappen dämpad tills alla har valt att stanna eller fortsätta.
 * `songIntro`: låten presenteras på TV:n, så svaret på frågan får inte visas före frågan.
 */
export function primaryStep(v: HostView, nextQuestionIn?: number, songIntro = false, building = false): Step {
  // Röda trådens sista steg: stäng gissningarna, döm dem och visa sedan tråden.
  if (v.thread?.step === 'guess') {
    if (v.phase === 'answering') return { label: 'Stäng gissningarna', action: { type: 'closeAnswers' } };
    return unjudged(v) ? { label: 'Döm alla gissningar först', action: { type: 'reveal' }, disabled: true } : { label: 'Visa röda tråden', action: { type: 'reveal' } };
  }
  const prizes = v.phase === 'roundIntro' && givingPrizes(v);
  if (prizes) return prizeStep(v, prizes.show);
  switch (v.phase) {
    case 'lobby': return lobbyStep(v, building);
    case 'roundIntro': return { label: v.roundType === 'film' ? 'Visa första bilden' : v.roundType === 'journey' ? 'Visa första ledtråden' : v.roundType === 'final' ? 'Visa frågan (låser insatserna)' : v.roundType === 'sack' ? 'Visa första frågan' : v.roundType === 'snippet' ? 'Spela första klippet' : 'Spela första låten', action: { type: 'play' } };
    case 'playing':
      if (v.roundType === 'questions') return questionStep(v, nextQuestionIn);
      if (v.roundType === 'journey') {
        if (onLastClue(v)) return { label: withUnjudged('Visa facit', v), action: { type: 'reveal' } };
        return { label: `Nästa ledtråd (${cluePointsAt(v.cluePoints ?? [0], (v.clueStep ?? 0) + 1)} p)`, action: { type: 'nextClue' } };
      }
      if (v.roundType === 'snippet') {
        if (onLastClue(v)) return { label: 'Visa facit', action: { type: 'reveal' } };
        const next = (v.clueStep ?? 0) + 1;
        return { label: `Nästa klipp (${secs(v.snippetSteps?.[next] ?? 0)} · ${cluePointsAt(v.cluePoints ?? [0], next)} p)`, action: { type: 'nextClue' } };
      }
      if (v.roundType === 'intro') return { label: 'Ingen kunde – visa facit', action: { type: 'reveal' } };
      // Svaren har redan varit öppna och stängts: nästa steg är facit, aldrig att öppna igen.
      if (v.answersOpened) {
        if (v.roundType === 'final') return unjudged(v) ? { label: 'Döm alla svar först', action: { type: 'reveal' }, disabled: true } : { label: 'Avslöja', action: { type: 'reveal' } };
        return { label: withUnjudged('Visa facit', v), action: { type: 'reveal' } };
      }
      return { label: 'Öppna för svar', action: { type: 'openAnswers' } };
    case 'buzzed': return undefined;
    case 'answering':
      if (v.roundType === 'questions') return songIntro ? { ...questionStep(v), label: 'Låten presenteras – frågan kommer strax', disabled: true } : questionStep(v);
      if (v.roundType === 'sack') return { label: 'Visa svaret', action: { type: 'reveal' } };
      if (v.roundType === 'final') return unjudged(v) ? { label: 'Döm alla svar först', action: { type: 'reveal' }, disabled: true } : { label: 'Avslöja', action: { type: 'reveal' } };
      if (answersFirst(v.roundType)) return { label: 'Visa lagens svar', action: { type: 'closeAnswers' } };
      return { label: withUnjudged('Visa facit', v), action: { type: 'reveal' } };
    case 'revealed': {
      if (v.roundType === 'final' && v.finalNext) return finalRevealStep(v);
      // Tomtesäcken: valet har ingen klocka. Quizmastern kan gå vidare ändå, och då stannar lagen som inte valt.
      if (v.roundType === 'sack' && v.sackChoosing) {
        return { label: `Vänta inte, ${listNames(sackWaitingFor(v))} stannar`, action: { type: 'next' }, quiet: true };
      }
      // Tomtesäcken: när ingen har säcken kvar på spel är rundan slut.
      const lastItem = v.itemNo >= v.itemCount || (v.roundType === 'sack' && !Object.values(v.sack ?? {}).some(r => r.status === 'in'));
      const lastRound = v.roundNo >= v.roundCount;
      if (v.roundType === 'thread' && lastItem && !v.thread?.step) return { label: 'Till röda tråden', action: { type: 'next' } };
      return { label: !lastItem ? `Nästa ${v.roundType === 'journey' ? 'resmål' : v.roundType === 'film' ? 'bild' : v.roundType === 'sack' ? 'fråga' : 'låt'}` : !lastRound ? 'Nästa runda' : 'Avsluta quizet', action: { type: 'next' } };
    }
    case 'finished': return endingStep(v);
    default: return undefined;
  }
}

/** Grinchens märke i laglistan: 😈 som Grinch, 💚 när hjärtat har vuxit. */
function grinchMark(v: HostView, teamId: string): string {
  if (!v.grinch || v.grinch.teamId !== teamId) return '';
  return v.grinch.heart ? ' 💚' : ' 😈';
}

/** Quizmasterns manus om Grinchen i pausen. */
function GrinchScriptBox({ view }: { view: HostView }) {
  const s = grinchScript(view);
  if (!s) return null;
  return (
    <div className="host-script">
      {s.note && <p className="host-script-note">{s.note}</p>}
      <p className="host-script-say"><span>Säg:</span> ”{s.say}”</p>
    </div>
  );
}

/** Vem som är Grinchen och vad den har gjort, för quizmastern (som alltid vet, även när Grinchen är hemlig). */
function GrinchNote({ view }: { view: HostView }) {
  const g = view.grinch;
  if (!g?.teamId || view.phase === 'lobby' || view.phase === 'finished' || view.final) return null;
  const name = (id?: string) => view.teams.find(t => t.id === id)?.name ?? '?';
  const grinch = `${name(g.teamId)}${g.hidden ? ' (hemlig – lagen vet inte)' : ''}`;
  const r = view.reveal?.grinch;
  const text = r?.heart !== undefined ? `Grinchens hjärta växte! ${name(g.teamId)} får ${fmtPts(r.heart)} extra.`
    : r?.targetId ? (r.stolen ? `${name(g.teamId)} stal ${fmtPts(r.stolen, false)} p från ${name(r.targetId)}.` : `${name(g.teamId)} försökte stjäla från ${name(r.targetId)}, som inte fick några poäng på den här.`)
    : g.heart ? `${name(g.teamId)} var Grinchen, men hjärtat har vuxit.`
    : g.steal ? `Grinchen ${grinch} stjäl från ${name(g.steal.targetId)}${g.steal.current ? ' på den här låten (hemligt för lagen tills facit)' : ' (förbrukad)'}.`
    : g.lastChance ? `Grinchen ${grinch} har inte stulit – sista låten före pausen!`
    : `Grinchen är ${grinch} – kan stjäla en gång före nästa paus.`;
  return <p className="grinch-note">{r?.heart !== undefined || g.heart ? '💚' : '😈'} {text}</p>;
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
  // Stänga svaren innan alla har svarat kräver två tryck, så att ett tryck i stressen inte avgör frågan.
  const [confirmEarly, setConfirmEarly] = useState(false);
  // Sekundärknappen Stäng svaren kräver två tryck när lag inte är klara, precis som huvudknappen.
  const [confirmClose, setConfirmClose] = useState(false);
  useEffect(() => { setConfirmClose(false); }, [view?.phase, view?.itemNo, view?.roundNo]);
  useEffect(() => {
    if (!confirmClose) return;
    const t = setTimeout(() => setConfirmClose(false), 4000);
    return () => clearTimeout(t);
  }, [confirmClose]);
  // Visa facit direkt mitt i resan eller steg-introt kräver också två tryck.
  const [confirmSkip, setConfirmSkip] = useState(false);
  useEffect(() => { setConfirmSkip(false); }, [view?.phase, view?.itemNo, view?.clueStep, view?.roundNo]);
  useEffect(() => {
    if (!confirmSkip) return;
    const t = setTimeout(() => setConfirmSkip(false), 4000);
    return () => clearTimeout(t);
  }, [confirmSkip]);
  // Ljudkollen i lobbyn. Utan godkänd ljudkoll kräver Starta runda 1 också två tryck.
  const [check, setCheck] = useState<SoundCheck>();
  const [checking, setChecking] = useState(false);
  const runCheck = async () => {
    setChecking(true); setNotice('');
    try { setCheck(await call<SoundCheck>('host:soundcheck', { code }, 15000)); } catch (e) { setNotice((e as Error).message); } finally { setChecking(false); }
  };
  useEffect(() => { setConfirmEarly(false); }, [view?.phase, view?.itemNo, view?.questionNo, view?.roundNo, view?.present?.show, view?.prizes?.show]);
  useEffect(() => {
    if (!confirmEarly) return;
    const t = setTimeout(() => setConfirmEarly(false), 4000);
    return () => clearTimeout(t);
  }, [confirmEarly]);

  // Huvudknappen byter från nästa klipp (eller lagens svar) till facit på samma ställe. Ett dubbeltryck får inte visa facit.
  const facitKey = view && facitJustArrived(view) ? `${view.roundNo}-${view.itemNo}` : '';
  const [readyKey, setReadyKey] = useState('');
  useEffect(() => {
    if (!facitKey) return;
    const t = setTimeout(() => setReadyKey(facitKey), FACIT_GUARD_MS);
    return () => { clearTimeout(t); setReadyKey(''); };
  }, [facitKey]);
  const facitGuard = facitKey !== '' && readyKey !== facitKey;

  // Samma spärr efter varje steg i presentationen och prisutdelningen, även bakåt, så att ett dubbeltryck aldrig hoppar över ett lag.
  const building = usePresentationStep(view?.present, view?.teams.map(t => t.id) ?? [])?.stage === 'search';
  const presentKey = building ? 'uppladdning' : view?.present?.show ?? (view?.prizes ? `pris-${view.prizes.show}` : '');
  const [readyShow, setReadyShow] = useState('');
  useEffect(() => {
    if (!presentKey) return;
    const t = setTimeout(() => setReadyShow(presentKey), FACIT_GUARD_MS);
    return () => { clearTimeout(t); setReadyShow(''); };
  }, [presentKey]);
  const presentGuard = presentKey !== '' && readyShow !== presentKey;

  // Frågan om ljudkollen ska hinna läsas: ett dubbeltryck får inte svara ja på den.
  const soundAsked = view?.phase === 'lobby' && confirmEarly;
  const [answerReady, setAnswerReady] = useState(false);
  useEffect(() => {
    if (!soundAsked) return;
    const t = setTimeout(() => setAnswerReady(true), FACIT_GUARD_MS);
    return () => { clearTimeout(t); setAnswerReady(false); };
  }, [soundAsked]);
  const answerGuard = soundAsked && !answerReady;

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
      // Kvittot från förra inloggningen gör att en återanslutning går förbi spärren mot PIN-gissning.
      const token = sessionStorage.getItem(`julquiz:host:${code}`) ?? undefined;
      const r = await call<{ token: string }>('host:auth', { code, pin: p, token });
      if (r.token) sessionStorage.setItem(`julquiz:host:${code}`, r.token);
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
  // Följdfrågor: nästa fråga öppnas av sig själv när svaret har stått en stund (K9).
  const nextQuestionIn = useAutoNextQuestion(view, act);
  const songIntro = useBefore(view?.songIntroUntil);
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

  const step = primaryStep(view, nextQuestionIn, songIntro, building);
  const item = view.item;
  const sorted = [...view.teams].sort((a, b) => b.score - a.score);
  const awarding = givingPrizes(view);
  const canPause = !view.intermission && view.thread?.step !== 'guess' && (view.phase === 'roundIntro' || view.phase === 'playing' || view.phase === 'revealed');

  // Runda 1 startas av stora knappen, Hoppa över och väntrummets länk. Utan godkänd ljudkoll frågar stora knappen först.
  const unchecked = !(check?.spotify.ok && check?.tv.ok);
  const startRoundOne = () => {
    const press = startPress({ unchecked, asked: confirmEarly, guarded: answerGuard });
    if (press === 'ask') setConfirmEarly(true);
    if (press !== 'start') return;
    setConfirmEarly(false); void act({ type: 'startRound' });
  };

  // Alltid på samma ställe: närmast ovanför huvudknappen, i alla rundor och faser.
  const music = <MusicBar view={view} code={code} onReplay={() => act({ type: 'play' })} onError={setNotice} />;

  return (
    <main className="page host">
      <header className="host-bar">
        <span className="room-code" title="Rumskod">{code}</span>
        {view.present ? <span className="muted">Presentationen</span> : <>
          <span className="muted">Runda {view.roundNo} av {view.roundCount}</span>
          <span className="muted">{itemWord(view.roundType)} {view.itemNo} av {view.itemCount}</span>
        </>}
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

      {view.present && <PresentPanel teams={view.teams} show={view.present.show} landed={!building} />}
      {awarding && <PrizePanel teams={view.teams} show={awarding.show} prizes={awarding.given} />}

      {view.phase === 'lobby' && !view.present && (
        <section className="panel lobby-qr">
          <Qr text={`${joinBase}/join/${code}`} size={180} />
          <p>Lagen scannar koden eller går till <strong>{joinBase.replace(/^https?:\/\//, '')}/join</strong> och skriver <strong>{code}</strong>.</p>
          <div className="soundcheck">
            <button className="btn" disabled={checking} onClick={runCheck}>{checking ? 'Kollar ljudet…' : check ? 'Kör ljudkollen igen' : 'Ljudkoll'}</button>
            {!check && !checking && <p className="muted">Först facit-ljudet på TV:n, sedan några sekunder av första låten på högtalaren. Ställ TV:n så att facit hörs tydligt och musiken under det.</p>}
            {check && (
              <ul className="soundcheck-result" aria-live="polite">
                <li className={check.spotify.ok ? 'ok' : 'nok'}>{check.spotify.ok ? '✅' : '❌'} <strong>Högtalaren:</strong> {check.spotify.text}</li>
                <li className={check.tv.ok ? 'ok' : 'nok'}>{check.tv.ok ? '✅' : '❌'} <strong>TV:n:</strong> {check.tv.text}</li>
              </ul>
            )}
          </div>
          {view.teams.length > 0 && <button className="btn btn-quiet" onClick={startRoundOne}>Hoppa över presentationen – starta runda 1</button>}
        </section>
      )}

      {item && !awarding && view.phase !== 'lobby' && view.phase !== 'finished' && (
        <section className="panel facit">
          <p className="muted">{view.roundTitle}</p>
          {view.thread?.step ? <>
            <p className="muted">Den röda tråden</p>
            <p className="facit-title-host">{view.threadKey?.answer}</p>
          </> : view.roundType === 'film' ? <>
            {item.image && <img className="host-still" src={item.image} alt="Bilden från filmen" />}
            <p className="facit-song">{item.title}</p>
          </> : view.roundType === 'journey' ? <>
            <p className="facit-song">{item.title}</p>
            <ol className="clue-lines clue-lines-host">
              {(item.steps ?? []).map((st, i) => {
                const step = view.phase === 'roundIntro' || view.phase === 'revealed' ? -1 : view.clueStep ?? 0;
                return (
                  <li key={i} className={i === step ? 'clue-now' : i < step || view.phase === 'revealed' ? 'clue-shown' : ''} aria-current={i === step ? 'step' : undefined}>
                    {st.clue}{st.song ? <span className="muted"> · {st.song}</span> : null}
                  </li>
                );
              })}
            </ol>
          </> : view.roundType === 'final' ? <>
            <p className="muted">Kategori: <strong>{view.category}</strong></p>
          </> : view.roundType === 'sack' ? null /* frågan och säckens värde står i säckpanelen nedan */
          : view.roundType === 'nearYear' || view.roundType === 'timeline' ? <>
            <p className="facit-year">{item.year}</p>
            <p className="facit-song">{item.artist} – {item.title}</p>
          </> : <>
            <p className="facit-title-host">{item.title}</p>
            <p className="facit-song">{item.artist} <span className="muted">({item.year})</span></p>
            {(view.roundType === 'snippet' || view.roundType === 'thread') && item.accept?.length ? <p className="muted">Godkänns också: {item.accept.join(', ')}</p> : null}
            {view.roundType === 'snippet' && view.phase === 'playing' && <p className="muted">Spela igen spelar klippet för steg {(view.clueStep ?? 0) + 1} ({secs(view.snippetSteps?.[view.clueStep ?? 0] ?? 0)}).</p>}
            {view.threadKey && <p className="muted">🧶 Röda tråden: <strong>{view.threadKey.answer}</strong></p>}
            {view.roundType === 'lyrics' && item.pauseMs !== undefined && <p className="muted">Pausar vid {Math.round(item.pauseMs / 1000)} s</p>}
          </>}
          {item.questions && view.roundType !== 'film' && view.roundType !== 'thread' && (
            <ul className="facit-qs">{item.questions.map(q => <li key={q.id}>{q.text} <strong>{q.answer}</strong> <span className="muted">{pointsLabel(view, q.points)}</span></li>)}</ul>
          )}
          {!view.intermission && <div className="row">
            {!view.thread?.step && item.video && !view.video && !view.intermission && (view.roundType === 'journey' ? ['revealed'] : ['roundIntro', 'playing', 'revealed']).includes(view.phase) && (
              <button className="btn btn-quiet" onClick={() => act({ type: 'showVideo' })}>Visa video</button>
            )}
            {view.video && <button className="btn" onClick={() => act({ type: 'closeVideo' })}>Stäng video</button>}
          </div>}
          {view.phase === 'answering' && <p className="countdown-small">{secondsLeft} s kvar</p>}
        </section>
      )}

      {!view.intermission && ((view.phase === 'playing' && view.roundType !== 'intro' && !((view.roundType === 'journey' || view.roundType === 'snippet') && onLastClue(view))) || view.phase === 'answering') && (
        <div className="row host-secondary">
          {view.phase === 'playing' && view.roundType !== 'final' && !view.answersOpened && !view.thread?.step && (
            <button className={`btn btn-quiet${confirmSkip ? ' btn-wrong' : ''}`} onClick={() => {
              // Resan och steg-intro: att hoppa över ledtrådar kan kosta ett lag chansen, så det kräver två tryck.
              if (skipLabel(view) && !confirmSkip) { setConfirmSkip(true); return; }
              setConfirmSkip(false); void act({ type: 'reveal' });
            }}>{confirmSkip ? skipLabel(view) : 'Visa facit direkt'}</button>
          )}
          {/* Film och låttext: där är det huvudknappen som stänger svaren. */}
          {view.phase === 'answering' && !view.thread?.step && !answersFirst(view.roundType) && view.roundType !== 'questions' && view.roundType !== 'nearYear' && view.roundType !== 'timeline' && (
            // Samma dubbeltryck som huvudknappen när lag inte är klara (K10).
            <button className={`btn btn-quiet${confirmClose ? ' btn-wrong' : ''}`} onClick={() => {
              if (stillWaiting(view).length > 0 && !confirmClose) { setConfirmClose(true); return; }
              setConfirmClose(false); void act({ type: 'closeAnswers' });
            }}>{confirmClose ? earlyCloseLabel(view) : 'Stäng svaren'}</button>
          )}
        </div>
      )}

      {!view.intermission && <HostJudge view={view} act={act} />}

      <section className="panel">
        <h2>Lag</h2>
        {sorted.length === 0 && <p className="muted">Inga lag har gått med än.</p>}
        <GrinchNote view={view} />
        <ul className="team-list">
          {sorted.map(t => (
            <li key={t.id}>
              <TeamDot team={t} />
              <span className="team-main">
                <span className="team-name">{t.name}{view.nextJokers.includes(t.id) ? ' 🃏 nästa' : view.jokers.includes(t.id) && !view.final ? ' 🃏' : ''}{grinchMark(view, t.id)}</span>
                <span className="team-answer">{teamAnswerText(view, t.id)}{view.final && !awarding && view.phase !== 'revealed' && view.phase !== 'finished' ? (view.wagers[t.id] === undefined ? ' har inte satsat' : ` satsar ${view.wagers[t.id]}`) : ''}</span>
              </span>
              {view.phase === 'revealed' && netLine(itemNet(view.reveal?.grinch, t.id, view.awards[t.id] ?? 0)) ? <span className="award">{netLine(itemNet(view.reveal?.grinch, t.id, view.awards[t.id] ?? 0))}</span> : null}
              <span className="team-score">{fmtPts(t.score, false)}</span>
              <button className="btn-mini" aria-label={`Ta bort en poäng från ${t.name}`} onClick={() => act({ type: 'adjustScore', teamId: t.id, delta: -1 })}>−</button>
              <button className="btn-mini" aria-label={`Ge ${t.name} en poäng`} onClick={() => act({ type: 'adjustScore', teamId: t.id, delta: 1 })}>+</button>
            </li>
          ))}
        </ul>
      </section>

      {view.phase === 'finished' && <section className="panel"><h2>Quizet är slut</h2><p>Vinnare: {winnersText(view.standings?.teams ?? []) || '–'}</p></section>}
      {view.phase === 'finished' && view.roundTimes && <RoundTimes times={view.roundTimes} />}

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
          <GrinchScriptBox view={view} />
          {phoneSwapSay(view) && <div className="host-script"><p className="host-script-say"><span>Säg:</span> ”{phoneSwapSay(view)}”</p></div>}
          <div className="sticky-row">
            <p className="muted">{view.grinchWaiting ? 'Paus – när ställningen är klar på TV:n släpper du in Grinchen.'
              : view.grinch?.shows === 1 ? 'Grinchens regler står på TV:n tills du trycker Fortsätt.' : 'Paus – ställningen visas på TV:n.'}</p>
            {view.canUndo && <button className="btn btn-quiet" onClick={() => act({ type: 'undo' })}>Ångra</button>}
            {view.grinchWaiting && <button className="btn btn-quiet" onClick={() => act({ type: 'endIntermission' })}>Fortsätt utan entré</button>}
          </div>
          {music}
          {view.grinchWaiting
            ? <button className="btn btn-big btn-grinch" onClick={() => act({ type: 'revealGrinch' })}>Släpp in Grinchen 😈</button>
            : <button className="btn btn-big" onClick={() => act({ type: 'endIntermission' })}>Fortsätt</button>}
        </div>
      ) : (
        <div className="sticky-action">
          {/* Rundintrot: reglerna att säga högt – den som inte läser TV:n förstår ändå. */}
          {view.say && !awarding && <div className="host-script"><p className="host-script-say"><span>Säg:</span> ”{view.say}”</p></div>}
          {(view.canUndo || canPause) && (
            <div className="sticky-row">
              {view.canUndo && <button className="btn btn-quiet" onClick={() => act({ type: 'undo' })}>Ångra</button>}
              {canPause && <button className="btn btn-quiet" onClick={() => act({ type: 'startIntermission' })}>Paus – visa ställningen</button>}
            </div>
          )}
          {view.present && <PresentButtons teams={view.teams} show={view.present.show} locked={presentGuard} onShow={show => act({ type: 'present', show })} onSkip={startRoundOne} />}
          {view.prizes && <PrizeButtons teams={view.teams} show={view.prizes.show} locked={presentGuard} onShow={show => act({ type: 'prizes', show })} />}
          {music}
          {step && (() => {
            // Har Hoppa över ställt frågan om ljudkollen, så startar nästa tryck här runda 1.
            const starts = step.action.type === 'startRound' || (view.phase === 'lobby' && confirmEarly && unchecked);
            // Finalen: Visa frågan låser insatserna – med ett lag som inte satsat kräver den två tryck.
            const unwagered = step.action.type === 'play' && notWagered(view).length > 0;
            const early = stillWaiting(view).length > 0 || unwagered;
            const asking = (early || (starts && unchecked)) && confirmEarly;
            return (
              <button className={`btn btn-big${asking ? ' btn-wrong' : step.quiet ? ' btn-quiet' : ''}`} disabled={step.disabled || facitGuard || presentGuard || (starts && unchecked && answerGuard)}
                onClick={() => { if (starts) { startRoundOne(); return; } if (early && !confirmEarly) { setConfirmEarly(true); return; } setConfirmEarly(false); void act(step.action); }}>
                {asking ? (starts ? 'Ljudkollen är inte godkänd – tryck igen för att starta ändå' : unwagered ? notWageredLabel(view) : earlyCloseLabel(view)) : step.label}
              </button>
            );
          })()}
          {view.phase === 'buzzed' && view.buzzTeamId && (
            // En rad med lika stora knappar, Fel till vänster: tummen har tryckt "Nästa" längst ner hela kvällen,
            // så där ska det inte plötsligt ligga en stor Fel-knapp.
            <div className="judge-sticky">
              <button className="btn btn-big btn-wrong" onClick={() => act({ type: 'judgeBuzz', correct: false })}>Fel</button>
              <button className="btn btn-big btn-right" onClick={() => act({ type: 'judgeBuzz', correct: true })}>Rätt titel</button>
              {(view.introPoints?.artistBonus ?? 0) > 0 && (
                <button className="btn btn-big btn-right" onClick={() => act({ type: 'judgeBuzz', correct: true, artist: true })}>Titel + artist</button>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}

const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.round(secs % 60)).padStart(2, '0')}`;

/** Efter quizet: hur lång tid varje runda tog (utan pauser), bredvid editorns uppskattning – för att kalibrera balansen. */
function RoundTimes({ times }: { times: NonNullable<HostView['roundTimes']> }) {
  const played = times.reduce((t, r) => t + (r.seconds ?? 0), 0);
  return (
    <section className="panel balance" aria-label="Rundornas tid">
      <h2>Så lång tid tog rundorna</h2>
      <table>
        <thead><tr><th>Runda</th><th>Tog</th><th>Uppskattat</th></tr></thead>
        <tbody>
          {times.map((r, i) => (
            <tr key={i}><td>{i + 1}. {r.title}</td><td>{r.seconds === undefined ? '–' : clock(r.seconds)}</td><td>{clock(r.estimate)}</td></tr>
          ))}
        </tbody>
      </table>
      <p className="muted">Sammanlagt {clock(played)} utan pauser. Tiderna räknas från att rundan startar tills nästa runda börjar.</p>
    </section>
  );
}
