import { useParams } from 'react-router-dom';
import type { PublicView } from '@julquiz/shared';
import { call, socket, useOnConnect, useView } from '../socket';
import { colorHex, Qr, reducedMotion, teamLabel, useJoinBase, useSecondsLeft } from '../shared-ui';
import { useSongIntro } from '../rounds/choices';
import { FinalIntro, FinalReveal } from '../components/Final';
import { Answered, ScreenPlaying, ScreenReveal, SongIntro, WrongBuzzFlash } from '../rounds/ScreenRound';
import { ThreadFinal } from '../rounds/Thread';
import { TimelineGuesses } from '../rounds/Timeline';
import { RULE_TEXT } from '../rounds/TeamRound';
import { ScreenEffect } from '../rounds/Powerups';
import { GrinchHeist, GrinchStageContext, HEART_MS, HEIST_MS, grinchBeat, verdictDelay, type GrinchStage } from '../rounds/GrinchHeist';
import { GrinchAway, GrinchEntrance, GrinchHeartScene, GrinchOmen, GrinchSteal, GrinchTraces, GrinchUnveil, facitWait, rollFor, useGrinchOmen } from '../rounds/Grinch';
import { EndingScreen } from '../components/Ending';
import { Standings } from '../components/Standings';
import { YouTubeOverlay } from '../components/YouTubeOverlay';
import { Festive, Garland } from '../components/Festive';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { AFTER_DRUMROLL, alreadyDecided, awaitingWinner, createSfx, duelStart, holdCancelled, sfxCues, someoneScored, standingsStart, tickCue } from '../sfx';
import { itemLabel, jokerHint, taskText } from '../taskText';
import { festive } from '../festive';
import { fitZoom } from '../fitZoom';
import { TeamPresentation } from '../components/TeamPresentation';
import { SCENES } from '../scene';
import { SceneLayer } from '../scene/parts';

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
      <span className="stage-right">
        {view.phase === 'answering' && secondsLeft !== undefined && <span className={`stage-clock${secondsLeft <= 5 ? ' clock-hot' : ''}`} role="timer" aria-label={`${secondsLeft} sekunder kvar`}>⏱ {secondsLeft} s</span>}
        {view.roundType !== 'final' && <span className="stage-item">{view.thread?.step ? 'Bonus' : itemLabel(view)}</span>}
      </span>
    </header>
  );
}

/** Helskärm, så att webbläsarens egna fält inte tar plats. Där det inte går spelar quizet vidare i fönstret. */
function goFullscreen() {
  try { document.documentElement.requestFullscreen?.()?.catch(() => {}); } catch { /* stöds inte */ }
}

/** Rundans presentation: namnet, vad man gör och hur man får poäng. */
function RoundIntro({ view }: { view: PublicView }) {
  const jokers = view.teams.some(t => (view.powerups[t.id]?.joker ?? 0) > 0);
  return (
    <div className="screen-center round-intro">
      <p className="screen-kicker">Runda {view.roundNo} av {view.roundCount}</p>
      <div className="marquee"><h1 className="logo logo-huge">{view.roundTitle}</h1></div>
      <div className="rule-card">
        <p className="rule-main">{RULE_TEXT[view.roundType]}</p>
        {view.scoring && <ul className="rule-points">{view.scoring.split(' · ').map(p => <li key={p}>{p}</li>)}</ul>}
        {view.roundType === 'timeline' && view.startYear && <p className="rule-extra">Första lampan: <strong>{view.startYear}</strong>.</p>}
      </div>
      {jokers && <p className="joker-hint">{jokerHint(view, Math.max(...view.teams.map(t => view.powerups[t.id]?.joker ?? 0)))}</p>}
    </div>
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
  // Det som senast passades in. Screen ritas om ofta (nedräkning, svar som kommer in), och är allt sig likt behövs ingen mätning.
  const last = useRef<{ kid: HTMLElement; size: string; text: string | null }>(undefined);
  const fit = () => {
    const b = box.current;
    const kid = b?.firstElementChild as HTMLElement | null;
    if (!b || !kid) return;
    const size = () => [b.clientWidth, b.clientHeight, kid.offsetHeight, kid.scrollWidth].join();
    if (last.current?.kid === kid && last.current.text === kid.textContent && last.current.size === size()) return;
    kid.style.zoom = '';
    const widthZoom = Math.min(1, b.clientWidth / Math.max(1, kid.scrollWidth));
    // Höjden mäts på scenens egen ruta (lådans scrollHeight räknar med poängens studsanimation), utan intoningens skalning.
    const heightAt = (z: number) => {
      kid.style.zoom = String(z);
      return kid.getBoundingClientRect().height / (new DOMMatrix(getComputedStyle(kid).transform).d || 1);
    };
    const z = fitZoom(b.clientHeight, kid.offsetHeight, widthZoom, heightAt);
    kid.style.zoom = z === 1 ? '' : String(z);
    // Skyddsnät för en webbläsare som mäter zoom annorlunda: flyter scenen tydligt över, krymp i proportion.
    if (z < 1 && b.scrollHeight > b.clientHeight * 1.15) kid.style.zoom = String(Math.max(0.5, Math.floor(z * b.clientHeight / b.scrollHeight * 100) / 100));
    last.current = { kid, size: size(), text: kid.textContent };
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
  const songIntro = useSongIntro(view);
  const secondsLeft = useSecondsLeft(view?.phase === 'answering' && !songIntro ? view.answersClosesAt : undefined);
  const joinBase = useJoinBase();
  // Webbläsaren kräver ett klick innan video med ljud får spelas.
  const [started, setStarted] = useState(false);
  const sfx = useRef(createSfx()).current;
  const prevView = useRef<PublicView>(undefined);
  const prevSec = useRef<number>(undefined);
  const [holding, setHolding] = useState(false);
  // Grinchens helskärm mellan "Och svaret är…" och resultattavlan, när den slog till på låten.
  const [unveil, setUnveil] = useState(false);
  // Grinchens ögonblick ovanpå resultattavlan: armen som rycker poängen, eller hjärtat. Tavlan följer med i stage.
  const [beat, setBeat] = useState<'heist' | 'heart'>();
  const [stage, setStage] = useState<GrinchStage>('after');
  const beatTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const endBeat = () => { beatTimers.current.forEach(clearTimeout); beatTimers.current = []; setBeat(undefined); setStage('after'); };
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
  const { omen, plucked, traces, atReveal, cancel: cancelOmen } = useGrinchOmen(kind => {
    if (!started || !prevView.current) return;
    sfx.stop('drumroll');
    sfx.play(kind === 'flicker' ? 'omenDark' : 'omen', prevView.current.sfx);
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
    // Avslutningen: virveln rullar från sista lagets svar (utan final: från att två lag är kvar) tills quizmastern visar vinnaren (eller ångrar).
    if (duelStart(prev, view)) { if (started) sfx.play('drumrollLoop', view.sfx, { loop: true }); }
    else if (awaitingWinner(prev) && !awaitingWinner(view)) sfx.stop('drumrollLoop');
    if (holdCancelled(prev, view) && holdTimer.current) {
      // Facit-väntan avbröts (Ångra eller nästa steg): trumvirveln tystnar och ta-da spelas inte.
      clearTimeout(holdTimer.current);
      holdTimer.current = undefined;
      setHolding(false);
      setUnveil(false);
      sfx.stop('drumroll');
      cancelOmen();
    }
    if (prev?.phase === 'revealed' && (view.phase !== 'revealed' || view.itemNo !== prev.itemNo || view.roundNo !== prev.roundNo)) endBeat();
    if (!started) return;
    const wait = facitWait(cues, view, rollFor(view.roundType), alreadyDecided(prev, view) ? undefined : omenNow);
    // Utan rörelse hoppas Grinchens helskärm över: raden på resultattavlan säger samma sak.
    if (reducedMotion()) wait.unveil = 0;
    const revealed = cues.includes('tada') || cues.includes('nobody');
    const plan = revealed && !reducedMotion() ? grinchBeat(view) : undefined;
    // Film och låttext: jublet (eller trombonen) väntar på domarna, annars avslöjar ljudet dem.
    const judged = revealed && !reducedMotion() ? verdictDelay(view.roundType) : 0;
    const later = wait.roll + wait.unveil + judged > 0 || !!plan;
    // Utan rörelse blir Grinchens första entré en stillbild direkt: då hoppar ljudet också över uppbyggnaden.
    for (const c of cues) if (!later || !AFTER_DRUMROLL.includes(c)) sfx.play(c === 'grinchLurk' && reducedMotion() ? 'grinch' : c, view.sfx);
    // Trumvirvel före facit, sedan Grinchens helskärm om den slog till, sedan cymbal och jubel (eller trombon).
    // En buzz som redan dömts rätt firas direkt (utan virvel).
    if (later) {
      if (!reducedMotion()) setHolding(true);
      clearTimeout(holdTimer.current);
      endBeat();
      if (plan) setStage('before');
      const still = () => { const cur = prevView.current; return cur?.phase === 'revealed' && !cur.video ? cur : undefined; };
      const board = () => {
        holdTimer.current = undefined;
        setUnveil(false);
        setHolding(false);
        const cur = still();
        if (!cur) return;
        const then = (ms: number, f: () => void) => beatTimers.current.push(setTimeout(f, ms));
        sfx.play('cymbal', cur.sfx);
        const result = () => { const now = still(); if (now && now.roundType !== 'final') sfx.play(someoneScored(now) ? 'tada' : 'nobody', now.sfx); };
        if (judged) then(judged, result);
        else result();
        // Räknas om här: en dom kan ha ändrats medan virveln gick.
        const p = plan && grinchBeat(cur);
        if (!p) {
          setStage('after');
          if (cur.reveal?.grinch?.heart !== undefined) sfx.play('heart', cur.sfx);
          return;
        }
        then(p.at, () => { setBeat(p.kind); if (p.kind === 'heist') sfx.play('steal', cur.sfx); });
        // Hjärtat slår i takt med heart.wav, när figuren har hunnit dyka upp.
        if (p.kind === 'heart') then(p.at + 600, () => sfx.play('heart', cur.sfx));
        if (p.taken < p.done) then(p.taken, () => setStage('taken'));
        then(p.done, () => setStage('after'));
        then(p.at + (p.kind === 'heart' ? HEART_MS : HEIST_MS), () => setBeat(undefined));
      };
      const grinch = () => {
        sfx.stop('drumroll');
        const cur = still();
        if (!wait.unveil || !cur) { board(); return; }
        setUnveil(true);
        sfx.play('omen', cur.sfx);
        holdTimer.current = setTimeout(board, wait.unveil);
      };
      if (wait.roll) holdTimer.current = setTimeout(grinch, wait.roll);
      else grinch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);
  useEffect(() => () => { clearTimeout(holdTimer.current); beatTimers.current.forEach(clearTimeout); }, []);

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
      <button className="btn btn-big" autoFocus onClick={() => { sfx.unlock(); goFullscreen(); setStarted(true); }}>Starta TV-vyn</button>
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
  if (view.ending && view.ending.stage !== 'podium') {
    return (
      <main className="screen screen-ending">
        <EndingScreen view={view} />
        <Festive view={view} />
        {garland}
        {video}
        {gate}
      </main>
    );
  }
  // Lagpresentationen ritas utanför Stage: figurer som kommer in från sidan får inte räknas in i scenens bredd.
  if (view.phase === 'lobby' && view.presentAt !== undefined) {
    return (
      <main className="screen screen-gala">
        <TeamPresentation key={view.presentAt} view={view} presentAt={view.presentAt} sound={{
          play: (c, loop) => { if (started) sfx.play(c, view.sfx, { loop }); },
          stop: c => sfx.stop(c),
        }} />
        <Festive view={view} />
        {garland}
        {video}
        {gate}
      </main>
    );
  }
  // Finalen visar sin egen ställning (poängen syns hela rundan); den stora ställningen hör till pausen och slutet.
  if (view.standings && (view.roundType !== 'final' || view.intermission || view.phase === 'finished')) {
    // Virveln startade när ställningen kom; när ledaren visas blir det cymbal och applåd.
    const onStep = started && standingsSound && !view.video ? (_i: number, last: boolean) => {
      if (!last) return;
      sfx.stop('drumrollLoop');
      sfx.play('cymbal', view.sfx);
      sfx.play('applause', view.sfx);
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
  // Finalens presentation och avslöjande ligger utanför Stage, som galan: figurerna kommer in från sidan.
  if (view.roundType === 'final' && (view.phase === 'roundIntro' || (view.phase === 'revealed' && !holding))) {
    return (
      <main className="screen screen-final">
        {view.phase === 'roundIntro'
          ? <FinalIntro key={view.roundNo} view={view} play={started} sound={c => { if (started) sfx.play(c, view.sfx); }} />
          : <FinalReveal view={view} />}
        <Festive view={view} />
        {garland}
        <ScreenEffect view={view} />
        {video}
        {gate}
      </main>
    );
  }
  // Tidslinjen: under trumvirveln ser alla var lagen lade låten.
  const hold = holding && view.phase === 'revealed' && (view.roundType === 'timeline' ? <TimelineGuesses view={view} /> :
    <div className="screen-center reveal-hold" role="status">
      <p className="screen-kicker">{view.roundType === 'final' ? 'Nu avgörs finalen…' : view.thread?.step ? 'Den röda tråden är…' : 'Och svaret är…'}</p>
      <div className="drum" aria-hidden />
    </div>
  );
  const special = hold || (view.thread?.step ? <ThreadFinal view={view} answered={<Answered view={view} />} /> : songIntro ? <SongIntro view={view} />
    : view.phase === 'revealed' && view.reveal ? ScreenReveal({ view })
    : ScreenPlaying({ view }));
  const task = taskText(view);
  // Rundor med en egen plats ritas i ett eget lager utanför Stage: figurerna får komma in från sidan och bilden krymps aldrig.
  const Scene = IN_PLAY.has(view.phase) && view.roundType ? SCENES[view.roundType] : undefined;
  const place = view.roundType && SCENES[view.roundType] && view.phase !== 'lobby' && view.phase !== 'finished' ? ` screen-rum rum-bg-${view.roundType}` : '';
  // Tomtens säck spelas i tomtens verkstad: säckarna står i snön längst ner.
  const sackStage = view.roundType === 'sack' && (view.phase === 'answering' || view.phase === 'revealed');
  // Varje ny scen tonar in; en ny ledtråd i samma resmål är inte en ny scen.
  const scene = `${view.thread?.step === 'guess' ? 'thread' : view.phase}-${view.roundNo}-${view.itemNo}-${view.thread?.step ?? ''}-${hold ? 'hold' : songIntro ? 'song' : ''}`;

  return (
    <main className={`screen${sackStage ? ' screen-sack' : ''}${place}`}>
      {beams}
      <Festive view={view} />
      {garland}
      {sackStage && <div className="sack-snow" aria-hidden />}
      {IN_PLAY.has(view.phase) && <StageHead view={view} secondsLeft={secondsLeft} />}
      <GrinchStageContext.Provider value={stage}>
      {Scene ? <SceneLayer key={`${view.roundNo}-${view.itemNo}`} view={view}><Scene view={view} hold={!!hold} /></SceneLayer> : <Stage key={scene}>
        {view.phase === 'lobby' && (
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
      </Stage>}
      </GrinchStageContext.Provider>
      {unveil && view.phase === 'revealed' && <GrinchUnveil view={view} />}
      {beat === 'heist' && view.phase === 'revealed' && <GrinchHeist view={view} />}
      {beat === 'heart' && view.phase === 'revealed' && <GrinchHeartScene view={view} />}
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
