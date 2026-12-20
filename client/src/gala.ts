import { useEffect, useState } from 'react';
import { presentationStep, type PresentationStep } from '@julquiz/shared';
import { clockOffset } from './socket';
import type { Cue } from './sfx';

/** Var lagpresentationen är just nu. lagMs: så långt efter TV:n, så att mobilen inte avslöjar laget först. */
export function usePresentationStep(presentAt: number | undefined, teams: number, lagMs = 0): PresentationStep | undefined {
  const now = () => (presentAt === undefined ? undefined : presentationStep(Date.now() + clockOffset - presentAt - lagMs, teams));
  const [step, setStep] = useState(now);
  useEffect(() => {
    const tick = () => setStep(old => {
      const next = now();
      return old?.stage === next?.stage && old?.team === next?.team ? old : next;
    });
    tick();
    if (presentAt === undefined) return;
    const t = setInterval(tick, 50);
    return () => clearInterval(t);
  }, [presentAt, teams, lagMs]);
  return step;
}

export interface GalaSounds { stop?: Cue; play?: Cue; loop?: boolean }

/**
 * Ljuden när showen går från prev till next. late: TV:n laddades om mitt i, så det första steget
 * har redan hörts (eller missats) och ska vara tyst.
 */
export function galaSounds(prev: PresentationStep | undefined, next: PresentationStep, late = false): GalaSounds {
  if (!prev && late) return {};
  switch (next.stage) {
    case 'skate': return { stop: 'drumrollLoop', play: 'swoosh' };
    case 'host': return { play: 'applause' };
    case 'intro': return { stop: 'drumrollLoop', play: 'jingle' };
    case 'dark': return { play: 'drumrollLoop', loop: true };
    case 'hit': return { stop: 'drumrollLoop', play: 'cymbal' };
    // Stridsropet är lagets eget ljud.
    case 'motto': return { stop: 'drumrollLoop' };
    case 'lineup': return { stop: 'drumrollLoop', play: 'applause' };
  }
}
