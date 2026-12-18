import { useEffect, useRef, useState, type ReactElement } from 'react';
import { cluePointsAt, itemNet, type TeamView } from '@julquiz/shared';
import { grinchTouched, netLine } from '../netPoints';
import YearSlider from '../components/YearSlider';
import { rangeFor } from '../yearSlider';
import { fmtPts } from './Powerups';
import { ChoiceAnswers, ChoiceResult } from './choices';
import { lastClueWarning, pointsLabel } from '../taskText';
import { BUZZ_ANSWER_S, buzzClockText, useBuzzClock } from '../buzzClock';
import { SackAnswer, SackReveal } from './Sack';
import { secs, SnippetGuess } from './Snippet';

type Act = (action: Record<string, unknown>) => Promise<unknown>;

export const RULE_TEXT: Record<string, string> = {
  intro: 'Buzza så fort ni känner igen låten och säg titeln. Säger ni artisten också blir det bonus.',
  questions: 'Frågorna kommer en i taget medan låten spelar. Välj rätt av fyra alternativ – svaret låses direkt.',
  lyrics: 'Musiken stannar mitt i en rad. Ha mobilen redo – svarsrutan öppnas i samma stund som musiken tystnar, och då skriver ni hur raden fortsätter.',
  timeline: 'Var hör låten hemma på er tidslinje – före, mellan eller efter åren ni har? Rätt plats lägger till året på er linje.',
  film: 'Titta på bilden på TV:n och skriv vilken film den är från. Prata ihop er i laget – musiken spelar så att ingen hör er.',
  nearYear: 'Gissa vilket år den här inspelningen kom ut. Ni kan svara medan låten spelar. Ju närmare, desto fler poäng – och laget som kommer närmast får bonus.',
  journey: 'Ledtrådar en i taget, svåraste först. Bromsa när ni vet – ju tidigare, desto fler poäng. Bara en gissning.',
  final: 'Ni ser kategorin nu – satsa innan quizmastern visar frågan.',
  snippet: 'Låten spelas i allt längre klipp. Skriv titeln så tidigt ni vågar – ju kortare klipp, desto fler poäng. Ni har bara en gissning per låt.',
  sack: 'Frågorna blir svårare och potten i säcken växer. Efter varje rätt svar väljer ni: stanna och ta hem potten, eller fortsätta. Ett fel svar tömmer säcken.',
};

/** Regeltext för rundan med rundans poäng på en egen rad. */
export const ruleText = (v: { roundType: string; scoring?: string }) =>
  [RULE_TEXT[v.roundType], v.scoring].filter(Boolean).join('\n');

/** Den aktiva delen av lagets mobil, beroende på grentyp och fas. */
export function TeamRound({ view, act, secondsLeft }: { view: TeamView; act: Act; secondsLeft?: number }) {
  const t = view.roundType;
  if (t === 'intro' && (view.phase === 'playing' || view.phase === 'buzzed')) return <Buzz view={view} act={act} />;
  if (t === 'journey' && view.phase === 'playing') return <ClueGuessForm view={view} act={act} />;
  if (t === 'snippet' && view.phase === 'playing') return <SnippetGuess view={view} act={act} />;
  if (t === 'questions' && view.phase === 'playing' && (view.questionReveal || view.myTexts?.[view.questions?.[0]?.id ?? ''] !== undefined)) return <ChoiceResult view={view} />;
  if (view.phase !== 'answering') return null;
  const head = <p className="answer-head">{t === 'timeline' ? 'Var hör låten hemma?' : t === 'nearYear' ? 'Gissa året' : t === 'questions' || t === 'sack' ? 'Välj svar' : 'Ert svar'} <span className="countdown-small">{secondsLeft} s</span></p>;
  if (t === 'sack') return <SackAnswer view={view} act={act} head={head} />;
  if (t === 'nearYear') {
    return (
      <section className="answer">
        {head}
        <YearSlider range={rangeFor(view.yearRange, view.myFifty?.decade)} initial={view.myAnswer} locked={view.myAnswer} onSubmit={year => act({ type: 'submitYear', year }).then(() => {})} />
        <p className="sent">{view.myAnswer ? 'Ni kan ändra tills tiden är ute. Har alla lag svarat blir det 5 sekunder kvar.' : 'Inget svar låst än – utan svar blir det inga poäng.'}</p>
        {view.scoring && <p className="muted scoring-line">{view.scoring}</p>}
      </section>
    );
  }
  if (t === 'questions') return <section className="answer">{head}<ChoiceAnswers view={view} act={act} /></section>;
  if (t === 'lyrics' || t === 'film' || t === 'final') return <section className="answer">{head}<TextAnswers view={view} act={act} /></section>;
  if (t === 'timeline') return <section className="answer">{head}<TimelinePlacer view={view} act={act} /></section>;
  return null;
}

/**
 * Utelåst efter en fel buzz. "−1 p" står bara när poängen faktiskt dras: ett lag utan poäng förlorar inget,
 * och då ska mobilen inte säga något annat än facit.
 */
export function lockedText(view: Pick<TeamView, 'myWrongBuzz' | 'myWrongCost'>): string {
  if (!view.myWrongBuzz) return 'Ni får vänta till nästa låt.';
  return view.myWrongCost ? `Fel svar (−${fmtPts(view.myWrongCost, false)} p) – ni är utelåsta resten av låten.` : 'Fel – ni är utelåsta resten av låten.';
}

/** Mobilen hos laget som buzzat: samma klocka som TV:n. */
function BuzzClock({ view }: { view: TeamView }) {
  const left = useBuzzClock(`${view.roundNo}-${view.itemNo}-${view.buzzTeamId}-${view.lockedOut.length}`) ?? BUZZ_ANSWER_S;
  return <p className={`buzz-clock${left === 0 ? ' buzz-clock-out' : ''}`} role="timer">{buzzClockText(left)}</p>;
}

function Buzz({ view, act }: { view: TeamView; act: Act }) {
  const [error, setError] = useState('');
  const me = view.me.id;
  const bonus = view.introPoints?.artistBonus ?? 0;
  if (view.buzzTeamId === me) return <section className="wait"><h2>Ni buzzade!</h2><BuzzClock view={view} /><p>Säg titeln högt{bonus > 0 ? ` – och artisten för +${bonus} p` : ''}.</p></section>;
  const locked = view.lockedOut.includes(me);
  const taken = !!view.buzzTeamId;
  const other = view.teams.find(x => x.id === view.buzzTeamId)?.name;
  return (
    <section className="buzz-wrap">
      <button className="buzz" disabled={locked || taken} onClick={() => act({ type: 'buzz' }).catch(e => setError((e as Error).message))}>
        {locked ? 'Utelåsta' : taken ? `${other} svarar` : 'BUZZ'}
      </button>
      {locked && <p className="sent">{lockedText(view)}</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

/** Knappen i fritext: grå uppmaning när rutan är tom, annars Vi är klara!, och efteråt Klara ✓. */
export function textButtonLabel(t: TeamView['roundType'], questions: number, hasText: boolean, ready: boolean): string {
  if (!hasText) return t === 'lyrics' ? 'Skriv er rad' : questions > 1 ? 'Skriv era svar' : 'Skriv ert svar';
  return ready ? 'Klara ✓ – väntar på de andra' : 'Vi är klara!';
}

function TextAnswers({ view, act }: { view: TeamView; act: Act }) {
  const qs = view.questions ?? [];
  const [texts, setTexts] = useState<Record<string, string>>(view.myTexts ?? {});
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const sent = view.myTexts ?? {};
  const changed = qs.some(q => (texts[q.id] ?? '') !== (sent[q.id] ?? ''));
  const submit = async (done = false) => {
    setSending(true); setError('');
    try { await act({ type: 'submitTexts', texts, ...(done ? { done: true } : {}) }); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  const ready = (view.readyTeamIds ?? []).includes(view.me.id);
  // Det som skrivits sparas av sig självt efter en kort paus, så att inget går förlorat när tiden tar slut.
  useEffect(() => {
    if (!changed) return;
    const t = setTimeout(() => { void submit(); }, 900);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [texts]);
  // Rutan försvinner när svaren stängs. Det som inte hunnit sparas skickas då; servern tar emot det en kort stund.
  const unsent = useRef<() => void>(undefined);
  unsent.current = changed ? () => { act({ type: 'submitTexts', texts }).catch(() => { /* för sent, eller utan nät */ }); } : undefined;
  useEffect(() => () => unsent.current?.(), []);
  const any = Object.values(sent).some(Boolean);
  return (
    <form className="stack" onSubmit={e => { e.preventDefault(); void submit(); }}>
      {qs.map(q => (
        <label key={q.id} className="field">
          <span>{q.text} <small className="q-pts-phone">{pointsLabel(view, q.points)}</small></span>
          {view.myFifty?.options?.[q.id] && <span className="fifty-lead">50/50: ett av de här två är rätt – tryck för att välja.</span>}
          {view.myFifty?.options?.[q.id] && (
            <span className="fifty-options" role="group" aria-label="50/50-alternativ">
              {view.myFifty.options[q.id].map(o => (
                <button key={o} type="button" className={`verdict${texts[q.id] === o ? ' on' : ''}`} aria-pressed={texts[q.id] === o} onClick={() => setTexts({ ...texts, [q.id]: o })}>{o}</button>
              ))}
            </span>
          )}
          <input value={texts[q.id] ?? ''} maxLength={200} onChange={e => setTexts({ ...texts, [q.id]: e.target.value })} autoComplete="off" />
        </label>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
      {/* Två lägen: tom ruta (grå knapp) eller text (Vi är klara!). Det skrivna sparas av sig självt, så ingen Spara-knapp. */}
      {(() => {
        const label = textButtonLabel(view.roundType, qs.length, qs.some(q => (texts[q.id] ?? '').trim() !== ''), ready && !changed);
        return <button type="button" className={`btn btn-big${ready && !changed ? ' btn-done' : ''}`} disabled={sending || label !== 'Vi är klara!'} onClick={() => void submit(true)}>{label}</button>;
      })()}
      <p className="sent">{changed ? 'Sparas automatiskt …'
        : ready ? 'När alla lag är klara blir det 5 sekunder kvar. Ni kan fortfarande ändra.'
        : any ? 'Sparat ✓ – tryck Klara när ni är nöjda.'
        : 'Svaren sparas automatiskt medan ni skriver.'}</p>
    </form>
  );
}

/** Bromsknappen: med joker står det laget faktiskt får, så att beslutet fattas på rätt siffra. */
export const brakeLabel = (pts: number, joker: boolean) => (joker ? `Dra i bromsen! (${pts * 2} p med joker)` : `Dra i bromsen! (${pts} p)`);

/** Luckans text: "Före 1957", "Mellan 1957 och 1971" eller "Efter 1971". */
export const slotLabel = (years: number[], i: number) =>
  i === 0 ? `Före ${years[0]}` : i === years.length ? `Efter ${years[years.length - 1]}` : `Mellan ${years[i - 1]} och ${years[i]}`;

/**
 * Tidslinjen. Vid facit: `fresh` är platsen där det nya kortet just lades in (glider in),
 * `miss` ett felplacerat kort, överstruket där laget lade det.
 */
export function TimelineList({ years, slots, picked, onPick, fresh, miss }: {
  years: number[]; slots?: boolean; picked?: number; onPick?: (slot: number) => void;
  fresh?: number; miss?: { slot: number; year: number };
}) {
  const items: ReactElement[] = [];
  for (let i = 0; i <= years.length; i++) {
    if (miss?.slot === i) items.push(<li key="miss" className="card-year card-miss" aria-label={`${miss.year}, fel plats`}><s>{miss.year}</s></li>);
    if (slots) {
      items.push(
        <li key={`s${i}`}>
          <button type="button" className={`slot-btn${picked === i ? ' picked' : ''}`} onClick={() => onPick?.(i)} aria-pressed={picked === i}>
            {slotLabel(years, i)}{picked === i ? ' ✓' : ''}
          </button>
        </li>,
      );
    }
    if (i < years.length) items.push(<li key={`y${i}`} className={`card-year${fresh === i ? ' card-fresh' : ''}`}>{years[i]}</li>);
  }
  return <ol className={`timeline${slots ? ' timeline-pick' : ''}`}>{items}</ol>;
}

function TimelinePlacer({ view, act }: { view: TeamView; act: Act }) {
  const [error, setError] = useState('');
  const years = view.timelines[view.me.id] ?? [];
  const pick = (slot: number) => { setError(''); act({ type: 'place', slot }).catch(e => setError((e as Error).message)); };
  return (
    <>
      <TimelineList years={years} slots picked={view.myPlacement} onPick={pick} />
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

/** Tidslinjens facit: var kortet landade, eller var laget felaktigt lade det. */
export function revealMarks(r: { winners: string[]; placements?: Record<string, number>; year?: number } | undefined, teamId: string): { fresh?: number; miss?: { slot: number; year: number } } {
  const slot = r?.placements?.[teamId];
  if (!r || slot === undefined || r.year === undefined) return {};
  return r.winners.includes(teamId) ? { fresh: slot } : { miss: { slot, year: r.year } };
}

/** Poängen en gissning på ett visst steg är värd. */
export const clueStepPoints = (v: { cluePoints?: number[] }, step: number) => cluePointsAt(v.cluePoints ?? [0], step);

/** Vart är vi på väg: ledtrådarna hittills och en enda gissning, låst vid stegets poäng. */
function ClueGuessForm({ view, act }: { view: TeamView; act: Act }) {
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { setText(''); setError(''); }, [view.itemNo]);
  const mine = view.myClueGuess;
  const pts = view.cluePointsNow ?? 0;
  const submit = async () => {
    setSending(true); setError('');
    try { await act({ type: 'guessClue', text }); } catch (e) { setError((e as Error).message); } finally { setSending(false); }
  };
  return (
    <section className="answer">
      <p className="answer-head">Resmål {view.itemNo} av {view.itemCount} <span className="countdown-small">{pts} p</span></p>
      <p className="muted">Ledtråd {(view.clueStep ?? 0) + 1} av {view.clueCount}</p>
      <ol className="clue-lines clue-lines-small">{(view.clues ?? []).map((c, i) => <li key={i}>{c}</li>)}</ol>
      {mine ? <p className="sent">Ni drog i bromsen på {clueStepPoints(view, mine.step)} p och gissade <strong>{mine.text}</strong>. Svaret avslöjas när resan är slut.</p> : (
        <form className="stack" onSubmit={e => { e.preventDefault(); if (text.trim()) void submit(); }}>
          {lastClueWarning(view) ? <p className="clue-last">{lastClueWarning(view)}</p> : <p className="muted">Skriv resmålet och dra i bromsen för {pts} p – ni har bara en gissning.</p>}
          <input value={text} onChange={e => setText(e.target.value)} maxLength={120} placeholder="Vart är vi på väg?" aria-label="Er gissning" autoComplete="off" />
          <button className="btn btn-big btn-brake" disabled={sending || !text.trim()}>{brakeLabel(pts, view.jokers.includes(view.me.id) && !view.final)}</button>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  );
}

/**
 * Vad laget fick på låten, netto: "+3 poäng!", eller med Grinchens del uträknad ("+3 −3 😈 = 0 poäng"),
 * så att ett bestulet lag inte läser "+3" och Grinchen inte läser "Inga poäng" när den just stal.
 */
function pointsText(n: ReturnType<typeof itemNet>): string {
  if (!n.own && !grinchTouched(n)) return 'Inga poäng den här gången.';
  if (!grinchTouched(n)) return `${fmtPts(n.own)} poäng${n.own > 0 ? '!' : ''}`;
  return `${netLine(n)} poäng${n.net > 0 ? '!' : ' på den här låten.'}`;
}

/**
 * Fick laget bara halv poäng (inget helt rätt)? Då heter det "Halvrätt!", inte "Rätt!" – annars tror laget
 * att quizmastern snålade när poängen blir hälften.
 */
export function onlyHalf(verdicts: Record<string, string> | undefined): boolean {
  const vs = Object.values(verdicts ?? {});
  return vs.includes('half') && !vs.includes('right');
}

/** Lagets resultat vid facit, per grentyp. */
export function TeamReveal({ view, act }: { view: TeamView; act?: Act }) {
  const r = view.reveal!;
  const me = view.me.id;
  const award = view.myAward;
  const right = !!award && award > 0;
  // En kort vibration när laget fick poäng, en gång per facit.
  useEffect(() => {
    if (!right) return;
    try { navigator.vibrate?.([60, 40, 120]); } catch { /* inte alla webbläsare */ }
  }, [right, view.roundNo, view.itemNo]);
  const t = view.roundType;
  if (t === 'sack' && act) return <SackReveal view={view} act={act} />;
  const winner = r.winners[0] ? view.teams.find(x => x.id === r.winners[0]) : undefined;
  const off = view.myAnswer !== undefined ? Math.abs(view.myAnswer - r.year) : undefined;
  let line: string;
  const closest = t === 'nearYear' && !!r.closest?.includes(me);
  if (t === 'nearYear') line = view.myAnswer ? `Ni gissade ${view.myAnswer}${off ? ` – ${off} år fel` : ' – exakt rätt!'}.${closest ? ' Närmast av alla!' : ''}` : 'Ni hann inte svara.';
  else if (t === 'intro') {
    const who = right ? (view.buzzArtist ? 'Ni tog den – med artisten!' : 'Ni tog den!') : winner ? `${winner.name} tog den.` : 'Ingen kunde den.';
    line = award && award < 0 ? `${who} Er fel buzz kostade ${-award} p.` : who;
  }
  else if (t === 'timeline') line = r.placements?.[me] === undefined ? 'Ni placerade inte låten.' : award ? 'Rätt placerad – kortet är ert!' : 'Fel plats den här gången.';
  else if (t === 'snippet') {
    const g = view.myClueGuess;
    line = !g ? 'Ni gissade inte på den här låten.' : `Ni gissade ${g.text} efter ${secs(view.snippetSteps?.[g.step] ?? 0)}.`;
  }
  else if (t === 'journey') {
    const g = view.myClueGuess;
    line = !g ? 'Ni gissade inte på det här resmålet.'
      : `Ni drog i bromsen på ledtråd ${g.step + 1} (${clueStepPoints(view, g.step)} p) och gissade ${g.text}.`;
  }
  else line = (view.questions ?? []).map(q => `${q.text} ${r.questionAnswers?.[q.id] ?? ''}`).join(' · ');
  // Ordet i guldet: "Rätt!" bara när det verkligen var rätt.
  const fullHouse = t === 'questions' && !!r.fullHouse?.includes(me);
  const burst = t === 'nearYear' ? (off === 0 ? 'Exakt!' : closest ? 'Närmast!' : 'Nära!') : fullHouse ? 'Fullt hus!' : onlyHalf(r.judgments?.[me]) ? 'Halvrätt!' : 'Rätt!';
  const leadsWithYear = t === 'nearYear' || t === 'timeline';
  return (
    <section className="reveal-mini">
      {right && <p className="right-burst" aria-hidden>{burst}</p>}
      {leadsWithYear ? <>
        <p className="facit-year">{r.year}</p>
        <p className="facit-song">{r.artist} – {r.title}</p>
      </> : <>
        <p className="facit-title">{r.title}</p>
        {r.artist && <p className="result">{r.artist}{r.year ? ` (${r.year})` : ''}</p>}
      </>}
      {line && <p className="result">{line}</p>}
      {fullHouse && <p className="result">Alla rätt på låten – bonus!</p>}
      {t === 'final' && <p className="result">Insats: {view.myWager ?? 0} poäng</p>}
      {!(t === 'journey' && view.myClueGuess && !view.myClueGuess.verdict) && <p className="result">{pointsText(itemNet(r.grinch, me, award ?? 0))}</p>}
      {t === 'timeline' && <TimelineList years={view.timelines[me] ?? []} {...revealMarks(r, me)} />}
    </section>
  );
}

/** Finalen i mobilen: vänta på TV:n tills det egna laget avslöjats, sedan resultatet. */
export function TeamFinalReveal({ view }: { view: TeamView }) {
  const row = view.finalReveal?.find(r => r.teamId === view.me.id);
  const left = view.teams.length - (view.finalReveal?.length ?? 0);
  if (!row) {
    return (
      <section className="wait">
        <h2>Finalen</h2>
        <p>Titta på TV:n – vi avslöjar lag för lag</p>
        {left > 0 && <p className="muted">{left} lag kvar att avslöja</p>}
      </section>
    );
  }
  return (
    <section className="reveal-mini">
      {row.correct && <p className="right-burst" aria-hidden>Rätt!</p>}
      {!row.correct && <p className="facit-title">Fel svar</p>}
      <p className="result">Ert svar: {row.answer || '–'}</p>
      {view.finalAnswer && <p className="result">Rätt svar: <strong>{view.finalAnswer}</strong></p>}
      <p className="result">Insats {row.wager} · {fmtPts(row.before, false)} → <strong>{fmtPts(row.after, false)}</strong> poäng</p>
    </section>
  );
}
