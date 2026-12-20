import { useEffect, useState } from 'react';

/** Finalens presentation: mörker, lagen ett i taget (ledaren sist), vad som står på spel och till sist kategorin, som står kvar. */
export type FinalIntroStep = { stage: 'dark' | 'stakes' | 'category' } | { stage: 'team'; team: number };

const DARK_MS = 2600;
const TEAM_MS = 1900;
const LEADER_MS = 2400;
const STAKES_MS = 3200;

/** Steget efter ms millisekunder med så här många lag. */
export function finalIntroStep(ms: number, teams: number): FinalIntroStep {
  const t = ms - DARK_MS;
  if (t < 0) return { stage: 'dark' };
  const entrances = teams ? (teams - 1) * TEAM_MS + LEADER_MS : 0;
  if (t < entrances) return { stage: 'team', team: Math.min(teams - 1, Math.floor(t / TEAM_MS)) };
  return { stage: t < entrances + STAKES_MS ? 'stakes' : 'category' };
}

/** Spelar presentationen en gång. play: false (omladdad TV eller utan rörelse) ger slutläget direkt. */
export function useFinalIntro(play: boolean, teams: number): FinalIntroStep {
  const [start] = useState(() => (play ? Date.now() : undefined));
  const [step, setStep] = useState<FinalIntroStep>({ stage: start === undefined ? 'category' : 'dark' });
  useEffect(() => {
    if (start === undefined) return;
    const timer = setInterval(() => {
      const next = finalIntroStep(Date.now() - start, teams);
      setStep(old => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      if (next.stage === 'category') clearInterval(timer);
    }, 50);
    return () => clearInterval(timer);
  }, [start, teams]);
  return step;
}
