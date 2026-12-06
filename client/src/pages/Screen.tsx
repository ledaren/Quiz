import { useParams } from 'react-router-dom';
import type { PublicView } from '@julquiz/shared';
import { call, useOnConnect, useView } from '../socket';
import { colorHex, Qr, TeamDot, useJoinBase, useSecondsLeft } from '../shared-ui';
import { ScreenPlaying, ScreenReveal } from '../rounds/ScreenRound';
import { ruleText } from '../rounds/TeamRound';
import { ScreenEffect } from '../rounds/Powerups';
import { Standings } from '../components/Standings';
import { YearLine } from '../components/YearLine';
import { YouTubeOverlay } from '../components/YouTubeOverlay';
import { useState } from 'react';

export default function Screen() {
  const code = (useParams().code ?? '').toUpperCase();
  const view = useView<PublicView>();
  useOnConnect(() => { void call('screen:watch', { code }).catch(() => {}); }, [code]);
  const secondsLeft = useSecondsLeft(view?.phase === 'answering' ? view.answersClosesAt : undefined);
  const joinBase = useJoinBase();
  // Webbläsaren kräver ett klick innan video med ljud får spelas.
  const [started, setStarted] = useState(false);
  const gate = !started && (
    <div className="tv-gate">
      <button className="btn btn-big" onClick={() => setStarted(true)}>Starta TV-vyn</button>
      <p className="muted">Ett klick behövs för att videor ska kunna spelas med ljud.</p>
    </div>
  );
  const video = started && view?.video && (
    <YouTubeOverlay key={view.video.id} youtubeId={view.video.youtubeId}
      onEnded={() => { void call('screen:videoEnded', { code, videoId: view.video!.id }).catch(() => {}); }} />
  );

  if (!view) return <main className="screen"><p className="muted">Ansluter till {code}…</p></main>;
  if (view.standings) {
    return (
      <main className="screen screen-standings">
        <div className="screen-main"><Standings data={view.standings} view={view} /></div>
        <ScreenEffect view={view} />
        {gate}
      </main>
    );
  }
  const special = view.roundType === 'nearYear' ? (view.phase === 'revealed' && view.reveal ? <div className="screen-center reveal"><YearLine view={view} /></div> : null)
    : view.roundType === 'year' ? null
    : view.phase === 'revealed' && view.reveal ? ScreenReveal({ view })
    : ScreenPlaying({ view, secondsLeft });

  return (
    <main className="screen">
      <div className="screen-main">
        {view.phase === 'lobby' && (
          <div className="screen-lobby">
            <h1 className="logo logo-huge">{view.quizTitle}</h1>
            <div className="join-box">
              <Qr text={`${joinBase}/join/${code}`} size={300} />
              <div>
                <p>Scanna koden eller gå till</p>
                <p className="join-url">{joinBase.replace(/^https?:\/\//, '')}/join</p>
                <p>och skriv</p>
                <p className="room-code room-code-huge">{code}</p>
              </div>
            </div>
          </div>
        )}
        {view.phase === 'roundIntro' && (
          <div className="screen-center">
            <p className="screen-kicker">{view.final ? 'FINAL – satsa era poäng!' : `Runda ${view.roundNo} av ${view.roundCount}`}</p>
            <h1 className="logo logo-huge">{view.roundTitle}</h1>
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
            <p className="countdown-huge">{secondsLeft}</p>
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
