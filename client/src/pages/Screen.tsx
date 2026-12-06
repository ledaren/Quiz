import { useParams } from 'react-router-dom';
import type { PublicView } from '@julquiz/shared';
import { call, useOnConnect, useView } from '../socket';
import { colorHex, Qr, reducedMotion, TeamDot, useJoinBase, useSecondsLeft } from '../shared-ui';
import { Rights, ScreenPlaying, ScreenReveal } from '../rounds/ScreenRound';
import { ruleText } from '../rounds/TeamRound';
import { ScreenEffect } from '../rounds/Powerups';
import { Standings } from '../components/Standings';
import { YearLine } from '../components/YearLine';
import { YouTubeOverlay } from '../components/YouTubeOverlay';
import { Festive } from '../components/Festive';
import { useEffect, useRef, useState } from 'react';
import { createSfx, holdCancelled, sfxCues, standingsStart, tickCue } from '../sfx';

/** Så länge trumvirveln får spela innan facit vänds fram. */
const HOLD_MS = 1500;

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

  // Ljud vid övergångar som TV:n själv ser. Föregående vy uppdateras alltid, så missade ljud spelas aldrig i efterhand.
  useEffect(() => {
    if (!view) return;
    const prev = prevView.current;
    prevView.current = view;
    const cues = sfxCues(prev, view);
    if (standingsStart(prev, view)) setStandingsSound(true);
    else if (!view.standings) setStandingsSound(false);
    if (holdCancelled(prev, view) && holdTimer.current) {
      // Facit-väntan avbröts (Ångra eller nästa steg): trumvirveln tystnar och ta-da spelas inte.
      clearTimeout(holdTimer.current);
      holdTimer.current = undefined;
      setHolding(false);
      sfx.stop('drumroll');
    }
    if (!started) return;
    for (const c of cues) if (c !== 'tada') sfx.play(c, view.sfx);
    if (cues.includes('tada')) {
      if (!reducedMotion()) setHolding(true);
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => {
        holdTimer.current = undefined;
        setHolding(false);
        const cur = prevView.current;
        sfx.stop('drumroll');
        if (cur?.phase === 'revealed' && !cur.video) sfx.play('tada', cur.sfx);
      }, HOLD_MS);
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
      <button className="btn btn-big" onClick={() => { sfx.unlock(); setStarted(true); }}>Starta TV-vyn</button>
      <p className="muted">Ett klick behövs för att ljud och videor ska kunna spelas.</p>
    </div>
  );
  const video = started && view?.video && (
    <YouTubeOverlay key={view.video.id} youtubeId={view.video.youtubeId}
      onEnded={error => { void call('screen:videoEnded', { code, videoId: view.video!.id, ...(error !== undefined ? { error } : {}) }).catch(() => {}); }} />
  );

  if (!view) return <main className="screen"><p className="muted">Ansluter till {code}…</p></main>;
  const beams = <div className="beams" aria-hidden />;
  if (view.standings) {
    const onStep = started && standingsSound && !view.video ? (_i: number, last: boolean) => {
      if (last) sfx.stop('drumroll');
      sfx.play(last ? 'applause' : 'drumroll', view.sfx);
      if (last) setStandingsSound(false);
    } : undefined;
    return (
      <main className="screen screen-standings">
        {beams}
        <Festive view={view} />
        <div className="screen-main"><Standings data={view.standings} view={view} onStep={onStep} /></div>
        <ScreenEffect view={view} />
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
    : view.roundType === 'year' ? null
    : view.phase === 'revealed' && view.reveal ? ScreenReveal({ view })
    : ScreenPlaying({ view, secondsLeft }));

  return (
    <main className="screen">
      {beams}
      <Festive view={view} />
      <div className="screen-main">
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
            {view.teams.length > 0 && (
              <ul className="lobby-teams">
                {view.teams.map(t => <li key={t.id} className="tag" style={{ ['--team' as string]: colorHex(t.color) }}>{t.name}</li>)}
              </ul>
            )}
          </div>
        )}
        {view.phase === 'roundIntro' && (
          <div className="screen-center">
            <p className="screen-kicker">{view.final ? 'FINAL – satsa era poäng!' : `Runda ${view.roundNo} av ${view.roundCount}`}</p>
            <div className="marquee"><h1 className="logo logo-huge">{view.roundTitle}</h1></div>
            <p className="screen-sub">{ruleText(view)}</p>
            {view.roundType === 'timeline' && view.startYear && <p className="screen-sub">Startkort: <strong>{view.startYear}</strong></p>}
          </div>
        )}
        {special}
        {!special && view.phase === 'playing' && (
          <div className="screen-center">
            <p className="screen-kicker">Låt {view.itemNo} av {view.itemCount}</p>
            <div className="equalizer" aria-hidden><span /><span /><span /><span /><span /></div>
            <p className="screen-sub">Lyssna noga…</p>
          </div>
        )}
        {!special && view.phase === 'answering' && (
          <div className="screen-center">
            <p className={`countdown-huge clock${secondsLeft !== undefined && secondsLeft <= 5 ? ' clock-hot' : ''}`}>{secondsLeft}</p>
            <div className="answered">
              {view.teams.map(t => (
                <span key={t.id} className={`chip${view.answeredTeamIds.includes(t.id) ? ' chip-on' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }}>{t.name}</span>
              ))}
            </div>
            <p className="screen-sub">{view.answeredTeamIds.length} av {view.teams.length} lag har svarat</p>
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
                .map(t => (
                  <li key={t.id} className={view.reveal!.winners.includes(t.id) ? 'win' : ''}>
                    <TeamDot team={t} /> <span className="guess-name">{t.name}</span> <strong>{view.reveal!.answers[t.id]}</strong>
                    {view.reveal!.winners.includes(t.id) ? <em>Rätt!</em> : null}
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
      <ScreenEffect view={view} />
      {video}
      {gate}
    </main>
  );
}
