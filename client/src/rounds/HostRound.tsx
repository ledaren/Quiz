import { cluePointsAt, type HostActionIn, type HostView, type Verdict } from '@julquiz/shared';
import { CHOICE_SYMBOLS } from './choices';
import { judgingOpen } from '../judging';
import { hasWritten } from '../earlyClose';
import { diffWords } from '../wordDiff';
import { BUZZ_ANSWER_S, useBuzzClock } from '../buzzClock';
import { guessLine, slotLabel, slotLetter } from '../timeline';
import { SackHost } from './Sack';
import { SnippetHost } from './Snippet';

type Act = (action: HostActionIn) => void;
const name = (v: HostView, id: string) => v.teams.find(t => t.id === id)?.name ?? '?';

/** Quizmasterns dömning, beroende på grentyp. */
/** Quizmastern ser samma klocka som TV:n, men dömer själv när tiden är ute. */
function HostBuzzClock({ view }: { view: HostView }) {
  const left = useBuzzClock(`${view.roundNo}-${view.itemNo}-${view.buzzTeamId}-${view.lockedOut.length}`) ?? BUZZ_ANSWER_S;
  return <span className={`buzz-clock-host${left === 0 ? ' buzz-clock-out' : ''}`} role="timer">{left > 0 ? `${left} s` : 'Tiden är ute – döm'}</span>;
}

export function HostJudge({ view, act }: { view: HostView; act: Act }) {
  const t = view.roundType;
  if (t === 'intro' && view.phase === 'buzzed' && view.buzzTeamId) {
    return (
      <section className="panel judge-buzz">
        <p className="buzzed-name">{name(view, view.buzzTeamId)} buzzade <HostBuzzClock view={view} /></p>
        {view.item && <>
          <p className="judge-title">{view.item.title}</p>
          <p className="muted">Artist: {view.item.artist}</p>
        </>}
        <p className="muted">Titeln räcker för rätt{(view.introPoints?.artistBonus ?? 0) > 0 ? '; säger de artisten också blir det bonus' : ''}. Musiken är pausad.</p>
      </section>
    );
  }
  if (t === 'sack' && (view.phase === 'answering' || view.phase === 'revealed' || view.phase === 'playing')) return <SackHost view={view} />;
  if (t === 'questions' && view.item?.questions && (view.phase === 'answering' || view.phase === 'revealed' || Object.keys(view.texts).length > 0)) {
    // Flerval rättas automatiskt: quizmastern ser bara vad lagen valt.
    // En fråga i taget: bara aktuell fråga tills låtens facit.
    const shownIds = new Set((view.questions ?? []).map(q => q.id));
    const answered = view.phase === 'revealed' ? Object.keys(view.texts).length : view.answeredTeamIds.length;
    return (
      <section className="panel">
        <h2>Svar <span className="muted">{answered} av {view.teams.length} lag har svarat</span></h2>
        {view.item.questions.filter(q => shownIds.has(q.id)).map(q => {
          const choices = view.questions?.find(x => x.id === q.id)?.choices ?? [];
          return (
            <div key={q.id} className="judge-q">
              <p><strong>{q.text}</strong> <span className="muted">Rätt svar: {q.answer}</span></p>
              <ul className="judge-list">
                {view.teams.filter(team => view.texts[team.id]?.[q.id] !== undefined).map(team => {
                  const a = view.texts[team.id][q.id];
                  const i = choices.indexOf(a);
                  return (
                    <li key={team.id}>
                      <span className="judge-team">{team.name}</span>
                      <span className="judge-answer">{i >= 0 ? `${CHOICE_SYMBOLS[i]} ` : ''}{a}</span>
                      <em className={a === q.answer ? 'ok' : 'nok'}>{a === q.answer ? 'Rätt' : 'Fel'}</em>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>
    );
  }
  if (view.thread?.step && view.threadKey) {
    const { answer, guesses } = view.threadKey;
    return (
      <section className="panel">
        <h2>Döm den röda tråden</h2>
        <p><strong>Svar: {answer}</strong></p>
        {view.thread.step === 'guess' && <p className="muted">Säkra träffar är redan godkända. En tråd kan sägas på många sätt: läs resten och döm.</p>}
        <ul className="judge-list">
          {view.teams.map(team => {
            const g = guesses[team.id];
            return (
              <li key={team.id}>
                <span className="judge-team">{team.name}</span>
                <span className={`judge-answer${g ? '' : ' muted'}`}>{g?.text ?? (view.phase === 'answering' ? 'Har inte gissat än' : 'Ingen gissning')}</span>
                {g && <VerdictButtons half={false} value={g.verdict} onPick={v => act({ type: 'judgeThread', teamId: team.id, correct: v === 'right' })} />}
              </li>
            );
          })}
        </ul>
      </section>
    );
  }
  if ((t === 'lyrics' || t === 'film' || t === 'final' || t === 'thread') && view.item?.questions && Object.keys(view.texts).length > 0) {
    const suggested = Object.entries(view.suggestions ?? {}).flatMap(([teamId, qs]) => Object.entries(qs).map(([questionId, verdict]) => ({ teamId, questionId, verdict })));
    return (
      <section className="panel">
        <h2>Svar</h2>
        {t === 'final' && judgingOpen(t, view.phase) && <p className="muted">Svaren rättas automatiskt mot facit{view.item.accept?.length ? ` (och ${view.item.accept.join(', ')})` : ''}; småfel i stavningen räknas som rätt. Ändra det som inte stämmer innan du avslöjar.</p>}
        {t === 'film' && judgingOpen(t, view.phase) && <p className="muted">Svaren rättas automatiskt mot filmens namn{view.item.accept?.length ? ` (och ${view.item.accept.join(', ')})` : ''}; småfel i stavningen räknas som rätt. Ändra det som inte stämmer.</p>}
        {t === 'thread' && judgingOpen(t, view.phase) && <p className="muted">Svaren rättas automatiskt mot titeln{view.item.accept?.length ? ` (och ${view.item.accept.join(', ')})` : ''}; småfel i stavningen räknas som rätt. Ändra det som inte stämmer.</p>}
        {suggested.length > 0 && judgingOpen(t, view.phase) && <>
          <p className="muted">Förslagen jämför orden med facit; småfel i stavningen räknas som rätt.{t === 'lyrics' ? ' Ord som inte står i facit är markerade.' : ''} Ändra det som inte stämmer.</p>
          <button type="button" className="btn" onClick={() => suggested.forEach(x => act({ type: 'judgeText', ...x }))}>Godkänn förslagen ({suggested.length})</button>
        </>}
        {view.item.questions.map(q => (
          <div key={q.id} className="judge-q">
            <p><strong>{q.text}</strong> <span className="muted">Facit: {q.answer}</span></p>
            <ul className="judge-list">
              {view.teams.filter(team => view.texts[team.id]?.[q.id] !== undefined).map(team => (
                <li key={team.id}>
                  <span className="judge-team">{team.name}{t === 'final' ? <span className="muted"> satsar {view.wagers[team.id] ?? 0}</span> : null}</span>
                  <span className="judge-answer">{t === 'lyrics' && view.texts[team.id][q.id] && q.answer
                    // Fortsätt texten: ord som inte finns i facit är markerade, så att ett "nästan rätt" syns.
                    ? diffWords(q.answer, view.texts[team.id][q.id]).map((w, i) => w.off ? <mark key={i} className="word-off">{w.text}</mark> : <span key={i}>{w.text}</span>)
                    : view.texts[team.id][q.id] || '–'}</span>
                  {judgingOpen(t, view.phase)
                    ? <VerdictButtons half={t !== 'final' && t !== 'thread'} value={view.judgments[team.id]?.[q.id]} suggested={view.suggestions?.[team.id]?.[q.id]} onPick={verdict => act({ type: 'judgeText', teamId: team.id, questionId: q.id, verdict })} />
                    : <span className={`verdict verdict-${view.judgments[team.id]?.[q.id] ?? 'wrong'} on`}>{view.judgments[team.id]?.[q.id] === 'right' ? 'Rätt' : 'Fel'}</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    );
  }
  if (t === 'snippet' && (view.phase === 'playing' || view.phase === 'revealed')) return <SnippetHost view={view} act={act} />;
  if (t === 'journey' && (view.phase === 'playing' || view.phase === 'revealed')) return <SnippetHost view={view} act={act} />;
  if (t === 'timeline' && (view.phase === 'answering' || view.phase === 'revealed' || Object.keys(view.placements).length)) {
    return (
      <section className="panel">
        <h2>Lagens luckor</h2>
        <ul className="judge-list">
          {view.teams.map(team => {
            const slot = view.placements[team.id];
            const where = slot === undefined ? 'inget svar' : `${slotLetter(slot)}: ${slotLabel(guessLine(view), slot)}`;
            return <li key={team.id}><span className="judge-team">{team.name}</span><span className="judge-answer">{where}</span></li>;
          })}
        </ul>
      </section>
    );
  }
  return null;
}

/** Rätt/Halv/Fel; finalen döms bara Rätt eller Fel. */
function VerdictButtons({ value, onPick, half = true, suggested }: { value?: Verdict; onPick: (v: Verdict) => void; half?: boolean; suggested?: Verdict }) {
  const opts: [Verdict, string][] = half ? [['right', 'Rätt'], ['half', 'Halv'], ['wrong', 'Fel']] : [['right', 'Rätt'], ['wrong', 'Fel']];
  return (
    <span className="verdicts" role="group" aria-label="Dom">
      {opts.map(([v, label]) => (
        <button key={v} type="button" className={`verdict verdict-${v}${value === v ? ' on' : ''}${!value && suggested === v ? ' suggested' : ''}`} aria-pressed={value === v}
          aria-label={!value && suggested === v ? `${label} (förslag)` : undefined} onClick={() => onPick(v)}>{label}</button>
      ))}
    </span>
  );
}

/** Svaret ett lag gett på aktuell låt, för laglistan. */
export function teamAnswerText(view: HostView, teamId: string): string {
  switch (view.roundType) {
    case 'nearYear': {
      const a = view.answers[teamId];
      if (a === undefined) return view.phase === 'answering' ? '…' : '';
      const p = view.awards?.[teamId];
      return p ? `${a} (+${p})` : String(a);
    }
    // Fritext: ✎ skrivit (sparat) eller ✓ klara (tryckt Vi är klara), samma ord som TV:n och stängknappen.
    case 'lyrics': case 'film': case 'final': case 'thread':
      if (view.phase === 'answering') return view.answeredTeamIds.includes(teamId) ? '✓ klara' : hasWritten(view, teamId) ? '✎ skrivit' : '…';
      return (view.thread?.step ? view.threadKey?.guesses[teamId] : view.texts[teamId]) ? '✓' : '';
    case 'questions': case 'sack': return view.texts[teamId] ? '✓' : view.phase === 'answering' ? '…' : '';
    case 'timeline': return view.placements[teamId] !== undefined ? '✓' : view.phase === 'answering' ? '…' : '';
    case 'journey': case 'snippet': return view.allClueGuesses[teamId] ? '✓' : '';
    case 'intro': return view.lockedOut.includes(teamId) ? 'ute' : view.buzzTeamId === teamId ? 'BUZZ' : '';
    default: return '';
  }
}
