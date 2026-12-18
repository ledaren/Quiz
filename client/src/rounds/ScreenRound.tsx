import { useEffect, useRef, useState } from 'react';
import { itemNet, type PublicView } from '@julquiz/shared';
import { colorHex, fitName, TeamDot, teamLabel } from '../shared-ui';
import { clueStepPoints, revealMarks, TimelineList } from './TeamRound';
import { revealLeadsWithYear } from '../revealHead';
import { lastClueWarning, pointsLabel, taskText } from '../taskText';
import { BUZZ_ANSWER_S, buzzClockText, useBuzzClock, useFreshLockout, wrongFlashText } from '../buzzClock';
import { ChoiceBoard, ChoiceSummary, questionOf } from './choices';
import { fmtPts } from './Powerups';
import { JourneyMap } from './JourneyMap';
import { SackScreen } from './Sack';
import { SnippetReveal, SnippetScreen } from './Snippet';

const nameOf = (v: PublicView, id: string) => v.teams.find(t => t.id === id);
const Eq = ({ small }: { small?: boolean }) => <div className={`equalizer${small ? ' equalizer-small' : ''}`} aria-hidden><span /><span /><span /><span /><span /></div>;

/** Frågorna med poäng, som lagen ska lyssna efter. Flervalet visar alternativen som brickor. */
function Questions({ view }: { view: PublicView }) {
  if (view.roundType === 'questions') {
    return (
      <div className="screen-mc">
        {questionOf(view) && <p className="screen-kicker">{questionOf(view)}</p>}
        {view.questions?.map(q => <div key={q.id} className="screen-mc-q"><p className="screen-q">{q.text} <small className="q-pts">{q.points} p</small></p><ChoiceBoard view={view} q={q} /></div>)}
      </div>
    );
  }
  return (
    <ol className="screen-questions">
      {view.questions?.map(q => <li key={q.id}><span>{q.text}</span> <small className="q-pts">{pointsLabel(view, q.points)}</small></li>)}
    </ol>
  );
}

/** TV-vyn medan en låt spelas, för grentyper utöver årtal. Returnerar null om standardvyn ska visas. */
/** Nedräkningen visas inte här utan i studioskylten överst (StageHead i Screen.tsx). */
export function ScreenPlaying({ view }: { view: PublicView }) {
  const t = view.roundType;
  if (t === 'intro' && view.phase === 'buzzed' && view.buzzTeamId) return <BuzzedScreen view={view} />;
  if (t === 'sack' && view.phase === 'answering') return <SackScreen view={view} />;
  if (t === 'film' && view.image && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-film">
        <p className="film-caption">{view.phase === 'playing' && view.answersOpened ? 'Svaren är inne – quizmastern rättar' : taskText(view)}</p>
        <div className="monitor"><img className="film-still" src={view.image} alt="Bild från filmen" /></div>
        {view.phase === 'answering' && <Answered view={view} />}
      </div>
    );
  }
  if ((t === 'questions' || t === 'lyrics') && view.phase === 'playing' && !view.final) {
    return t === 'lyrics' ? null : (
      <div className="screen-center task">
        {!view.questionReveal && <p className="task-small">{taskText(view)}</p>}
        <Questions view={view} />
        {!view.questionReveal && <Eq small />}
      </div>
    );
  }
  if ((t === 'questions' || t === 'lyrics') && view.phase === 'answering') {
    return (
      <div className="screen-center">
        {/* Fortsätt texten: raden som sjöngs före tystnaden, så att alla minns var låten stannade. */}
        {view.lineBefore && <p className="lyric-line lyric-before">♪ {view.lineBefore.replace(/[.…\s]+$/, '')}… ?</p>}
        <Questions view={view} />
        <Answered view={view} />
      </div>
    );
  }
  if (t === 'timeline' && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-center">
        <p className="task-small">{taskText(view)}</p>
        {view.phase !== 'answering' && <Eq small />}
        <Timelines view={view} />
        {view.phase === 'answering' && <Answered view={view} />}
      </div>
    );
  }
  if (t === 'snippet' && view.phase === 'playing') return <SnippetScreen view={view} eq={<Eq small />} answered={<Answered view={view} ids={view.clueGuessedTeamIds} />} />;
  if (t === 'journey' && view.phase === 'playing') {
    const lines = view.clues ?? [];
    const image = view.clueImages?.[lines.length - 1] ?? undefined;
    return (
      <div className="screen-center screen-clues screen-journey">
        <div className="clue-head">
          <p className="screen-kicker">Ledtråd {(view.clueStep ?? 0) + 1} av {view.clueCount}</p>
          <p className="clue-points" key={view.clueStep}>★ {view.cluePointsNow} p</p>
        </div>
        {lastClueWarning(view) && <p className="clue-last" role="status">{lastClueWarning(view)}</p>}
        <JourneyMap key={`${view.roundNo}-${view.itemNo}`} step={view.clueStep ?? 0} count={view.clueCount ?? lines.length} points={view.cluePoints ?? []} arrived={false} itemKey={`${view.roundNo}-${view.itemNo}`} />
        <div className={`journey-body${image ? ' journey-body-image' : ''}`}>
          {/* Plats för alla ledtrådar från början, så att scenen inte krymper ett snäpp för varje ny. */}
          <ol className="clue-lines clue-lines-journey" style={{ ['--n' as string]: view.clueCount ?? lines.length }}>
            {lines.map((c, i) => <li key={`${view.itemNo}-${i}`} className={i === lines.length - 1 ? 'clue-new' : 'clue-old'}>{c}</li>)}
          </ol>
          {image && <div className="monitor journey-still" key={`${view.itemNo}-${view.clueStep}`}><img className="film-still" src={image} alt={`Bild till ledtråd ${(view.clueStep ?? 0) + 1}`} /></div>}
        </div>
        <Brakes view={view} />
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

/** TV:n efter buzz: lagets namn och klockan "Säg titeln – 5…". */
function BuzzedScreen({ view }: { view: PublicView }) {
  const team = nameOf(view, view.buzzTeamId!)!;
  const left = useBuzzClock(`${view.roundNo}-${view.itemNo}-${view.buzzTeamId}-${view.lockedOut.length}`) ?? BUZZ_ANSWER_S;
  return (
    <div className="screen-center" style={{ ['--team' as string]: colorHex(team.color) }}>
      <div className="buzz-flash" aria-hidden />
      <p className="screen-kicker">BUZZ!</p>
      <h1 className="logo logo-huge buzzed-team" style={{ fontSize: fitName(team.name, 11) }}>{team.name}</h1>
      <p className={`buzz-clock${left === 0 ? ' buzz-clock-out' : ''}`} role="timer">{buzzClockText(left)}</p>
    </div>
  );
}

/** TV:n: blixten efter en felbuzz, så att rummet ser vad som hände och vet att de andra får buzza. */
export function WrongBuzzFlash({ view }: { view: PublicView }) {
  const fresh = useFreshLockout(view.roundType === 'intro' ? view.lockedOut : [], `${view.roundNo}-${view.itemNo}`);
  if (!fresh || view.roundType !== 'intro') return null;
  const team = nameOf(view, fresh);
  return <div className="wrong-flash" role="status" style={{ ['--team' as string]: colorHex(team?.color ?? '') }}><p>{wrongFlashText(team?.name ?? '?')}</p></div>;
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
  if (t === 'sack') return <SackScreen view={view} />;
  if (t === 'snippet') return <SnippetReveal view={view} head={head} burst={id => <PointsBurst view={view} teamId={id} delay={400} />} />;
  if (t === 'questions') {
    return (
      <div className="screen-center reveal">
        {head}
        <Rights view={view} />
        {r.fullHouse && <p className="full-house">🎉 Fullt hus – alla rätt: {r.fullHouse.map(id => nameOf(view, id)?.name ?? '?').join(', ')}</p>}
        <ChoiceSummary view={view} />
      </div>
    );
  }
  if (t === 'lyrics' || t === 'film') {
    const qs = view.questions ?? [];
    const line = t === 'lyrics' && qs[0] ? r.questionAnswers?.[qs[0].id] : undefined;
    // Svaret står redan stort överst (textraden eller filmtiteln). Då upprepas det inte i frågeraden ovanför lagens svar.
    const big = (t === 'film' ? r.title : line)?.trim().toLowerCase();
    const repeats = (id: string) => qs.length === 1 && !!big && r.questionAnswers?.[id]?.trim().toLowerCase() === big;
    // Poängen står på lagets rad i listan, så brickraden (Rights) behövs inte: den gjorde scenen så hög att TV:n krympte den.
    return (
      <div className="screen-center reveal">
        {line && <p className="lyric-line">♪ {line} ♪</p>}
        {head}
        <div className={`screen-qas${qs.length > 1 ? ' screen-qas-cols' : ''}`}>
          {qs.map(q => (
            <div key={q.id} className="screen-qa">
              {!repeats(q.id) && <p className="screen-q">{q.text} <strong>{r.questionAnswers?.[q.id]}</strong></p>}
              <ul className={`guesses guesses-text${t === 'film' && qs.length === 1 ? ' guesses-film' : ''}`}>
                {view.teams.map((team, i) => {
                  const v = r.judgments?.[team.id]?.[q.id];
                  // Med en enda fråga är lagets poäng frågans poäng; med flera står ✓ och ½ per fråga.
                  // Halvrätt: "½ +2", så att ingen tror att quizmastern snålade.
                  const mark = qs.length === 1 && v !== 'wrong' && r.points?.[team.id] ? <PointsBurst view={view} teamId={team.id} delay={350 + i * 120} half={v === 'half'} />
                    : v === 'right' ? <em>✓</em> : v === 'half' ? <em>½</em> : null;
                  return (
                    <li key={team.id} className={v === 'right' ? 'win' : v === 'half' ? 'half' : ''}>
                      <TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>{r.texts?.[team.id]?.[q.id] || '–'}</span>
                      {mark}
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
  // Poängen står i lagets egen kolumn (ingen brickrad ovanför: den gjorde scenen för hög).
  if (t === 'timeline') return <div className="screen-center reveal reveal-timeline">{head}<Timelines view={view} highlight={r.year} /></div>;
  if (t === 'journey') {
    const guesses = r.clueGuesses ?? {};
    return (
      <div className="screen-center reveal reveal-journey">
        <JourneyMap key={`${view.roundNo}-${view.itemNo}`} step={view.clueStep ?? 0} count={view.clueCount ?? (view.clues ?? []).length} points={view.cluePoints ?? []} arrived destination={r.title} itemKey={`${view.roundNo}-${view.itemNo}`} />
        <p className="screen-kicker">Vi var på väg till</p>
        <h1 className="reveal-title">{r.title}</h1>
        {/* Ledtrådarna och lagen bredvid varandra: under varandra blev facit så högt att scenen krymptes till hälften. */}
        <div className="journey-cols">
        <ol className="clue-lines clue-lines-done">{(view.clues ?? []).map((c, i) => {
          const img = view.clueImages?.[i];
          return <li key={i}>{img && <img className="clue-thumb" src={img} alt="" />}{c}</li>;
        })}</ol>
        <ul className="guesses guesses-journey">
          {view.teams.filter(team => guesses[team.id]).map(team => {
            const g = guesses[team.id];
            return (
              <li key={team.id} className={g.verdict === 'right' ? 'win' : ''}>
                <TeamDot team={team} /> <span className="guess-name">{team.name}</span> <span>{g.text}</span>
                <span className="muted clue-step">ledtråd {g.step + 1} · {clueStepPoints(view, g.step)} p</span>
                {g.verdict === 'right' ? <><em>✓</em><PointsBurst view={view} teamId={team.id} delay={400} /></> : null}
              </li>
            );
          })}
        </ul>
        </div>
      </div>
    );
  }
  if (t === 'intro') {
    const winner = r.winners[0] ? nameOf(view, r.winners[0]) : undefined;
    return (
      <div className="screen-center reveal" style={winner ? { ['--team' as string]: colorHex(winner.color) } : undefined}>
        {winner ? <>
          <div className="buzz-flash" aria-hidden />
          <p className="screen-kicker right-kicker">{view.buzzArtist ? 'RÄTT – MED ARTIST!' : 'RÄTT!'}</p>
          <p className="intro-winner" style={{ fontSize: fitName(winner.name, 7) }}>{winner.name}</p>
          <p className="intro-points"><PointsBurst view={view} teamId={winner.id} delay={300} /></p>
        </> : <p className="screen-kicker">Ingen kunde den!</p>}
        {r.penalties && (
          <p className="intro-penalties">Fel buzz: {Object.entries(r.penalties).map(([id, p]) => `${nameOf(view, id)?.name ?? '?'} ${fmtPts(p)}`).join(' · ')}</p>
        )}
        {head}
      </div>
    );
  }
  return null;
}

/**
 * "+N" som poppar upp vid facit; jokern syns som 🃏. Har Grinchen stulit lagets poäng stryks de över
 * och det laget faktiskt fick står bredvid ("+3 😈 0"), så att TV:n inte visar ett plus som ställningen inte har.
 */
export function PointsBurst({ view, teamId, delay = 0, half = false }: { view: PublicView; teamId: string; delay?: number; half?: boolean }) {
  const p = view.reveal?.points?.[teamId];
  if (!p) return null;
  const joker = view.jokers.includes(teamId) && !view.final;
  const n = itemNet(view.reveal?.grinch, teamId, p);
  if (n.stolen) {
    return (
      <em className="pts-burst pts-stolen" style={{ animationDelay: `${delay}ms` }} aria-label={`${fmtPts(p)} – Grinchen tog ${fmtPts(n.stolen, false)}, kvar ${fmtPts(n.net, false)}`}>
        <s>{fmtPts(p)}</s> 😈 {n.net ? fmtPts(n.net) : '0'}
      </em>
    );
  }
  return <em className="pts-burst" style={{ animationDelay: `${delay}ms` }} {...(half ? { 'aria-label': `halvrätt ${fmtPts(p)}` } : {})}>{half ? '½ ' : ''}{fmtPts(p)}{joker ? ' 🃏' : ''}</em>;
}

/** Facit i studiostil: lag med poäng lyser i guld med sina poäng, övriga är släckta. */
export function Rights({ view }: { view: PublicView }) {
  const winners = view.reveal?.winners ?? [];
  return (
    <div className="rights">
      {view.teams.map((t, i) => (
        <span key={t.id} className={winners.includes(t.id) ? 'yes' : 'no'}>
          {t.name}<PointsBurst view={view} teamId={t.id} delay={350 + i * 120} />
        </span>
      ))}
    </div>
  );
}

/** Lagen som chips; de i ids lyser (har svarat, gissat eller satsat). */
export function Answered({ view, ids = view.answeredTeamIds }: { view: PublicView; ids?: string[] }) {
  return (
    <div className="answered">
      {view.teams.map(t => (
        <span key={t.id} className={`chip${ids.includes(t.id) ? ' chip-on' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }}>{teamLabel(t)}</span>
      ))}
    </div>
  );
}

/** Vart är vi på väg: vilka lag som har dragit i bromsen och på hur många poäng – men inte vad de gissade. */
function Brakes({ view }: { view: PublicView }) {
  const steps = view.clueGuessSteps ?? {};
  const seen = useRef<Set<string> | null>(null);
  const [banner, setBanner] = useState<{ id: string; n: number } | null>(null);
  const key = `${view.roundNo}-${view.itemNo}`;
  const lastKey = useRef(key);
  useEffect(() => {
    const ids = Object.keys(steps);
    // Första visningen (eller nytt resmål): ingen skylt för lag som redan har bromsat.
    if (!seen.current || lastKey.current !== key) { seen.current = new Set(ids); lastKey.current = key; return; }
    const fresh = ids.filter(id => !seen.current!.has(id));
    fresh.forEach(id => seen.current!.add(id));
    if (!fresh.length) return;
    setBanner(b => ({ id: fresh[fresh.length - 1], n: (b?.n ?? 0) + 1 }));
  }, [steps, key]);
  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 3000);
    return () => clearTimeout(t);
  }, [banner]);
  const who = banner && view.teams.find(t => t.id === banner.id);
  return (
    <>
      {who && <p key={banner!.n} className="brake-banner" role="status" style={{ ['--team' as string]: colorHex(who.color) }}>
        {who.name} drog i bromsen på {clueStepPoints(view, steps[who.id])} p!
      </p>}
      <div className="answered">
        {view.teams.map(t => {
          const step = steps[t.id];
          return (
            <span key={t.id} className={`chip${step !== undefined ? ' chip-on chip-brake' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }}>
              {teamLabel(t)}{step !== undefined && <> · {clueStepPoints(view, step)} p</>}
            </span>
          );
        })}
      </div>
    </>
  );
}

function Timelines({ view, highlight }: { view: PublicView; highlight?: number }) {
  return (
    // Alla lag på en rad: radbrytna tidslinjer gjorde scenen så hög att TV:n krympte den till hälften.
    <div className="screen-timelines" style={{ ['--n' as string]: view.teams.length }}>
      {view.teams.map((t, i) => (
        <div key={t.id} className={`screen-timeline${highlight !== undefined && view.reveal?.winners.includes(t.id) ? ' tl-won' : ''}`} style={{ ['--team' as string]: colorHex(t.color) }}>
          <p className="name">{t.name}</p>
          <TimelineList years={view.timelines[t.id] ?? []} {...(highlight !== undefined ? revealMarks(view.reveal, t.id) : {})} />
          {highlight !== undefined && (view.reveal?.winners.includes(t.id) ? <p className="won">Rätt!<PointsBurst view={view} teamId={t.id} delay={350 + i * 120} /></p>
            : view.reveal?.placements?.[t.id] !== undefined ? <p className="missed">Fel plats</p> : <p className="missed">Inget svar</p>)}
        </div>
      ))}
    </div>
  );
}

/** Finalen: lagen avslöjas ett i taget, från lägst poäng. Ställningen bredvid sorteras om efter varje lag. */
export function FinalReveal({ view }: { view: PublicView }) {
  const rows = view.finalReveal ?? [];
  const board = [...view.teams].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'sv'));
  const shown = new Set(rows.map(r => r.teamId));
  return (
    <div className="screen-center final-reveal">
      <p className="screen-kicker">{view.finalAnswer ? 'Rätt svar' : 'Finalen avslöjas'}</p>
      {view.finalAnswer ? <h1 className="reveal-title">{view.finalAnswer}</h1> : <p className="task-small">{taskText(view)}</p>}
      <div className="final-cols">
        <ol className="final-cards">
          {rows.map(row => {
            const team = nameOf(view, row.teamId);
            if (!team) return null;
            return (
              <li key={row.teamId} className={`final-card ${row.correct ? 'final-right' : 'final-wrong'}`} style={{ ['--team' as string]: colorHex(team.color) }}>
                <p className="fc-name"><TeamDot team={team} /> {team.name}</p>
                <p className="fc-answer">{row.answer || '–'}</p>
                <p className="fc-verdict">{row.correct ? 'Rätt' : 'Fel'} · insats {row.wager}</p>
                <p className="fc-score">{fmtPts(row.before, false)} → <strong>{fmtPts(row.after, false)}</strong></p>
              </li>
            );
          })}
          {view.finalWager && (() => {
            // Första takten: bara insatsen. Svaret och domen kommer på nästa tryck.
            const team = nameOf(view, view.finalWager.teamId);
            if (!team) return null;
            return (
              <li key={`${team.id}-wager`} className="final-card final-pending" style={{ ['--team' as string]: colorHex(team.color) }}>
                <p className="fc-name"><TeamDot team={team} /> {team.name}</p>
                <p className="fc-wager">satsade … <strong>{view.finalWager.wager}</strong>!</p>
                <p className="fc-score">{fmtPts(view.finalWager.before, false)} p · svaret?</p>
              </li>
            );
          })()}
        </ol>
        <ol className="final-board">
          {board.map(t => (
            <li key={t.id} className={shown.has(t.id) ? 'fb-shown' : ''} style={{ ['--team' as string]: colorHex(t.color) }}>
              <span className="fb-name">{t.name}</span> <strong className="fb-score">{fmtPts(t.score, false)}</strong>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
