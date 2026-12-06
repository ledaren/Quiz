import type { PublicView } from '@julquiz/shared';
import { colorHex, TeamDot } from '../shared-ui';
import { clueStepPoints, TimelineList } from './TeamRound';
import { revealLeadsWithYear } from '../revealHead';
import { taskText } from '../taskText';

const nameOf = (v: PublicView, id: string) => v.teams.find(t => t.id === id);
const Eq = ({ small }: { small?: boolean }) => <div className={`equalizer${small ? ' equalizer-small' : ''}`} aria-hidden><span /><span /><span /><span /><span /></div>;
const Clock = ({ secondsLeft, className = 'countdown-mid' }: { secondsLeft?: number; className?: string }) =>
  <p className={`${className}${secondsLeft !== undefined && secondsLeft <= 5 ? ' clock-hot' : ''}`}>{secondsLeft}</p>;

/** Frågorna med poäng, som lagen ska lyssna efter. */
function Questions({ view }: { view: PublicView }) {
  return (
    <ol className="screen-questions">
      {view.questions?.map(q => <li key={q.id}><span>{q.text}</span> <small className="q-pts">{q.points} p</small></li>)}
    </ol>
  );
}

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
        <p className="screen-sub">Ropa ert svar!</p>
      </div>
    );
  }
  if (t === 'film' && view.image && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-film">
        <p className="film-caption">{taskText(view)}</p>
        <div className="monitor"><img className="film-still" src={view.image} alt="Bild från filmen" /></div>
        {view.phase === 'answering' && <Clock secondsLeft={secondsLeft} className="countdown-corner" />}
        {view.phase === 'answering' && <Answered view={view} />}
      </div>
    );
  }
  if ((t === 'questions' || t === 'lyrics') && view.phase === 'playing' && !view.final) {
    return t === 'lyrics' ? null : (
      <div className="screen-center task">
        <p className="task-small">Lyssna och svara på frågorna</p>
        <Questions view={view} />
        <Eq small />
      </div>
    );
  }
  if ((t === 'questions' || t === 'lyrics') && view.phase === 'answering') {
    return (
      <div className="screen-center">
        <Clock secondsLeft={secondsLeft} />
        <Questions view={view} />
        <Answered view={view} />
      </div>
    );
  }
  if (t === 'timeline' && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-center">
        <p className="task-small">{taskText(view)}</p>
        {view.phase === 'answering' ? <Clock secondsLeft={secondsLeft} /> : <Eq small />}
        <Timelines view={view} />
        {view.phase === 'answering' && <Answered view={view} />}
      </div>
    );
  }
  if (t === 'thread' && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-center task">
        <h1 className="task-title">{taskText(view)}</h1>
        <p className="thread-points" key={view.threadPointsNow}>Rätt nu: {view.threadPointsNow} p</p>
        <Eq small />
        <ThreadSongs view={view} />
        <Answered view={view} ids={view.threadGuessedTeamIds} />
        <p className="screen-sub">{view.threadGuessedTeamIds.length ? 'har gissat på den här låten' : 'En gissning per lag och låt – gissa i mobilen'}</p>
      </div>
    );
  }
  if (t === 'clues' && view.phase === 'playing') {
    const lines = view.clues ?? [];
    return (
      <div className="screen-center screen-clues">
        <div className="clue-head">
          <p className="screen-kicker">Ledtråd {(view.clueStep ?? 0) + 1} av {view.clueCount}</p>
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
      <div className="screen-center task">
        <h1 className="task-title">{taskText(view)}</h1>
        <Eq />
        <p className="locked-out">Utelåsta: {view.lockedOut.map(id => nameOf(view, id)?.name).join(', ')}</p>
      </div>
    );
  }
  return null;
}

/** Röda tråden: låtarna som redan spelats, så att lagen kan leta efter det gemensamma. */
function ThreadSongs({ view, all }: { view: PublicView; all?: boolean }) {
  const songs = view.threadSongs ?? [];
  if (!songs.length) return null;
  return (
    <ol className={`thread-songs${all ? ' thread-songs-all' : ''}`}>
      {songs.map((s, i) => <li key={i}><span className="ts-no">{i + 1}</span> {s.title} <span className="muted">– {s.artist}</span></li>)}
    </ol>
  );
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
    const qs = view.questions ?? [];
    return (
      <div className="screen-center reveal">
        {head}
        <Rights view={view} />
        <div className={`screen-qas${qs.length > 1 ? ' screen-qas-cols' : ''}`}>
          {qs.map(q => (
            <div key={q.id} className="screen-qa">
              <p className="screen-q">{q.text} <strong>{r.questionAnswers?.[q.id]}</strong></p>
              <ul className="guesses">
                {view.teams.filter(team => r.texts?.[team.id]?.[q.id] !== undefined).map(team => {
                  const v = r.judgments?.[team.id]?.[q.id];
                  return (
                    <li key={team.id} className={v === 'right' ? 'win' : v === 'half' ? 'half' : ''}>
                      <TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>{r.texts![team.id][q.id] || '–'}</span>
                      {v === 'right' ? <em>✓</em> : v === 'half' ? <em>½</em> : null}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (t === 'timeline') return <div className="screen-center reveal">{head}<Rights view={view} /><Timelines view={view} highlight={r.year} /></div>;
  if (t === 'thread') {
    if (!view.thread) {
      // Mitt i rundan: låten avslöjas, tråden inte. Listan växer så att mönstret kan klicka.
      return (
        <div className="screen-center reveal">
          <h1 className="reveal-title">{r.title}</h1>
          <p className="reveal-song">{r.artist}</p>
          <ThreadSongs view={view} />
          <p className="task-small">Vad har låtarna gemensamt?</p>
        </div>
      );
    }
    const right = (view.threadGuesses ?? []).filter(g => g.verdict === 'right');
    return (
      <div className="screen-center reveal">
        <p className="screen-kicker">Röda tråden var</p>
        <h1 className="logo logo-huge thread-answer">{view.thread}</h1>
        <ThreadSongs view={view} all />
        {right.length > 0 ? (
          <ul className="guesses">
            {right.map((g, i) => {
              const team = nameOf(view, g.teamId)!;
              return <li key={i} className="win"><TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>på låt {g.itemIndex + 1}</span>{g.points ? <em>+{g.points} p</em> : null}</li>;
            })}
          </ul>
        ) : <p className="screen-sub">Ingen knäckte tråden!</p>}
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
    const winner = r.winners[0] ? nameOf(view, r.winners[0]) : undefined;
    return (
      <div className="screen-center reveal" style={winner ? { ['--team' as string]: colorHex(winner.color) } : undefined}>
        {winner ? <>
          <div className="buzz-flash" aria-hidden />
          <p className="screen-kicker right-kicker">RÄTT!</p>
          <p className="intro-winner">{winner.name}</p>
        </> : <p className="screen-kicker">Ingen kunde den!</p>}
        {head}
      </div>
    );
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

/** Lagen som chips; de i ids lyser (har svarat, gissat eller satsat). */
export function Answered({ view, ids = view.answeredTeamIds }: { view: PublicView; ids?: string[] }) {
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
          {highlight !== undefined && (view.reveal?.winners.includes(t.id) ? <p className="won">+ {highlight}</p>
            : view.reveal?.placements?.[t.id] !== undefined ? <p className="missed">Fel plats</p> : null)}
        </div>
      ))}
    </div>
  );
}
