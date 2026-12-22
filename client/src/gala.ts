import { useEffect, useRef, useState } from 'react';
import { PRESENT_LAND_MS, presentationStep, type Presentation, type PresentationStep } from '@julquiz/shared';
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
    const tick = () => { const s = now()!; redraw(`${s.stage} ${s.team} ${s.build?.part} ${s.build?.n}`); };
    tick();
    const t = setInterval(tick, 50);
    return () => clearInterval(t);
  }, [present?.show, present?.at, present?.dropAt, present?.opening, teamIds.join(), lagMs]);
  return now();
}

/** Lagets mobil: det egna laget är framme på TV:n, från och med smällen. */
export const isOurTurn = (step: PresentationStep | undefined, teams: readonly { id: string }[], me: string) =>
  !!step && (step.stage === 'hit' || step.stage === 'motto') && teams[step.team]?.id === me;

/** Så långt efter TV:n visar mobilen det som smäller fram. */
export const HOLD_MARGIN_MS = 200;

/** Mobilen surrar till när det blir lagets tur. */
export function useBuzzOn(turn: boolean) {
  const before = useRef(turn);
  useEffect(() => {
    if (turn && !before.current) { try { navigator.vibrate?.([80, 60, 200]); } catch { /* inte alla webbläsare */ } }
    before.current = turn;
  }, [turn]);
}

/** Steget färdigt, utan väntan: för minskad rörelse. */
export const settledStep = (present: Presentation, teamIds: readonly string[]) => presentationStep(present, Infinity, teamIds);

export interface GalaSound { play(c: Cue, loop?: boolean): void; stop(c: Cue): void }

/** Spelar galans ljud när steget byts. began: när steget började, så att en omladdad TV är tyst. drums: se galaSounds. */
export function useGalaSound(step: PresentationStep | undefined, began: number, sound: GalaSound, drums = false) {
  const out = useRef(sound);
  out.current = sound;
  const prev = useRef<PresentationStep>(undefined);
  useEffect(() => {
    if (!step) return;
    const late = Date.now() + clockOffset - began > PRESENT_LAND_MS / 2;
    const s = galaSounds(prev.current, step, late, drums);
    prev.current = step;
    if (s.stop) out.current.stop(s.stop);
    if (s.play) out.current.play(s.play, s.loop);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.stage, step?.team, step?.build?.part, step?.build?.n]);
  // Quizmastern går vidare mitt i: virveln får inte rulla in i nästa del av kvällen.
  useEffect(() => () => out.current.stop('drumrollLoop'), []);
}

export interface GalaSounds { stop?: Cue; play?: Cue; loop?: boolean }

/**
 * Ljuden när showen går från prev till next. late: TV:n laddades om mitt i, så det första steget
 * har redan hörts (eller missats) och ska vara tyst. drums: ingen introlåt, så TV:n slår trumvirveln och smällen själv.
 */
export function galaSounds(prev: PresentationStep | undefined, next: PresentationStep, late = false, drums = false): GalaSounds {
  if (!prev && late) return {};
  switch (next.stage) {
    // Bara introlåten hörs, både medan det laddas upp och på droppet. Utan den slår TV:n själv.
    case 'search':
      if (drums && next.build?.part === 'crowd') return next.build.n ? { play: 'drumrollLoop', loop: true } : { stop: 'drumrollLoop', play: 'gong' };
      if (drums && next.build?.part === 'count') return { play: 'tick' };
      return { stop: 'drumrollLoop' };
    case 'skate': return drums ? { stop: 'drumrollLoop', play: 'cymbal' } : { stop: 'drumrollLoop' };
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
