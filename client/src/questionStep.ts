import type { HostActionIn, HostView } from '@julquiz/shared';

/** Värdens primärknapp i Låt + följdfrågor: en fråga i taget, svaret efter varje fråga, sist låtens facit. */
export function questionStep(v: HostView): { label: string; action: HostActionIn } {
  const no = v.questionNo ?? 1;
  const count = v.questionCount ?? 1;
  if (v.questionReveal) {
    return no < count
      ? { label: `Nästa fråga (${no + 1} av ${count})`, action: { type: 'nextQuestion' } }
      : { label: 'Visa facit', action: { type: 'reveal' } };
  }
  if (!v.answersOpened) return { label: `Öppna fråga ${no}`, action: { type: 'openAnswers' } };
  return { label: `Visa svar (${v.answeredTeamIds.length} av ${v.teams.length} har svarat)`, action: { type: 'showAnswer' } };
}
