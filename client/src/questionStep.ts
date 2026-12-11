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

/** Finalens avslöjande i två takter per lag: först insatsen, sedan svaret och RÄTT eller FEL. */
export function finalRevealStep(v: Pick<HostView, 'finalOrder' | 'finalShown' | 'finalWager' | 'teams'>): { label: string; action: HostActionIn } {
  const left = (v.finalOrder?.length ?? 0) - (v.finalShown ?? 0);
  const id = v.finalOrder?.[v.finalShown ?? 0];
  const name = v.teams.find(t => t.id === id)?.name ?? 'nästa lag';
  return v.finalWager
    ? { label: `Visa svaret – ${name}`, action: { type: 'revealFinalTeam' } }
    : { label: `Visa insatsen – ${name} (${left} kvar)`, action: { type: 'revealFinalTeam', wagerOnly: true } };
}
