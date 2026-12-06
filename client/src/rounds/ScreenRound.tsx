import type { PublicView } from '@julquiz/shared';
import { colorHex, TeamDot } from '../shared-ui';
import { clueStepPoints, TimelineList } from './TeamRound';
import { revealLeadsWithYear } from '../revealHead';

const nameOf = (v: PublicView, id: string) => v.teams.find(t => t.id === id);

/** TV-vyn medan en låt spelas, för grentyper utöver årtal. Returnerar null om standardvyn ska visas. */
export function ScreenPlaying({ view, secondsLeft }: { view: PublicView; secondsLeft?: number }) {
  const t = view.roundType;
  if (t === 'intro' && view.phase === 'buzzed' && view.buzzTeamId) {
    const team = nameOf(view, view.buzzTeamId)!;
    return (
      <div className="screen-center" style={{ ['--team' as string]: colorHex(team.color) }}>
        <div className="buzz-flash" aria-hidden />
        <p className="screen-kicker">BUZZ!</p>
        <h1 className="logo logo-huge buzzed-team">{team.name}</h1>
      </div>
    );
  }
  if (t === 'film' && view.image && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-film">
        <div className="monitor"><img className="film-still" src={view.image} alt="Bild från filmen" /></div>
        {view.phase === 'answering' && <p className={`countdown-corner${secondsLeft !== undefined && secondsLeft <= 5 ? ' clock-hot' : ''}`}>{secondsLeft}</p>}
        {view.phase === 'answering' && <Answered view={view} />}
      </div>
    );
  }
  if ((t === 'questions' || t === 'lyrics') && view.phase === 'answering') {
    return (
      <div className="screen-center">
        <p className={`countdown-mid${secondsLeft !== undefined && secondsLeft <= 5 ? ' clock-hot' : ''}`}>{secondsLeft}</p>
        <ul className="screen-questions">{view.questions?.map(q => <li key={q.id}>{q.text}</li>)}</ul>
        <Answered view={view} />
      </div>
    );
  }
  if (t === 'timeline' && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-center">
        {view.phase === 'answering' && <p className={`countdown-mid${secondsLeft !== undefined && secondsLeft <= 5 ? ' clock-hot' : ''}`}>{secondsLeft}</p>}
        <Timelines view={view} />
        {view.phase === 'answering' && <Answered view={view} />}
      </div>
    );
  }
  if (t === 'thread' && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-center">
        <p className="screen-kicker">Röda tråden</p>
        <p className="thread-progress">Låt {view.itemNo} av {view.itemCount}</p>
        <div className="equalizer" aria-hidden><span /><span /><span /><span /><span /></div>
        <p className="screen-sub">{view.threadGuessedTeamIds.length ? `${view.threadGuessedTeamIds.map(id => nameOf(view, id)?.name).join(', ')} har gissat på den här låten` : 'Vad har låtarna gemensamt?'}</p>
      </div>
    );
  }
  if (t === 'clues' && view.phase === 'playing') {
    const lines = view.clues ?? [];
    return (
      <div className="screen-center screen-clues">
        <div className="clue-head">
          <p className="screen-kicker">Rebus {view.itemNo} av {view.itemCount}</p>
          <p className="clue-points" key={view.clueStep}>★ {view.cluePointsNow} p</p>
        </div>
        <ol className="clue-lines">
          {lines.map((c, i) => <li key={`${view.itemNo}-${i}`} className={i === lines.length - 1 ? 'clue-new' : ''}>{c}</li>)}
        </ol>
        <Answered view={view} ids={view.clueGuessedTeamIds} />
      </div>
    );
  }
  if (t === 'intro' && view.phase === 'playing' && view.lockedOut.length) {
    return (
      <div className="screen-center">
        <div className="equalizer" aria-hidden><span /><span /><span /><span /><span /></div>
        <p className="screen-sub">Utelåsta: {view.lockedOut.map(id => nameOf(view, id)?.name).join(', ')}</p>
      </div>
    );
  }
  return null;
}

/** TV-vyns facit för grentyper utöver årtal. */
export function ScreenReveal({ view }: { view: PublicView }) {
  const r = view.reveal!;
  const t = view.roundType;
  const head = t === 'film' ? (
    <>
      {view.image && <div className="monitor"><img className="film-still film-still-small" src={view.image} alt="Bild från filmen" /></div>}
      <h1 className="logo logo-huge">{r.title}</h1>
    </>
  ) : !revealLeadsWithYear(t) ? (
    <>
      <h1 className="reveal-title">{r.title}</h1>
      <p className="reveal-song">{r.artist} <span className="muted">({r.year})</span></p>
    </>
  ) : (
    <>
      <p className="year-flip">{String(r.year).split('').map((d, i) => <span key={i} style={{ animationDelay: `${i * 120}ms` }}>{d}</span>)}</p>
      <p className="reveal-song">{r.artist} – {r.title}</p>
    </>
  );
  if (t === 'questions' || t === 'lyrics' || t === 'film') {
    return (
      <div className="screen-center reveal">
        {head}
        <Rights view={view} />
        {view.questions?.map(q => (
          <div key={q.id} className="screen-qa">
            <p className="screen-q">{q.text} <strong>{r.questionAnswers?.[q.id]}</strong></p>
            <ul className="guesses">
              {view.teams.filter(team => r.texts?.[team.id]?.[q.id] !== undefined).map(team => {
                const v = r.judgments?.[team.id]?.[q.id];
                return (
                  <li key={team.id} className={v === 'right' ? 'win' : ''}>
                    <TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>{r.texts![team.id][q.id]}</span>
                    {v === 'right' ? <em>✓</em> : v === 'half' ? <em>½</em> : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    );
  }
  if (t === 'timeline') return <div className="screen-center reveal">{head}<Rights view={view} /><Timelines view={view} highlight={r.year} /></div>;
  if (t === 'thread') {
    return (
      <div className="screen-center reveal">
        {view.thread ? <><p className="screen-kicker">Röda tråden var</p><h1 className="logo logo-huge">{view.thread}</h1></> : null}
        <p className="reveal-song">{r.artist} – {r.title}</p>
        {view.threadGuesses && (
          <ul className="guesses">
            {view.threadGuesses.filter(g => g.verdict === 'right').map((g, i) => {
              const team = nameOf(view, g.teamId)!;
              return <li key={i} className="win"><TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>låt {g.itemIndex + 1}</span></li>;
            })}
          </ul>
        )}
      </div>
    );
  }
  if (t === 'clues') {
    const guesses = r.clueGuesses ?? {};
    return (
      <div className="screen-center reveal">
        <h1 className="reveal-title">{r.title}</h1>
        {r.artist && <p className="reveal-song">{r.artist}{r.year ? <span className="muted"> ({r.year})</span> : null}</p>}
        <ol className="clue-lines clue-lines-done">{(view.clues ?? []).map((c, i) => <li key={i}>{c}</li>)}</ol>
        <ul className="guesses">
          {view.teams.filter(team => guesses[team.id]).map(team => {
            const g = guesses[team.id];
            return (
              <li key={team.id} className={g.verdict === 'right' ? 'win' : ''}>
                <TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>{g.text}</span>
                <span className="muted clue-step">ledtråd {g.step + 1} · {clueStepPoints(view, g.step)} p</span>
                {g.verdict === 'right' ? <em>✓</em> : null}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }
  if (t === 'intro') {
    const winner = r.winners[0];
    return <div className="screen-center reveal">{head}{winner && <p className="screen-sub">{nameOf(view, winner)?.name} tog den!</p>}<Rights view={view} /></div>;
  }
  return null;
}

/** Facit i studiostil: lag med poäng lyser i guld, övriga är släckta. */
export function Rights({ view }: { view: PublicView }) {
  const winners = view.reveal?.winners ?? [];
  return (
    <div className="rights">
      {view.teams.map(t => <span key={t.id} className={winners.includes(t.id) ? 'yes' : 'no'}>{t.name}</span>)}
    </div>
  );
}

function Answered({ view, ids = view.answeredTeamIds }: { view: PublicView; ids?: string[] }) {
  return (
    <div className="answered">
      {view.teams.map(t => (
        <span key={t.id} className={`chip${ids.includes(t.id) ? ' chip-on' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }}>{t.name}</span>
      ))}
    </div>
  );
}

function Timelines({ view, highlight }: { view: PublicView; highlight?: number }) {
  return (
    <div className="screen-timelines">
      {view.teams.map(t => (
        <div key={t.id} className="screen-timeline" style={{ ['--team' as string]: colorHex(t.color) }}>
          <p className="name">{t.name}</p>
          <TimelineList years={view.timelines[t.id] ?? []} />
          {highlight !== undefined && view.reveal?.winners.includes(t.id) ? <p className="won">+ {highlight}</p> : null}
        </div>
      ))}
    </div>
  );
}
