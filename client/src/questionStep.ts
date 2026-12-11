import { useEffect, useRef, useState } from 'react';
import type { HostActionIn, HostView } from '@julquiz/shared';

/** Följdfrågor: så länge svaret på en fråga står innan nästa fråga öppnas av sig själv. */
export const QUESTION_HOLD_S = 5;

/**
 * Värdens primärknapp i Låt + följdfrågor: en fråga i taget, svaret efter varje fråga, sist låtens facit.
 * `autoIn`: sekunder tills nästa fråga öppnas av sig själv (knappen öppnar den direkt).
 */
export function questionStep(v: HostView, autoIn?: number): { label: string; action: HostActionIn } {
  const no = v.questionNo ?? 1;
  const count = v.questionCount ?? 1;
  if (v.questionReveal) {
    return no < count
      ? { label: autoIn !== undefined ? `Nästa fråga om ${autoIn} s – tryck för direkt` : `Nästa fråga (${no + 1} av ${count})`, action: { type: 'nextQuestion' } }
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
