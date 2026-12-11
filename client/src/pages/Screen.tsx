import { useParams } from 'react-router-dom';
import type { PublicView } from '@julquiz/shared';
import { call, socket, useOnConnect, useView } from '../socket';
import { colorHex, Qr, reducedMotion, TeamDot, teamLabel, useJoinBase, useSecondsLeft } from '../shared-ui';
import { Answered, FinalReveal, Rights, ScreenPlaying, ScreenReveal, WrongBuzzFlash } from '../rounds/ScreenRound';
import { RULE_TEXT } from '../rounds/TeamRound';
import { ScreenEffect } from '../rounds/Powerups';
import { GrinchAway, GrinchEntrance, GrinchOmen, GrinchPeek, GrinchResult, GrinchSteal, GrinchTraces, omenHoldMs, useGrinchOmen } from '../rounds/Grinch';
import { Standings } from '../components/Standings';
import { YearLine } from '../components/YearLine';
import { YouTubeOverlay } from '../components/YouTubeOverlay';
import { Festive, Garland } from '../components/Festive';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AFTER_DRUMROLL, createSfx, holdCancelled, sfxCues, standingsStart, tickCue } from '../sfx';
import { itemLabel, jokerHint, taskText, yearWinLabel } from '../taskText';
import { festive } from '../festive';
import { TeamPresentation } from '../components/TeamPresentation';

/** Så länge trumvirveln får spela innan facit vänds fram. */
const HOLD_MS = 1500;
const IN_PLAY = new Set(['playing', 'buzzed', 'answering', 'revealed']);

/**
 * Studioskyltens rad överst: rundan, var i rundan vi är och nedräkningen.
 * Nedräkningen sitter alltid här och alltid med "s". En ensam siffra mitt på skärmen kunde läsas som en ledtråd,
 * till exempel i Närmast året.
 */
function StageHead({ view, secondsLeft }: { view: PublicView; secondsLeft?: number }) {
  return (
    <header className="stage-head">
      {/* Finalen heter oftast "Finalen": då räcker rubriken, utan "FINAL" framför. */}
      <span className="stage-round">{view.final ? (/^final/i.test(view.roundTitle ?? '') ? '' : 'FINAL') : `Runda ${view.roundNo} av ${view.roundCount}`}<b>{view.roundTitle}</b></span>
      {/* Grinchen i rubrikraden: där täcker den aldrig frågor, ledtrådar eller facitlistor. */}
      <GrinchPeek view={view} inHead />
      <span className="stage-right">
        {view.phase === 'answering' && secondsLeft !== undefined && <span className={`stage-clock${secondsLeft <= 5 ? ' clock-hot' : ''}`} role="timer" aria-label={`${secondsLeft} sekunder kvar`}>⏱ {secondsLeft} s</span>}
        {view.roundType !== 'final' && <span className="stage-item">{itemLabel(view)}</span>}
      </span>
    </header>
  );
}

/** Rundans presentation: namnet, vad man gör och hur man får poäng. */
function RoundIntro({ view }: { view: PublicView }) {
  const jokers = !view.final && view.teams.some(t => (view.powerups[t.id]?.joker ?? 0) > 0);
  return (
    <div className="screen-center round-intro">
      <p className="screen-kicker">{view.final ? 'Dags för finalen!' : `Runda ${view.roundNo} av ${view.roundCount}`}</p>
      <div className="marquee"><h1 className="logo logo-huge">{view.roundTitle}</h1></div>
      <div className="rule-card">
        {view.category && <p className="final-category-huge">{view.category}</p>}
        <p className="rule-main">{RULE_TEXT[view.roundType]}</p>
        {view.scoring && <ul className="rule-points">{view.scoring.split(' · ').map(p => <li key={p}>{p}</li>)}</ul>}
        {view.roundType === 'timeline' && view.startYear && <p className="rule-extra">Alla börjar med <strong>{view.startYear}</strong>.</p>}
      </div>
      {view.final ? <><ScoreLine view={view} /><p className="screen-sub">{view.wageredTeamIds.length} av {view.teams.length} lag har satsat</p></> : jokers && <p className="joker-hint">{jokerHint(view, Math.max(...view.teams.map(t => view.powerups[t.id]?.joker ?? 0)))}</p>}
    </div>
  );
}

/** Finalen: ställningen inför insatserna, så att alla vet vad de spelar om. Lag som har satsat får en bock. */
function ScoreLine({ view }: { view: PublicView }) {
  const teams = [...view.teams].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'sv'));
  return (
    <ol className="final-board final-board-row">
      {teams.map(t => <li key={t.id} className={view.wageredTeamIds.includes(t.id) ? 'fb-wagered' : ''} style={{ ['--team' as string]: colorHex(t.color) }}><span className="fb-name">{t.name}</span> <strong className="fb-score">{t.score}</strong></li>)}
    </ol>
  );
}

/** Finalen: vilka lag som har satsat (aldrig hur mycket). */
function Wagered({ view }: { view: PublicView }) {
  return (
    <>
      <Answered view={view} ids={view.wageredTeamIds} />
      <p className="screen-sub">{view.wageredTeamIds.length} av {view.teams.length} lag har satsat</p>
    </>
  );
}

/**
 * Scenen på TV:n. TV:n scrollar aldrig, så en bild som inte ryms (låg upplösning, långa ledtrådar, många lag)
 * krymps med CSS zoom tills den gör det. Mäts om vid varje uppdatering och när storleken ändras (t.ex. en bild laddas).
 */
function Stage({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const fit = () => {
    const b = box.current;
    const kid = b?.firstElementChild as HTMLElement | null;
    if (!b || !kid) return;
    kid.style.zoom = '';
    const zw = Math.min(1, b.clientWidth / Math.max(1, kid.scrollWidth));
    const z = Math.min(zw, b.clientHeight / Math.max(1, kid.offsetHeight));
    if (z >= 0.98) return;
    let ok = Math.max(0.5, Math.floor(z * 100) / 100);
    kid.style.zoom = String(ok);
    // Krympt text får fler tecken per rad och bryts på färre rader, så scenen blir lägre än beräkningen ovan och
    // lämnar tom yta (facit med fem lag stannade på 0,58). Prova större zoom några gånger och behåll den största
    // som ryms. Första gissningen är proportionell mot den tomma ytan, sedan halveras intervallet. Högst fyra försök.
    // Höjden mäts på scenens egen ruta: lådans scrollHeight räknar med poängens studsanimation och sa nej för tidigt.
    const safe = ok;
    const fits = () => kid.getBoundingClientRect().height <= b.clientHeight + 1;
    let hi = zw;
    let next = Math.min(hi, Math.floor(ok * b.clientHeight / Math.max(1, kid.getBoundingClientRect().height) * 100) / 100);
    for (let i = 0; i < 4 && next > ok; i++) {
      kid.style.zoom = String(next);
      if (fits()) ok = next; else hi = next - 0.01;
      next = Math.floor((ok + hi) / 2 * 100) / 100;
    }
    kid.style.zoom = ok >= 0.98 ? '' : String(ok);
    // Skyddsnät för en webbläsare som mäter zoom annorlunda: flyter scenen tydligt över, tillbaka till första värdet.
    if (ok > safe && b.scrollHeight > b.clientHeight * 1.15) kid.style.zoom = String(safe);
  };
  useLayoutEffect(fit);
  useEffect(() => {
    const b = box.current;
    if (!b || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => fit());
    ro.observe(b);
    if (b.firstElementChild) ro.observe(b.firstElementChild);
    b.addEventListener('load', fit, true); // bilder
    return () => { ro.disconnect(); b.removeEventListener('load', fit, true); };
  }, []);
  return <div className="screen-main scene" ref={box}>{children}</div>;
}

export default function Screen() {
  const code = (useParams().code ?? '').toUpperCase();
  const view = useView<PublicView>();
  useOnConnect(() => { void call('screen:watch', { code }).catch(() => {}); }, [code]);
  const secondsLeft = useSecondsLeft(view?.phase === 'answering' ? view.answersClosesAt : undefined);
  const joinBase = useJoinBase();
  // Webbläsaren kräver ett klick innan video med ljud får spelas.
  const [started, setStarted] = useState(false);
  const sfx = useRef(createSfx()).current;
  const prevView = useRef<PublicView>(undefined);
  const prevSec = useRef<number>(undefined);
  const [holding, setHolding] = useState(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [standingsSound, setStandingsSound] = useState(false);
  // Ljudkollen: quizmastern frågar om TV:ns ljud fungerar. Effekten spelas bara när ljudet är upplåst.
  // Facit-ljudet (cymbal och ta-da) är kvällens vanligaste starka ljud, så TV:ns volym ställs efter det.
  useEffect(() => {
    const h = (ack: (r: { started: boolean }) => void) => {
      if (started && view) { sfx.play('cymbal', view.sfx); sfx.play('tada', view.sfx); }
      ack({ started });
    };
    socket.on('soundcheck', h);
    return () => { socket.off('soundcheck', h); };
  }, [started, view?.sfx, sfx]);
  // Grinchens förebud innan den har visat sig första gången.
  // Trumvirveln tystnar mitt i "Och svaret är…" och förebudets ljud tar över; facit kommer när det är klart.
  const { omen, plucked, traces, atReveal, cancel: cancelOmen } = useGrinchOmen(() => {
    if (!started || !prevView.current) return;
    sfx.stop('drumroll');
    sfx.play('omen', prevView.current.sfx);
  });

  // Ljud vid övergångar som TV:n själv ser. Föregående vy uppdateras alltid, så missade ljud spelas aldrig i efterhand.
  // Layout-effekt: "Och svaret är…" måste slås på innan webbläsaren ritar, annars blinkar facit fram först.
  useLayoutEffect(() => {
    if (!view) return;
    const prev = prevView.current;
    prevView.current = view;
    const cues = sfxCues(prev, view);
    // Bara ett nytt facit som TV:n ser hända (inte ett som redan stod där när sidan laddades).
    const omenNow = prev && prev.phase !== 'revealed' && view.phase === 'revealed' ? atReveal(view) : undefined;
    if (standingsStart(prev, view)) {
      // En enda virvel som rullar tills ledaren visas (Standings anropar onStep med last).
      setStandingsSound(true);
      // Loopfilen har bara rullningen: drumroll.mp3 har ett eget slag efter 3 s, som kom före ledaren.
      if (started && !reducedMotion()) sfx.play('drumrollLoop', view.sfx, { loop: true });
    } else if (!view.standings) {
      setStandingsSound(false);
      // Ställningen lämnades innan ledaren visats: virveln får inte loopa vidare.
      if (prev?.standings) sfx.stop('drumrollLoop');
    }
    if (holdCancelled(prev, view) && holdTimer.current) {
      // Facit-väntan avbröts (Ångra eller nästa steg): trumvirveln tystnar och ta-da spelas inte.
      clearTimeout(holdTimer.current);
      holdTimer.current = undefined;
      setHolding(false);
      sfx.stop('drumroll');
      cancelOmen();
    }
    if (!started) return;
    const roll = cues.includes('drumroll');
    // Utan rörelse blir Grinchens första entré en stillbild direkt: då hoppar ljudet också över uppbyggnaden.
    for (const c of cues) if (!roll || !AFTER_DRUMROLL.includes(c)) sfx.play(c === 'grinchLurk' && reducedMotion() ? 'grinch' : c, view.sfx);
    // Trumvirvel före facit, sedan cymbal och jubel (eller trombon om ingen fick poäng).
    // En buzz som redan dömts rätt firas direkt (utan virvel).
    if (roll) {
      if (!reducedMotion()) setHolding(true);
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        holdTimer.current = undefined;
        setHolding(false);
        const cur = prevView.current;
        sfx.stop('drumroll');
        if (cur?.phase !== 'revealed' || cur.video) return;
        sfx.play('cymbal', cur.sfx);
        if (cur.roundType !== 'final') sfx.play(cur.reveal?.winners.length ? 'tada' : 'nobody', cur.sfx);
        if (cur.reveal?.grinch?.heart !== undefined) { const s = cur.sfx; setTimeout(() => sfx.play('heart', s), 1200); }
      }, omenHoldMs(omenNow, HOLD_MS));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);
  useEffect(() => () => clearTimeout(holdTimer.current), []);

  // Tick de sista fem sekunderna, med samma klocka som mobilernas nedräkning.
  useEffect(() => {
    const before = prevSec.current;
    prevSec.current = secondsLeft;
    if (started && view && view.phase === 'answering' && !view.video && tickCue(before, secondsLeft)) sfx.play('tick', view.sfx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsLeft]);

  const gate = !started && (
    <div className="tv-gate">
      {/* autoFocus: på en TV med fjärrkontroll är knappen vald direkt, så OK räcker. */}
      <button className="btn btn-big" autoFocus onClick={() => { sfx.unlock(); setStarted(true); }}>Starta TV-vyn</button>
      <p className="muted">Ett klick behövs för att ljud och videor ska kunna spelas.</p>
    </div>
  );
  const video = started && view?.video && (
    <YouTubeOverlay key={view.video.id} youtubeId={view.video.youtubeId}
      onEnded={error => { void call('screen:videoEnded', { code, videoId: view.video!.id, ...(error !== undefined ? { error } : {}) }).catch(() => {}); }} />
  );

  if (!view) return <main className="screen"><p className="muted">Ansluter till {code}…</p></main>;
  const beams = <div className="beams" aria-hidden />;
  const garland = festive(view).garland && <Garland flicker={omen === 'flicker'} plucked={plucked} plucking={omen === 'hand'} />;
  // Finalen visar sin egen ställning (poängen syns hela rundan); den stora ställningen hör till pausen och slutet.
  if (view.standings && (view.roundType !== 'final' || view.intermission || view.phase === 'finished')) {
    // Virveln startade när ställningen kom; när ledaren visas blir det cymbal och applåd.
    const onStep = started && standingsSound && !view.video ? (_i: number, last: boolean) => {
      if (!last) return;
      sfx.stop('drumrollLoop');
      sfx.play('cymbal', view.sfx);
      sfx.play('applause', view.sfx);
      // Slutställningen: fanfaren när vinnarskärmen kommer (Standings visar den 900 ms efter ledaren).
      if (view.phase === 'finished') { const s = view.sfx; setTimeout(() => sfx.play('fanfare', s), reducedMotion() ? 0 : 900); }
      setStandingsSound(false);
    } : undefined;
    return (
      <main className="screen screen-standings">
        {beams}
        <Festive view={view} />
        {garland}
        <Stage key={`standings-${view.phase}`}><Standings data={view.standings} view={view} onStep={onStep} /></Stage>
        <ScreenEffect view={view} />
        <GrinchAway view={view} />
        <GrinchEntrance view={view} onArrive={() => { if (started && prevView.current) sfx.play('grinch', prevView.current.sfx); }}
          onDismiss={() => { sfx.stop('grinchLurk'); sfx.stop('grinch'); }} />
        {gate}
      </main>
    );
  }
  const hold = holding && view.phase === 'revealed' && (
    <div className="screen-center reveal-hold" role="status">
      <p className="screen-kicker">Och svaret är…</p>
      <div className="drum" aria-hidden />
    </div>
  );
  const special = hold || (view.roundType === 'nearYear' ? (view.phase === 'revealed' && view.reveal ? <div className="screen-center reveal"><YearLine view={view} /></div> : null)
    : view.roundType === 'final' && view.phase === 'revealed' ? <FinalReveal view={view} />
    : view.phase === 'revealed' && view.reveal ? ScreenReveal({ view })
    : ScreenPlaying({ view }));
  const task = taskText(view);
  // Varje ny scen tonar in; en ny ledtråd i samma resmål är inte en ny scen.
  const scene = `${view.phase}-${view.roundNo}-${view.itemNo}-${hold ? 'hold' : ''}-${view.presentAt ?? ''}`;

  return (
    <main className="screen">
      {beams}
      <Festive view={view} />
      {garland}
      {IN_PLAY.has(view.phase) && <StageHead view={view} secondsLeft={secondsLeft} />}
      <Stage key={scene}>
        {view.phase === 'lobby' && view.presentAt !== undefined && (
          <TeamPresentation view={view} onCue={c => { if (started) sfx.play(c, view.sfx); }} />
        )}
        {view.phase === 'lobby' && view.presentAt === undefined && (
          <div className="screen-lobby">
            <div className="marquee"><h1 className="logo logo-huge">{view.quizTitle}</h1></div>
            <div className="join-box">
              <Qr text={`${joinBase}/join/${code}`} size={300} />
              <div>
                <p>Scanna koden eller gå till</p>
                <p className="join-url">{joinBase.replace(/^https?:\/\//, '')}/join</p>
                <p>och skriv</p>
                <p className="room-code room-code-huge">{code}</p>
              </div>
            </div>
            {view.teams.length > 0 ? (
              <ul className="lobby-teams">
                {view.teams.map(t => <li key={t.id} className="tag" style={{ ['--team' as string]: colorHex(t.color) }}>{teamLabel(t)}</li>)}
              </ul>
            ) : <p className="screen-sub">Väntar på lagen… (högst 5 lag)</p>}
          </div>
        )}
        {view.phase === 'roundIntro' && <RoundIntro view={view} />}
        {special}
        {!special && view.phase === 'playing' && view.answersOpened && (
          // Svaren är stängda (fritext, finalen): quizmastern dömer innan facit.
          <div className="screen-center task">
            <p className="screen-kicker">Tiden är ute!</p>
            <h1 className="task-title">Svaren är inne</h1>
            <Answered view={view} />
            <p className="screen-sub">Quizmastern rättar – snart kommer facit.</p>
          </div>
        )}
        {!special && view.phase === 'playing' && !view.answersOpened && (
          <div className="screen-center task">
            <h1 className="task-title">{task}</h1>
            <div className="equalizer" aria-hidden><span /><span /><span /><span /><span /></div>
            {view.final ? <Wagered view={view} />
              : view.roundType === 'lyrics' ? <p className="screen-sub">Ha mobilen redo – ni skriver fortsättningen när musiken tystnar.</p>
              : <p className="task-hint">{view.scoring}</p>}
          </div>
        )}
        {!special && view.phase === 'answering' && (
          <div className="screen-center">
            <p className="task-small">{view.roundType === 'lyrics' ? 'Hur fortsätter texten?' : task}</p>
            {/* Närmast året: poängskalan syns medan lagen svarar (svaren öppnas direkt när låten börjar). */}
            {view.roundType === 'nearYear' && view.scoring && <p className="task-hint">{view.scoring}</p>}
            <Answered view={view} />
            <p className="screen-sub">{view.answeredTeamIds.length} av {view.teams.length} lag {view.roundType === 'lyrics' || view.roundType === 'film' || view.roundType === 'final' ? 'är klara' : 'har svarat'}</p>
          </div>
        )}
        {!special && view.phase === 'revealed' && view.reveal && (
          <div className="screen-center reveal">
            <p className="year-flip">{String(view.reveal.year).split('').map((d, i) => <span key={i} style={{ animationDelay: `${i * 120}ms` }}>{d}</span>)}</p>
            <p className="reveal-song">{view.reveal.artist} – {view.reveal.title}</p>
            <Rights view={view} />
            <ul className="guesses">
              {view.teams
                .filter(t => view.reveal!.answers[t.id] !== undefined)
                .sort((a, b) => Math.abs(view.reveal!.answers[a.id] - view.reveal!.year) - Math.abs(view.reveal!.answers[b.id] - view.reveal!.year))
                .map(t => {
                  const guess = view.reveal!.answers[t.id];
                  const won = view.reveal!.winners.includes(t.id);
                  return (
                    <li key={t.id} className={won ? 'win' : ''}>
                      <TeamDot team={t} /> <span className="guess-name">{t.name}</span> <strong>{guess}</strong>
                      <span className="muted guess-off">{guess === view.reveal!.year ? '' : `${Math.abs(guess - view.reveal!.year)} år fel`}</span>
                      {won ? <em>{yearWinLabel(guess, view.reveal!.year)}</em> : null}
                    </li>
                  );
                })}
            </ul>
          </div>
        )}
      </Stage>
      {!hold && <GrinchResult view={view} />}
      {!IN_PLAY.has(view.phase) && <GrinchPeek view={view} />}
      <WrongBuzzFlash view={view} />
      <GrinchSteal view={view} />
      <GrinchOmen omen={omen} plucked={plucked} />
      <GrinchTraces view={view} traces={traces} />
      <ScreenEffect view={view} />
      {video}
      {gate}
    </main>
  );
}
