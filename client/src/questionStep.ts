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

/** Finalens avslöjande: allas svar visas först, sedan rätt svar, kuverten och ett lag i taget nerifrån. Vinnaren kommer sist. */
export function finalRevealStep(v: Pick<HostView, 'finalNext'>): { label: string; action: HostActionIn } {
  const n = v.finalNext;
  const label = n?.stage === 'facit' ? 'Visa rätt svar'
    : n?.stage === 'wagers' ? 'Gå till kuverten'
    : n?.stage === 'open' ? `Öppna kuvertet för plats ${n.place}`
    : n?.stage === 'duel' ? 'Visa lagen som är kvar' : undefined;
  return label ? { label, action: { type: 'nextFinal' } } : { label: 'Visa vinnaren', action: { type: 'next' } };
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
