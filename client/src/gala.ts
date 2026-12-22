import { useEffect, useState } from 'react';
import { presentationStep, type Presentation, type PresentationStep } from '@julquiz/shared';
import { clockOffset } from './socket';
import type { Cue } from './sfx';

/**
 * Var i det valda steget vi är just nu. lagMs: så långt efter TV:n, så att mobilen inte avslöjar laget först.
 * Steget räknas vid varje ritning, så att ett nytt val aldrig visar det förra steget en bildruta.
 */
export function usePresentationStep(present: Presentation | undefined, teamIds: readonly string[], lagMs = 0): PresentationStep | undefined {
  const now = () => present && presentationStep(present, Date.now() + clockOffset - lagMs, teamIds);
  const [, redraw] = useState('');
  // Ny vy med samma val och samma lag ska inte starta om klockan.
  useEffect(() => {
    if (!present) return;
    const tick = () => { const s = now()!; redraw(`${s.stage} ${s.team}`); };
    tick();
    const t = setInterval(tick, 50);
    return () => clearInterval(t);
  }, [present?.show, present?.at, present?.dropAt, present?.opening, teamIds.join(), lagMs]);
  return now();
}

/** Lagets mobil: det egna laget är framme på TV:n, från och med smällen. */
export const isOurTurn = (step: PresentationStep | undefined, teams: readonly { id: string }[], me: string) =>
  !!step && (step.stage === 'hit' || step.stage === 'motto') && teams[step.team]?.id === me;

/** Steget färdigt, utan väntan: för minskad rörelse. */
export const settledStep = (present: Presentation, teamIds: readonly string[]) => presentationStep(present, Infinity, teamIds);

export interface GalaSounds { stop?: Cue; play?: Cue; loop?: boolean }

/**
 * Ljuden när showen går från prev till next. late: TV:n laddades om mitt i, så det första steget
 * har redan hörts (eller missats) och ska vara tyst.
 */
export function galaSounds(prev: PresentationStep | undefined, next: PresentationStep, late = false): GalaSounds {
  if (!prev && late) return {};
  switch (next.stage) {
    // Bara introlåten hörs medan strålkastarna söker. Cymbalen är på droppet.
    case 'search': return { stop: 'drumrollLoop' };
    case 'skate': return { stop: 'drumrollLoop', play: 'cymbal' };
    // Visas entrén färdig direkt (minskad rörelse) kan virveln från ett lag fortfarande rulla.
    case 'host': return { stop: 'drumrollLoop', play: 'applause' };
    case 'intro': return { stop: 'drumrollLoop', play: 'jingle' };
    case 'dark': return { play: 'drumrollLoop', loop: true };
    case 'hit': return { stop: 'drumrollLoop', play: 'cymbal' };
    // Stridsropet är lagets eget ljud. Visas laget färdigt direkt (minskad rörelse) har smällen inte hörts än.
    case 'motto': return prev?.team === next.team ? { stop: 'drumrollLoop' } : { stop: 'drumrollLoop', play: 'cymbal' };
    // Ett lag som går med lägger till ett podium, men applåden har redan hörts.
    case 'lineup': return prev?.stage === 'lineup' ? {} : { stop: 'drumrollLoop', play: 'applause' };
  }
}
