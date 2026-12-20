import { useEffect, useRef, useState } from 'react';
import { mascotEmoji, type PublicView } from '@julquiz/shared';
import { colorHex, fitName, TeamDot, teamLabel } from '../shared-ui';
import { clueStepPoints } from './TeamRound';
import { LampLine, TimelineFacit } from './Timeline';
import { guessLine } from '../timeline';
import { answerRows, fitText, questionRows, resultRows, sackSub } from '../resultRows';
import { lastClueWarning, pointsLabel, taskText } from '../taskText';
import { BUZZ_ANSWER_S, buzzClockText, useBuzzClock, useFreshLockout, wrongFlashText } from '../buzzClock';
import { YearLine } from '../components/YearLine';
import { ChoiceBoard, questionOf, symbolFor } from './choices';
import { fmtPts } from './Powerups';
import { JourneyMap } from './JourneyMap';
import { RevealScene } from './ResultBoard';
import { SackScreen, useSackChoiceLeft } from './Sack';
import { SnippetScreen } from './Snippet';
import { ThreadSong, ThreadSongFacit } from './Thread';
import { lastFinalAnswer } from '../sfx';

const nameOf = (v: PublicView, id: string) => v.teams.find(t => t.id === id);
const Eq = ({ small }: { small?: boolean }) => <div className={`equalizer${small ? ' equalizer-small' : ''}`} aria-hidden><span /><span /><span /><span /><span /></div>;

/** Låt + följdfrågor: låten presenteras stort innan första frågan. Den är ingen hemlighet, frågorna handlar om den. */
export function SongIntro({ view }: { view: PublicView }) {
  const s = view.song!;
  return (
    <div className="screen-center song-intro">
      <p className="screen-kicker">Ni hör</p>
      <h1 style={{ fontSize: `calc(var(--u) * ${fitText(s.title, 10, 90, s.title.length > 24 ? 2 : 1, 1, 4)})` }}>{s.title}</h1>
      <p className="song-intro-artist">{s.artist}, {s.year}</p>
      <Eq />
    </div>
  );
}

/** Skylten med låten, kvar överst medan frågorna ställs och besvaras. */
const SongSign = ({ view }: { view: PublicView }) => view.song ? <p className="song-sign"><span aria-hidden>♪</span> <b>{view.song.title}</b> {view.song.artist}, {view.song.year}</p> : null;

/** Frågorna med poäng, som lagen ska lyssna efter. Flervalet visar alternativen som brickor. */
function Questions({ view }: { view: PublicView }) {
  if (view.roundType === 'questions') {
    return (
      <div className="screen-mc">
        <SongSign view={view} />
        {questionOf(view) && <p className="screen-kicker">{questionOf(view)}</p>}
        {view.questions?.map(q => <div key={q.id} className="screen-mc-q"><p className="screen-q">{q.text} <small className="q-pts">{q.points} p</small></p><ChoiceBoard q={q} /></div>)}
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
  // Film och låttext: svaren är inne. Lagens svar visas medan quizmastern rättar, facit kommer med nästa tryck.
  if (view.answerTexts && view.phase === 'playing') {
    const still = view.image && <div className="monitor"><img className="film-still film-still-small" src={view.image} alt="Bild från filmen" /></div>;
    return <RevealScene view={view} answer="Så svarade lagen" song="Quizmastern rättar – snart kommer facit" aside={still || undefined} rows={answerRows(view)} />;
  }
  if (t === 'film' && view.image && (view.phase === 'playing' || view.phase === 'answering')) {
    return (
      <div className="screen-film">
        <p className="film-caption">{taskText(view)}</p>
        <div className="monitor"><img className="film-still" src={view.image} alt="Bild från filmen" /></div>
        {view.phase === 'answering' && <Answered view={view} />}
      </div>
    );
  }
  if ((t === 'questions' || t === 'lyrics') && view.phase === 'playing' && !view.final) {
    if (view.questionReveal) return <QuestionFacit view={view} />;
    return null;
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
      <div className="screen-center lamp-scene">
        <div className="lamp-head">
        <h1 className="task-small">{taskText(view)}</h1>
        {/* De första låtarna: en rad som säger hur man svarar. Sedan kan alla det. */}
        {view.phase === 'answering' && view.itemNo <= 2 && <p className="task-hint">Välj en lucka i mobilen</p>}
        <Eq small />
        </div>
        <div className="lamp-below">
          <LampLine years={guessLine(view)} />
          {view.phase === 'answering' && <Answered view={view} />}
        </div>
      </div>
    );
  }
  if (t === 'thread' && (view.phase === 'playing' || view.phase === 'answering') && view.thread) return <ThreadSong view={view} eq={<Eq small />} answered={<Answered view={view} />} />;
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

/** TV-vyns facit, i alla rundor utom finalen: rätt svar överst och lagen på resultattavlan. */
export function ScreenReveal({ view }: { view: PublicView }) {
  const r = view.reveal!;
  const t = view.roundType;
  const qs = view.questions ?? [];
  const song = `${r.title} – ${r.artist} (${r.year})`;
  const artist = `${r.artist} (${r.year})`;
  if (t === 'sack') return <SackFacit view={view} />;
  if (t === 'nearYear') return <RevealScene view={view}><YearLine view={view} /></RevealScene>;
  if (t === 'timeline') return <TimelineFacit view={view} />;
  if (t === 'thread' && view.thread) return <ThreadSongFacit view={view} />;
  if (t === 'journey') {
    // Bara sista ledtråden: alla fem på en gång hann ingen läsa, och de gjorde lagens svar små.
    const clues = view.clues ?? [];
    const last = clues[clues.length - 1];
    return (
      <RevealScene view={view} answer={r.title} song={last && <span className="rb-last-clue">{last}</span>}>
        <JourneyMap key={`${view.roundNo}-${view.itemNo}`} step={view.clueStep ?? 0} count={view.clueCount ?? clues.length} points={view.cluePoints ?? []} arrived destination={r.title} itemKey={`${view.roundNo}-${view.itemNo}`} />
      </RevealScene>
    );
  }
  if (t === 'intro') {
    const winner = r.winners[0] ? nameOf(view, r.winners[0]) : undefined;
    return (
      <div style={winner ? { ['--team' as string]: colorHex(winner.color) } : undefined}>
        {winner && <div className="buzz-flash" aria-hidden />}
        <RevealScene view={view} kicker={winner ? (view.buzzArtist ? 'Rätt – med artist!' : 'Rätt!') : 'Ingen kunde den!'} answer={r.title} song={artist} />
      </div>
    );
  }
  if (t === 'film') {
    const still = view.image && <div className="monitor"><img className="film-still film-still-small" src={view.image} alt="Bild från filmen" /></div>;
    // Filmtiteln är oftast själva svaret. Frågar man om något annat står frågan och svaret under titeln.
    const extra = qs.length > 1 || (qs[0] && !same(r.questionAnswers?.[qs[0].id], r.title));
    return <RevealScene view={view} answer={r.title} aside={still || undefined}>{extra && <Facit view={view} />}</RevealScene>;
  }
  const only = qs.length === 1 ? r.questionAnswers?.[qs[0].id] : undefined;
  if (t === 'lyrics' && only) return <RevealScene view={view} answer={`♪ ${only} ♪`} song={song} />;
  if (t === 'questions') {
    // Sista frågans svar och låtens poäng i samma bild. Avslutar quizmastern tidigare är det frågan som var uppe.
    const q = qs[(view.questionNo ?? qs.length) - 1];
    const a = (q && r.questionAnswers?.[q.id]) ?? '';
    return <RevealScene view={view} top={<SongSign view={view} />} kicker={q?.text} answer={`${q ? symbolFor(q, a) : ''} ${a}`.trim()} />;
  }
  if (t === 'lyrics') return <RevealScene view={view} answer={r.title} song={artist}><Facit view={view} /></RevealScene>;
  if (t === 'snippet') return <RevealScene view={view} answer={r.title} song={artist} />;
  return null;
}

const same = (a = '', b = '') => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Flera frågor på samma låt: varje fråga med rätt svar på en rad. */
function Facit({ view }: { view: PublicView }) {
  return (
    <ul className="rb-qa">
      {(view.questions ?? []).map(q => {
        const a = view.reveal?.questionAnswers?.[q.id] ?? '';
        return <li key={q.id}>{q.text} <strong>{symbolFor(q, a)} {a}</strong></li>;
      })}
    </ul>
  );
}

/** Låt + följdfrågor: svaret på den aktuella frågan, innan låtens facit. */
function QuestionFacit({ view }: { view: PublicView }) {
  const qr = view.questionReveal!;
  const q = view.questions?.find(x => x.id === qr.questionId);
  return <RevealScene view={view} top={<SongSign view={view} />} kicker={<>{questionOf(view) && `${questionOf(view)}: `}{q?.text}</>} answer={`${q ? symbolFor(q, qr.answer) : ''} ${qr.answer}`.trim()} rows={questionRows(view)} />;
}

/** Tomtesäcken vid svaret: lagens val, säckarna och valet att stanna eller fortsätta. */
function SackFacit({ view }: { view: PublicView }) {
  const left = useSackChoiceLeft(view);
  const q = view.questions?.[0];
  const a = q ? view.reveal?.questionAnswers?.[q.id] ?? '' : '';
  const asking = view.itemNo < view.itemCount && Object.values(view.sack ?? {}).some(r => r.canChoose);
  return (
    <RevealScene view={view} kicker={q?.text} answer={q ? `${symbolFor(q, a)} ${a}` : undefined} rows={resultRows(view).map(r => ({ ...r, sub: sackSub(view, r.teamId, !!left) }))}>
      {asking && <p className="sack-ask">Stanna eller fortsätta? Nästa fråga ger +{view.sackLadder?.[view.itemNo] ?? 0} p{left ? <span className="sack-clock" role="timer" aria-label={`${left} sekunder kvar att välja`}> · ⏱ {left} s</span> : null}</p>}
    </RevealScene>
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

/**
 * Finalen: ett lag i taget mitt på scenen, i tre takter (insatsen, svaret, domen). Laget står kvar tills nästa insats visas.
 * Ställningen bredvid räknas om vid domen; laget som är framme är markerat.
 */
export function FinalReveal({ view }: { view: PublicView }) {
  const rows = view.finalReveal ?? [];
  const board = [...view.teams].sort((a, b) => b.score - a.score || a.name.localeCompare(b.name, 'sv'));
  const now = view.finalWager;
  const row = now ? undefined : rows[rows.length - 1];
  const team = nameOf(view, now?.teamId ?? row?.teamId ?? '');
  const answer = now ? now.answer : row?.answer;
  const wager = now?.wager ?? row?.wager ?? 0;
  return (
    <div className="final-reveal">
      {team ? (
        <div key={team.id} className="final-stage" style={{ ['--team' as string]: colorHex(team.color) }}>
          <p className="final-no">Finalen · Lag {rows.length + (now ? 1 : 0)} av {view.teams.length}</p>
          <p className="final-team" style={{ fontSize: `calc(${fitText(team.name, 4.2, 48, 2, 0.8)} * var(--u))` }}>
            {team.mascot && <span aria-hidden>{mascotEmoji(team.mascot)} </span>}{team.name}
          </p>
          <p className="final-wager">Satsade <strong>{wager}</strong> poäng</p>
          {/* Raderna har sin plats från början, så att namnet inte hoppar när svaret och domen kommer. */}
          <p className="final-answer" style={{ fontSize: `calc(${fitText(answer || 'Inget svar', 3.6, 52, 2)} * var(--u))` }}>
            {answer !== undefined && <span>{answer ? `”${answer}”` : 'Inget svar'}</span>}
          </p>
          <p className={`final-verdict${row ? (row.correct ? ' final-right' : ' final-wrong') : ''}`}>
            {lastFinalAnswer(view) && <span className="final-decides">Nu avgörs det …</span>}
            {row && <span>{row.correct ? 'RÄTT!' : 'FEL!'} <b>{fmtPts(row.before, false)} → {fmtPts(row.after, false)}</b></span>}
          </p>
          {view.finalAnswer && <p className="final-facit">Rätt svar: <strong>{view.finalAnswer}</strong></p>}
        </div>
      ) : (
        <div className="final-stage">
          <p className="final-no">Finalen</p>
          <p className="final-team" style={{ fontSize: 'calc(4.2 * var(--u))' }}>Nu avslöjas svaren</p>
          <p className="final-question">{view.questions?.[0]?.text ?? taskText(view)}</p>
        </div>
      )}
      <ol className="final-board">
        {board.map(t => (
          <li key={t.id} className={t.id === team?.id ? 'fb-now' : rows.some(r => r.teamId === t.id) ? 'fb-shown' : ''} style={{ ['--team' as string]: colorHex(t.color) }}>
            <span className="fb-name" style={{ fontSize: `calc(${fitText(t.name, 1.9, 18.5, 2, 0.6, 1.2)} * var(--u))` }}>{t.name}</span> <strong className="fb-score">{fmtPts(t.score, false)}</strong>
          </li>
        ))}
      </ol>
    </div>
  );
}
