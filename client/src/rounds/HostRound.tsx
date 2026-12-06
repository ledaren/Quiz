import { cluePointsAt, type HostActionIn, type HostView, type Verdict } from '@julquiz/shared';

type Act = (action: HostActionIn) => void;
const name = (v: HostView, id: string) => v.teams.find(t => t.id === id)?.name ?? '?';

/** Quizmasterns dömning, beroende på grentyp. */
export function HostJudge({ view, act }: { view: HostView; act: Act }) {
  const t = view.roundType;
  if (t === 'intro' && view.phase === 'buzzed' && view.buzzTeamId) {
    return (
      <section className="panel judge-buzz">
        <p className="buzzed-name">{name(view, view.buzzTeamId)} buzzade</p>
        <div className="row">
          <button className="btn btn-right" onClick={() => act({ type: 'judgeBuzz', correct: true })}>Rätt</button>
          <button className="btn btn-wrong" onClick={() => act({ type: 'judgeBuzz', correct: false })}>Fel</button>
        </div>
      </section>
    );
  }
  if ((t === 'questions' || t === 'lyrics' || t === 'film') && view.item?.questions && Object.keys(view.texts).length > 0) {
    return (
      <section className="panel">
        <h2>Svar</h2>
        {view.item.questions.map(q => (
          <div key={q.id} className="judge-q">
            <p><strong>{q.text}</strong> <span className="muted">Facit: {q.answer}</span></p>
            <ul className="judge-list">
              {view.teams.filter(team => view.texts[team.id]?.[q.id] !== undefined).map(team => (
                <li key={team.id}>
                  <span className="judge-team">{team.name}</span>
                  <span className="judge-answer">{view.texts[team.id][q.id] || '–'}</span>
                  <VerdictButtons value={view.judgments[team.id]?.[q.id]} onPick={verdict => act({ type: 'judgeText', teamId: team.id, questionId: q.id, verdict })} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>
    );
  }
  if (t === 'thread') {
    const guesses = view.allThreadGuesses.map((g, i) => ({ ...g, i }));
    return (
      <section className="panel">
        <h2>Röda tråden: <span className="muted">{view.threadAnswer}</span></h2>
        {guesses.length === 0 && <p className="muted">Inga gissningar än.</p>}
        <ul className="judge-list">
          {guesses.slice().reverse().map(g => (
            <li key={g.i}>
              <span className="judge-team">{name(view, g.teamId)}</span>
              <span className="judge-answer">Låt {g.itemIndex + 1}: {g.text}</span>
              {g.verdict ? <em className={g.verdict === 'right' ? 'ok' : 'nok'}>{g.verdict === 'right' ? 'Rätt' : 'Fel'}</em> : (
                <span className="row">
                  <button className="btn-mini btn-right" aria-label="Rätt" onClick={() => act({ type: 'judgeThread', guessIndex: g.i, correct: true })}>✓</button>
                  <button className="btn-mini btn-wrong" aria-label="Fel" onClick={() => act({ type: 'judgeThread', guessIndex: g.i, correct: false })}>✗</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    );
  }
  if (t === 'clues' && (view.phase === 'playing' || view.phase === 'revealed')) {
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

function VerdictButtons({ value, onPick }: { value?: Verdict; onPick: (v: Verdict) => void }) {
  const opts: [Verdict, string][] = [['right', 'Rätt'], ['half', 'Halv'], ['wrong', 'Fel']];
  return (
    <span className="verdicts" role="group" aria-label="Dom">
      {opts.map(([v, label]) => (
        <button key={v} type="button" className={`verdict verdict-${v}${value === v ? ' on' : ''}`} aria-pressed={value === v} onClick={() => onPick(v)}>{label}</button>
      ))}
    </span>
  );
}

/** Svaret ett lag gett på aktuell låt, för laglistan. */
export function teamAnswerText(view: HostView, teamId: string): string {
  switch (view.roundType) {
    case 'year': return view.answers[teamId] !== undefined ? String(view.answers[teamId]) : view.phase === 'answering' ? '…' : '';
    case 'nearYear': {
      const a = view.answers[teamId];
      if (a === undefined) return view.phase === 'answering' ? '…' : '';
      const p = view.awards?.[teamId];
      return p ? `${a} (+${p})` : String(a);
    }
    case 'questions': case 'lyrics': case 'film': return view.texts[teamId] ? '✓' : view.phase === 'answering' ? '…' : '';
    case 'timeline': return view.placements[teamId] !== undefined ? '✓' : view.phase === 'answering' ? '…' : '';
    case 'clues': return view.allClueGuesses[teamId] ? '✓' : '';
    case 'intro': return view.lockedOut.includes(teamId) ? 'ute' : view.buzzTeamId === teamId ? 'BUZZ' : '';
    default: return '';
  }
}
