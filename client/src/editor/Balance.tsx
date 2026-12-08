import { estimateRound, PACE_RANGE, pointsPerMinute } from '@julquiz/shared';
import type { DraftQuiz } from './quizDraft';
import { quizTimeText, TYPE_NAMES } from './RoundList';

const fmt = (n: number) => n.toLocaleString('sv-SE', { maximumFractionDigits: 1 });

/** Quizets balans: ungefär hur lång tid varje runda tar och hur mycket den väger. */
export function Balance({ quiz }: { quiz: DraftQuiz }) {
  if (!quiz.rounds.length) return null;
  const time = quizTimeText(quiz);
  return (
    <section className="panel balance">
      <h2>Balans</h2>
      <p>Hela quizet: <strong className={time.warn ? 'time-warn' : undefined}>{time.text}</strong></p>
      <table>
        <thead>
          <tr><th>Runda</th><th>Tid</th><th>Max</th><th>Ett bra lag</th><th>Per minut</th></tr>
        </thead>
        <tbody>
          {quiz.rounds.map((r, i) => {
            const e = estimateRound(r);
            const pace = pointsPerMinute(e);
            const off = pace !== undefined && (pace < PACE_RANGE.min || pace > PACE_RANGE.max);
            return (
              <tr key={`${r.id}-${i}`} className={off ? 'pace-off' : undefined}>
                <td>{i + 1}. {r.title || TYPE_NAMES[r.type] || r.type}</td>
                <td>≈ {fmt(e.seconds / 60)} min</td>
                <td>{e.maxPoints === undefined ? 'insats' : `${fmt(e.maxPoints)} p`}</td>
                <td>{e.typicalPoints === undefined ? '–' : `≈ ${fmt(e.typicalPoints)} p`}</td>
                <td>{pace === undefined ? '–' : `${fmt(pace)} p${off ? (pace < PACE_RANGE.min ? ' ↓' : ' ↑') : ''}`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted">
        Uppskattningar: svarstid, facit och lite prat, och vad ett ganska bra lag brukar få när fyra lag spelar.
        Sikta på ungefär {fmt(PACE_RANGE.min)}–{PACE_RANGE.max} p per minut i alla rundor, så att ingen rundtyp avgör quizet ensam.
        Pauser räknas in i quizets tid. Efter ett genrep ser du de riktiga tiderna i quizmastervyn.
      </p>
    </section>
  );
}
