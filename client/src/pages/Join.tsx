import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { MASCOTS, mascotEmoji, MOTTO_MAX, type TeamView } from '@julquiz/shared';
import { call, useConnected, useOnConnect, useView } from '../socket';
import { colorHex, TEAM_COLORS, useSecondsLeft } from '../shared-ui';
import { useCountdownCues } from '../countdown';
import { SongPhone, useSongIntro } from '../rounds/choices';
import { ruleText, TeamFinalReveal, TeamReveal, TeamRound } from '../rounds/TeamRound';
import { ThreadPhone } from '../rounds/Thread';
import { guessLine } from '../timeline';
import { waitText } from '../waitText';
import { boardDelay, grinchBeat } from '../rounds/GrinchHeist';
import { GrinchBar, GrinchPauseNote, facitWait, rollFor, omenFor } from '../rounds/Grinch';
import { fmtPts, LABEL, POWERUP_INTRO, PowerupHand, PowerupRest, PowerupStatus, WagerForm } from '../rounds/Powerups';
import { CardFace } from '../components/CardFace';
import { roomCodeError, roomCodeInput } from '../roomCode';
import { taskText } from '../taskText';
import { alreadyDecided, sfxCues } from '../sfx';
import { HOLD_MARGIN_MS, isOurTurn, useBuzzOn, usePresentationStep } from '../gala';
import { Stomp, stompText } from '../components/BuildUp';
import { PrizePhone } from '../components/PrizePhone';
import { givingPrizes } from '../prizes';
import { useWakeLock } from '../wakeLock';

interface Saved { token: string; name: string; color: string; mascot?: string; motto?: string }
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
  const [mascot, setMascot] = useState<string>(saved?.mascot ?? MASCOTS[0].id);
  const [motto, setMotto] = useState(saved?.motto ?? '');
  const [error, setError] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [joining, setJoining] = useState(false);
  // Lagen som redan är med, så att tagna färger kan visas innan man går med.
  const [peek, setPeek] = useState<{ title: string; teams: { name: string; color: string; mascot?: string }[]; full: boolean }>();
  useEffect(() => {
    if (!code || saved) return;
    call<{ title: string; teams: { name: string; color: string; mascot?: string }[]; full: boolean }>('room:peek', { code }).then(p => {
      setPeek(p);
      const taken = new Set(p.teams.map(t => t.color));
      setColor(c => (taken.has(c) ? TEAM_COLORS.find(x => !taken.has(x.id))?.id ?? c : c));
      // En slumpad ledig maskot, så att lagen inte alla börjar på tomten.
      const pets = new Set(p.teams.map(t => t.mascot));
      const free = MASCOTS.filter(m => !pets.has(m.id));
      if (free.length) setMascot(free[Math.floor(Math.random() * free.length)].id);
    }).catch(e => setError((e as Error).message));
  }, [code, saved]);

  const join = useCallback(async (n: string, c: string, token?: string, pet?: string, cry?: string) => {
    setJoining(true);
    try {
      const r = await call<{ token: string }>('team:join', { code, name: n, color: c, token, mascot: pet, motto: cry });
      const s: Saved = { token: r.token, name: n, color: c, ...(pet ? { mascot: pet } : {}), ...(cry ? { motto: cry } : {}) };
      localStorage.setItem(key(code), JSON.stringify(s));
      setSaved(s); setError('');
    } catch (e) { setError((e as Error).message); } finally { setJoining(false); }
  }, [code]);

  useOnConnect(() => { const s = loadSaved(code); if (code && s) void join(s.name, s.color, s.token, s.mascot, s.motto); }, [code]);

  // Facit väntar medan TV:n trummar (samma regel som TV:ns ljud: bara framåt, inte efter en redan dömd buzz).
  const prevView = useRef<TeamView>(undefined);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // TV:n har visat facit men Grinchen har inte varit framme på tavlan än: mobilen visar bara det laget själva fick.
  const [grinchAway, setGrinchAway] = useState(false);
  const [robbed, setRobbed] = useState(false);
  const grinchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Layout-effekt: väntan slås på innan webbläsaren ritar, så att facit inte blinkar fram först.
  useLayoutEffect(() => {
    if (!view) return;
    const prev = prevView.current;
    prevView.current = view;
    if (view.phase !== 'revealed') {
      clearTimeout(holdTimer.current); clearTimeout(grinchTimer.current);
      setHolding(false); setGrinchAway(false); setRobbed(false);
      return;
    }
    // Gäller även med minskad rörelse: det är bara en text som byts, och TV:n trummar ändå.
    const cues = prev ? sfxCues(prev, view) : [];
    const wait = facitWait(cues, view, rollFor(view.roundType), alreadyDecided(prev, view) ? undefined : omenFor(view));
    const beat = cues.includes('tada') || cues.includes('nobody') ? grinchBeat(view) : undefined;
    if (beat) {
      // Offret får veta det när armen rycker på TV:n, alla andra när poängen har landat.
      const g = view.reveal?.grinch;
      const victim = g?.targetId === view.me.id;
      setGrinchAway(true);
      clearTimeout(grinchTimer.current);
      grinchTimer.current = setTimeout(() => {
        setGrinchAway(false);
        if (!victim || !g?.stolen) return;
        setRobbed(true);
        try { navigator.vibrate?.([60, 40, 350]); } catch { /* inte alla webbläsare */ }
      }, wait.roll + wait.unveil + (victim ? beat.taken : beat.done) + HOLD_MARGIN_MS);
    }
    // Poängen på TV:n kommer en stund efter facit i några rundor. Mobilen får inte berätta först.
    const shown = wait.roll + wait.unveil + (cues.includes('tada') || cues.includes('nobody') ? boardDelay(view.roundType) : 0);
    if (shown === 0) return;
    // Timern ligger utanför effektens städning: andra uppdateringar under väntan får inte stoppa den.
    setHolding(true);
    clearTimeout(holdTimer.current);
    holdTimer.current = setTimeout(() => setHolding(false), shown + HOLD_MARGIN_MS);
  }, [view]);
  useEffect(() => () => { clearTimeout(holdTimer.current); clearTimeout(grinchTimer.current); }, []);

  const secondsLeft = useSecondsLeft(view?.phase === 'answering' ? view.answersClosesAt : undefined);
  const cueActive = !!view?.me && view.phase === 'answering' && !view.answeredTeamIds.includes(view.me.id);
  const songIntro = useSongIntro(view);
  const pulse = useCountdownCues(secondsLeft, cueActive);
  // Mobilen ska inte somna mitt i quizet: då hinner laget inte buzza.
  useWakeLock(!!saved && view?.phase !== 'finished');

  if (!code) {
    return (
      <main className="page narrow">
        <h1 className="logo">Julquiz</h1>
        <form className="panel" onSubmit={e => { e.preventDefault(); const problem = roomCodeError(codeInput); if (problem) setError(problem); else nav(`/join/${codeInput}`); }}>
          <label className="field"><span>Rumskod</span>
            <input className="code-input" value={codeInput} onChange={e => { setCodeInput(roomCodeInput(e.target.value)); setError(''); }} autoFocus />
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-big">Gå med</button>
        </form>
      </main>
    );
  }

  if (!saved || !view) {
    return (
      <main className="page narrow team-join">
        <h1 className="logo">{peek?.title ?? 'Julquiz'}</h1>
        <p className="muted">Rum <span className="room-code">{code}</span>{peek?.teams.length ? ` · Med: ${peek.teams.map(t => t.name).join(', ')}` : ''}</p>
        {peek?.full && !saved && <p className="error">Quizet har redan 5 lag. Är ni ett av dem? Skriv ert lagnamn exakt som förut.</p>}
        <form className="panel" onSubmit={e => { e.preventDefault(); if (name.trim()) void join(name.trim(), color, saved?.token, mascot, motto.trim()); }}>
          <label className="field"><span>Lagnamn</span>
            <input value={name} onChange={e => setName(e.target.value.slice(0, 24))} maxLength={24} autoFocus />
          </label>
          <fieldset className="colors">
            <legend>Lagfärg</legend>
            {TEAM_COLORS.map(c => {
              const takenBy = peek?.teams.find(t => t.color === c.id)?.name;
              return (
                <label key={c.id} className={`swatch${color === c.id ? ' picked' : ''}${takenBy ? ' taken' : ''}`} style={{ background: c.hex }}>
                  <input type="radio" name="color" value={c.id} checked={color === c.id} disabled={!!takenBy} onChange={() => setColor(c.id)} />
                  <span>{takenBy ? 'Tagen' : c.name}</span>
                </label>
              );
            })}
          </fieldset>
          <fieldset className="mascots">
            <legend>Lagmaskot</legend>
            {MASCOTS.map(m => {
              const takenBy = peek?.teams.find(t => t.mascot === m.id)?.name;
              return (
                <label key={m.id} className={`mascot${mascot === m.id ? ' picked' : ''}${takenBy ? ' taken' : ''}`} title={takenBy ? `${m.name} – tagen av ${takenBy}` : m.name}>
                  <input type="radio" name="mascot" value={m.id} checked={mascot === m.id} disabled={!!takenBy} onChange={() => setMascot(m.id)} aria-label={takenBy ? `${m.name} (tagen)` : m.name} />
                  <span aria-hidden>{m.emoji}</span>
                </label>
              );
            })}
          </fieldset>
          <label className="field"><span>Stridsrop (valfritt)</span>
            <input value={motto} onChange={e => setMotto(e.target.value.slice(0, MOTTO_MAX))} maxLength={MOTTO_MAX} placeholder="Vi kör tills granen faller!" />
            <small className="muted">Visas på TV:n när lagen presenteras – och om ni vinner.</small>
          </label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn btn-big" disabled={!name.trim() || joining}>{joining ? 'Går med…' : 'Gå med i quizet'}</button>
        </form>
      </main>
    );
  }

  const me = view.me;
  const act = (action: Record<string, unknown>) => call('team:action', { code, token: saved.token, action });
  // Röda trådens sista steg: hela skärmen handlar om tråden, inte om sista låten.
  const threadStep = !!view.thread?.step;
  // Valet i Tomtens säck får vara ensamt på skärmen.
  const showCards = !threadStep && !(view.sack?.[me.id]?.canChoose && !view.sack[me.id]!.chose);
  const active = threadStep ? null : songIntro ? <SongPhone view={view} big /> : TeamRound({ view, act, secondsLeft });
  return (
    <main className={`page team${pulse ? ' countdown-pulse' : ''}${robbed ? ' team-robbed' : ''}`} style={{ ['--team' as string]: colorHex(me.color) }}>
      <header className="team-bar">
        <span className="team-name">{me.mascot && <span className="team-mascot" aria-hidden>{mascotEmoji(me.mascot)} </span>}{me.name}</span>
        {!connected && <span className="badge badge-warn">Återansluter…</span>}
      </header>

      {view.intermission ? <Intermission view={view} /> : view.video ? <Wait title="Titta på TV:n" text="En video spelas." /> : <>
      <PowerupStatus view={view} />
      {showCards && <PowerupHand view={view} act={act} />}
      {view.phase === 'lobby' && <Lobby view={view} />}
      {givingPrizes(view) ? <PrizePhone view={view} prizes={givingPrizes(view)!} /> : <>
        {view.phase === 'roundIntro' && <RoundIntro view={view} />}
        <WagerForm view={view} act={act} />
      </>}
      {view.phase === 'revealed' && view.roundType === 'final' ? <TeamFinalReveal view={view} />
        : view.phase === 'revealed' && view.reveal && (holding ? <Wait title="Och svaret är…" text="Titta på TV:n!" /> : <TeamReveal view={grinchAway ? { ...view, reveal: { ...view.reveal, grinch: undefined } } : view} act={act} waiting={grinchAway} />)}
      {!threadStep && (active ?? ((view.phase === 'playing' || view.phase === 'buzzed' || view.phase === 'answering') && (
        <Listening view={view} />
      )))}
      {view.thread && view.phase !== 'roundIntro' && <ThreadPhone key={`trad-${view.roundNo}`} view={view} act={act} secondsLeft={secondsLeft} holding={holding} />}
      {view.roundType === 'timeline' && view.phase === 'playing' && (
        <section className="answer"><p className="muted">Slingan just nu</p><p className="slots-now">{guessLine(view).join(' · ')}</p></section>
      )}
      {!threadStep && <>
        <GrinchBar view={view} act={act} waiting={holding || grinchAway} />
        {showCards && <PowerupRest view={view} />}
      </>}
      {view.phase === 'finished' && <FinalStandings view={view} />}
      </>}
    </main>
  );
}

/** Lagpresentationen. turn: sant från att TV:n har visat laget tills quizmastern går vidare. stomp: ropet före quizmasterns entré. Mobilen surrar till när de börjar. */
function usePresentation(view: TeamView): { turn: boolean; stomp?: string } {
  const step = usePresentationStep(view.present, view.teams.map(t => t.id), HOLD_MARGIN_MS);
  const turn = isOurTurn(step, view.teams, view.me.id);
  const stomp = stompText(step);
  useBuzzOn(turn || stomp !== undefined);
  return { turn, stomp };
}

/** Lobbyn: vem som är med och vad power-upsen gör. */
function Lobby({ view }: { view: TeamView }) {
  const left = view.powerups[view.me.id];
  const cards = POWERUP_INTRO.filter(([kind]) => (left?.[kind] ?? 0) > 0);
  const { turn, stomp } = usePresentation(view);
  if (stomp !== undefined) return <Stomp team={view.me} text={stomp} />;
  if (turn) {
    return (
      <section className="wait our-turn" role="status" style={{ ['--team' as string]: colorHex(view.me.color) }}>
        <h2>Nu är det er tur – {view.me.motto ? 'ropa' : 'jubla'}!</h2>
        {view.me.motto && <p className="our-turn-motto">”{view.me.motto}”</p>}
      </section>
    );
  }
  return (
    <section className="wait">
      <h2>Ni är med!</h2>
      <p>Quizet börjar snart. Titta på TV:n – där står vad ni ska göra i varje runda.</p>
      {cards.length > 0 && (
        <div className="panel lobby-powerups">
          <p className="answer-head">Era kort</p>
          <ul>
            {cards.map(([kind, text]) => (
              <li key={kind}><CardFace kind={kind} /><span><strong>{LABEL[kind]}{left![kind] > 1 ? ` ×${left![kind]}` : ''}</strong> {text}</span></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

/** Rundans presentation i mobilen: namn, vad man gör och poängen. */
function RoundIntro({ view }: { view: TeamView }) {
  const [rule, scoring] = ruleText(view).split('\n');
  // Finalen: insatsformuläret står under och har en tidsgräns. Introt hålls kort, så att knappen "Satsa" syns
  // utan att man behöver scrolla. Reglerna (minsta insats, vinna/förlora) visar formuläret själv.
  if (view.final) {
    return (
      <section className="wait wait-final">
        <h2>{view.roundTitle}</h2>
        {view.category && <p className="final-category">Kategori: <strong>{view.category}</strong></p>}
        <p>{rule}</p>
      </section>
    );
  }
  return (
    <section className="wait">
      <p className="muted">{view.final ? 'Finalen' : `Runda ${view.roundNo} av ${view.roundCount}`}</p>
      <h2>{view.roundTitle}</h2>
      {view.category && <p className="final-category">Kategori: <strong>{view.category}</strong></p>}
      <p>{rule}</p>
      {scoring && <ul className="rule-points rule-points-phone">{scoring.split(' · ').map(p => <li key={p}>{p}</li>)}</ul>}
    </section>
  );
}

/** Medan låten spelar: var vi är, vad man ska lyssna efter och (följdfrågor) frågorna. */
function Listening({ view }: { view: TeamView }) {
  const w = waitText(view);
  const task = view.phase === 'answering' ? '' : taskText(view);
  return (
    <section className="wait">
      <h2>{w.title}</h2>
      {task && <p className="task-phone">{task}</p>}
      <p>{w.text}</p>
    </section>
  );
}

function Intermission({ view }: { view: TeamView }) {
  const mine = view.standings?.teams.find(t => t.id === view.me.id);
  return (
    <section className="wait">
      <h2>Paus – titta på TV:n</h2>
      {mine && <p>Ni ligger på plats {mine.place} med {fmtPts(mine.score, false)} poäng.</p>}
      <GrinchPauseNote view={view} />
    </section>
  );
}

function FinalStandings({ view }: { view: TeamView }) {
  // Före prispallen: bara det som TV:n redan har visat om det egna laget.
  if (view.ending && view.ending.stage !== 'podium') {
    const { stage, teams = [] } = view.ending;
    const mine = teams.find(t => t.id === view.me.id);
    if (mine && stage === 'winner') return <section className="wait"><p className="right-burst" aria-hidden>🏆</p><h2>Ni vann!</h2><p>{fmtPts(mine.score, false)} poäng. Grattis!</p></section>;
    if (mine) return <section className="wait"><h2>Ni kom på plats {mine.place}</h2><p>{fmtPts(mine.score, false)} poäng. Bra kämpat!</p></section>;
    const own = view.myResult;
    if (own) return <section className="wait"><h2>Ni kom på plats {own.place}</h2><p>{fmtPts(own.score, false)} poäng. Bra kämpat!</p></section>;
    return <Wait title="Nu avgörs det!" text="Titta på TV:n – lagen visas ett i taget." />;
  }
  return (
    <section className="wait">
      <h2>Quizet är slut</h2>
      <ol className="final-list">
        {(view.standings?.teams ?? []).map(t => (
          <li key={t.id} className={t.id === view.me.id ? 'mine' : ''}>
            <span>{t.place}. {t.name}{t.id === view.me.id && <span className="me-tag">Ni</span>}</span> <strong>{fmtPts(t.score, false)}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Wait({ title, text }: { title: string; text: string }) {
  return <section className="wait"><h2>{title}</h2><p>{text}</p></section>;
}
