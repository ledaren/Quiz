import { cluePointsAt, type HostActionIn, type HostView, type Verdict } from '@julquiz/shared';
import { CHOICE_SYMBOLS } from './choices';
import { judgingOpen } from '../judging';
import { SackHost } from './Sack';
import { SnippetHost } from './Snippet';

type Act = (action: HostActionIn) => void;
const name = (v: HostView, id: string) => v.teams.find(t => t.id === id)?.name ?? '?';

/** Quizmasterns dömning, beroende på grentyp. */
export function HostJudge({ view, act }: { view: HostView; act: Act }) {
  const t = view.roundType;
  if (t === 'intro' && view.phase === 'buzzed' && view.buzzTeamId) {
    return (
      <section className="panel judge-buzz">
        <p className="buzzed-name">{name(view, view.buzzTeamId)} buzzade</p>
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
  if ((t === 'lyrics' || t === 'film' || t === 'final') && view.item?.questions && Object.keys(view.texts).length > 0) {
    const suggested = Object.entries(view.suggestions ?? {}).flatMap(([teamId, qs]) => Object.entries(qs).map(([questionId, verdict]) => ({ teamId, questionId, verdict })));
    return (
      <section className="panel">
        <h2>Svar</h2>
        {t === 'film' && judgingOpen(t, view.phase) && <p className="muted">Svaren rättas automatiskt mot filmens namn{view.item.accept?.length ? ` (och ${view.item.accept.join(', ')})` : ''}; småfel i stavningen räknas som rätt. Ändra det som inte stämmer.</p>}
        {suggested.length > 0 && judgingOpen(t, view.phase) && <>
          <p className="muted">Förslagen jämför orden med facit; småfel i stavningen räknas som rätt. Ändra det som inte stämmer.</p>
          <button type="button" className="btn" onClick={() => suggested.forEach(x => act({ type: 'judgeText', ...x }))}>Godkänn förslagen ({suggested.length})</button>
        </>}
        {view.item.questions.map(q => (
          <div key={q.id} className="judge-q">
            <p><strong>{q.text}</strong> <span className="muted">Facit: {q.answer}</span></p>
            <ul className="judge-list">
              {view.teams.filter(team => view.texts[team.id]?.[q.id] !== undefined).map(team => (
                <li key={team.id}>
                  <span className="judge-team">{team.name}{t === 'final' ? <span className="muted"> satsar {view.wagers[team.id] ?? 0}</span> : null}</span>
                  <span className="judge-answer">{view.texts[team.id][q.id] || '–'}</span>
                  {judgingOpen(t, view.phase)
                    ? <VerdictButtons half={t !== 'final'} value={view.judgments[team.id]?.[q.id]} suggested={view.suggestions?.[team.id]?.[q.id]} onPick={verdict => act({ type: 'judgeText', teamId: team.id, questionId: q.id, verdict })} />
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
  if (t === 'journey' && (view.phase === 'playing' || view.phase === 'revealed')) {
    const guesses = view.teams.filter(team => view.allClueGuesses[team.id]);
    return (
      <section className="panel">
        <h2>Gissningar</h2>
        {guesses.length === 0 && <p className="muted">Inga gissningar än.</p>}
        <ul className="judge-list">
          {guesses.map(team => {
            const g = view.allClueGuesses[team.id];
            return (
              <li key={team.id}>
                <span className="judge-team">{team.name}</span>
                <span className="judge-answer">{g.text} <span className="muted">ledtråd {g.step + 1} · {cluePointsAt(view.cluePoints ?? [0], g.step)} p</span></span>
                {g.verdict ? <em className={g.verdict === 'right' ? 'ok' : 'nok'}>{g.verdict === 'right' ? 'Rätt' : 'Fel'}</em> : (
                  <span className="row">
                    <button className="btn-mini btn-right" aria-label={`Rätt för ${team.name}`} onClick={() => act({ type: 'judgeClue', teamId: team.id, correct: true })}>✓</button>
                    <button className="btn-mini btn-wrong" aria-label={`Fel för ${team.name}`} onClick={() => act({ type: 'judgeClue', teamId: team.id, correct: false })}>✗</button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    );
  }
  if (t === 'timeline' && (view.phase === 'answering' || view.phase === 'revealed' || Object.keys(view.placements).length)) {
    return (
      <section className="panel">
        <h2>Placeringar</h2>
        <ul className="judge-list">
          {view.teams.map(team => {
            const tl = view.timelines[team.id] ?? [];
            const slot = view.placements[team.id];
            const where = slot === undefined ? 'inte placerad' : slot === 0 ? `före ${tl[0]}` : slot === tl.length ? `efter ${tl[tl.length - 1]}` : `mellan ${tl[slot - 1]} och ${tl[slot]}`;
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
    case 'questions': case 'lyrics': case 'film': case 'final': case 'sack': return view.texts[teamId] ? '✓' : view.phase === 'answering' ? '…' : '';
    case 'timeline': return view.placements[teamId] !== undefined ? '✓' : view.phase === 'answering' ? '…' : '';
    case 'journey': case 'snippet': return view.allClueGuesses[teamId] ? '✓' : '';
    case 'intro': return view.lockedOut.includes(teamId) ? 'ute' : view.buzzTeamId === teamId ? 'BUZZ' : '';
    default: return '';
  }
}
