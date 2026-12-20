import { useEffect, useRef, useState } from 'react';
import type { HostActionIn, HostView } from '@julquiz/shared';

/** Följdfrågor: så länge svaret på en fråga står innan nästa fråga öppnas av sig själv. */
export const QUESTION_HOLD_S = 5;

/**
 * Värdens primärknapp i Låt + följdfrågor: en fråga i taget, svaret efter varje fråga. Sista svaret ger också poängen.
 * `autoIn`: sekunder tills nästa fråga öppnas av sig själv (knappen öppnar den direkt).
 */
export function questionStep(v: HostView, autoIn?: number): { label: string; action: HostActionIn } {
  const no = v.questionNo ?? 1;
  const count = v.questionCount ?? 1;
  if (v.questionReveal) {
    return { label: autoIn !== undefined ? `Nästa fråga om ${autoIn} s – tryck för direkt` : `Nästa fråga (${no + 1} av ${count})`, action: { type: 'nextQuestion' } };
  }
  if (!v.answersOpened) return { label: `Öppna fråga ${no}`, action: { type: 'openAnswers' } };
  return { label: `Visa svar${no === count ? ' och poäng' : ''} (${v.answeredTeamIds.length} av ${v.teams.length} har svarat)`, action: { type: 'showAnswer' } };
}

/** Finalens avslöjande i tre takter per lag: insatsen, svaret och sedan domen med de nya poängen. Sista lagets dom kommer med vinnaren. */
export function finalRevealStep(v: Pick<HostView, 'finalOrder' | 'finalShown' | 'finalWager' | 'teams'>): { label: string; action: HostActionIn } {
  const left = (v.finalOrder?.length ?? 0) - (v.finalShown ?? 0);
  const id = v.finalOrder?.[v.finalShown ?? 0];
  const name = v.teams.find(t => t.id === id)?.name ?? 'nästa lag';
  if (!v.finalWager) return { label: `Visa insatsen – ${name} (${left} kvar)`, action: { type: 'revealFinalTeam', only: 'wager' } };
  if (v.finalWager.answer === undefined) return { label: `Visa svaret – ${name}`, action: { type: 'revealFinalTeam', only: 'answer' } };
  if (left === 1) return { label: 'Visa vinnaren', action: { type: 'next' } };
  return { label: `Visa rätt eller fel – ${name}`, action: { type: 'revealFinalTeam' } };
}

/** Avslutningen: vad nästa tryck visar på TV:n. Undefined när prispallen visas. */
export function endingStep(v: Pick<HostView, 'endingNext'>): { label: string; action: HostActionIn } | undefined {
  const n = v.endingNext;
  if (!n) return undefined;
  const label = n.stage === 'place' ? `Visa plats ${n.place}` : n.stage === 'duel' ? 'Visa lagen som är kvar' : n.stage === 'winner' ? 'Visa vinnaren' : 'Visa prispallen';
  return { label, action: { type: 'nextEnding' } };
}

/**
 * Följdfrågor: när svaret på en fråga (inte den sista) visas, öppnas nästa fråga av sig själv efter QUESTION_HOLD_S,
 * så att "Visa svar" och "Nästa fråga" blir ett tryck. Returnerar sekunder kvar, eller undefined när inget väntar.
 */
export function useAutoNextQuestion(v: HostView | undefined, act: (a: HostActionIn) => unknown): number | undefined {
  const waiting = !!v && v.roundType === 'questions' && v.phase === 'playing' && !!v.questionReveal && (v.questionNo ?? 1) < (v.questionCount ?? 1);
  const key = waiting ? `${v!.roundNo}-${v!.itemNo}-${v!.questionNo}` : '';
  const [left, setLeft] = useState<number>();
  const sent = useRef('');
  useEffect(() => {
    // Redan skickad för den här frågan (t.ex. efter Ångra): ingen ny automatik, knappen gäller.
    if (!key || sent.current === key) { setLeft(undefined); return; }
    const end = Date.now() + QUESTION_HOLD_S * 1000;
    const tick = () => {
      const n = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(n);
      if (n === 0 && sent.current !== key) { sent.current = key; void act({ type: 'nextQuestion' }); }
    };
    tick();
    const t = setInterval(tick, 250);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return key && sent.current !== key ? left : undefined;
}
