import type { PublicView } from '@julquiz/shared';

/** Vad jultemat på TV:n visar just nu. key byts när en ny engångsslädfärd ska flyga. */
export interface Festivity { snow: boolean; sleigh: 'loop' | 'once' | 'none'; gnome: boolean; key: string }

/** Jultema bara mellan frågorna: aldrig när lagen lyssnar, svarar eller läser facit, och aldrig över en video. */
export function festive(v: Pick<PublicView, 'phase' | 'standings' | 'video' | 'roundNo'>): Festivity {
  if (v.video) return { snow: false, sleigh: 'none', gnome: false, key: 'off' };
  if (v.standings) return { snow: true, sleigh: 'once', gnome: false, key: `standings-${v.roundNo}-${v.phase}` };
  if (v.phase === 'lobby') return { snow: true, sleigh: 'loop', gnome: true, key: 'lobby' };
  if (v.phase === 'roundIntro') return { snow: true, sleigh: 'once', gnome: false, key: `intro-${v.roundNo}` };
  return { snow: false, sleigh: 'none', gnome: false, key: 'off' };
}
