import { useRef } from 'react';
import { reducedMotion } from '../shared-ui';

export interface At { x: number; bottom: number; size: number }
export type Memory = Map<string, { step: number; at: At }>;

/**
 * Var figuren stod i förra steget, om den ska röra sig därifrån. Bara framåt: en omladdad sida, ett ångrat steg
 * och en omritning av samma steg ställer figuren rätt direkt.
 */
export function moveFrom(mem: Memory, key: string, step: number, at: At): At | undefined {
  const prev = mem.get(key);
  mem.set(key, { step, at });
  if (!prev || step <= prev.step) return undefined;
  const same = prev.at.x === at.x && prev.at.bottom === at.bottom && prev.at.size === at.size;
  return same ? undefined : prev.at;
}

/** Delas av alla scener, så att en figur som monteras om ändå vet var den stod. */
const memory: Memory = new Map();

export function useMoveFrom(key: string, step: number, at: At): At | undefined {
  // Svaret hålls kvar under hela steget: annars försvann rörelsen när sidan ritades om mitt i den.
  const held = useRef<{ id: string; from?: At }>(undefined);
  const id = `${key}/${step}`;
  if (held.current?.id !== id) held.current = { id, from: moveFrom(memory, key, step, at) };
  else memory.set(key, { step, at });
  return reducedMotion() ? undefined : held.current.from;
}
