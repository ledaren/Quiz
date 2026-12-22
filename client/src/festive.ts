import type { PublicView } from '@julquiz/shared';
import { givingPrizes } from './prizes';

/**
 * Vad jultemat på TV:n visar just nu. key byts när en ny engångsslädfärd ska flyga.
 * snow: 'full' mellan frågorna, 'light' (glesa, svaga flingor) medan lagen lyssnar, svarar eller läser facit.
 * garland: ljusslingan överst på alla bilder.
 */
export interface Festivity { snow: 'full' | 'light' | 'none'; sleigh: 'loop' | 'once' | 'none'; garland: boolean; key: string }

/** Jultema på alla bilder; släden bara mellan frågorna, och inget över en video. */
export function festive(v: Pick<PublicView, 'phase' | 'standings' | 'video' | 'roundNo'> & Partial<Pick<PublicView, 'roundType' | 'intermission' | 'present' | 'prizes'>>): Festivity {
  if (v.video) return { snow: 'none', sleigh: 'none', garland: false, key: 'off' };
  // Samma regel som TV:n använder för ställningstavlan. I finalen följer ställningen med hela tiden (för insatserna),
  // men då visas frågan, inte tavlan, och släden ska inte flyga förbi under frågan.
  const standingsScreen = !!v.standings && (v.roundType !== 'final' || !!v.intermission || v.phase === 'finished');
  if (standingsScreen) return { snow: 'full', sleigh: 'once', garland: true, key: `standings-${v.roundNo}-${v.phase}` };
  // Medan lagen presenteras ska blicken vara på dem: släden väntar.
  if (v.phase === 'lobby' && v.present) return { snow: 'full', sleigh: 'none', garland: true, key: 'present' };
  if (v.phase === 'lobby') return { snow: 'full', sleigh: 'loop', garland: true, key: 'lobby' };
  if (v.phase === 'roundIntro' && givingPrizes(v)) return { snow: 'full', sleigh: 'none', garland: true, key: 'prizes' };
  // Finalens presentation är allvarlig: ingen släde flyger förbi.
  if (v.phase === 'roundIntro') return { snow: 'full', sleigh: v.roundType === 'final' ? 'none' : 'once', garland: true, key: `intro-${v.roundNo}` };
  if (v.phase === 'finished') return { snow: 'full', sleigh: 'none', garland: true, key: 'finished' };
  return { snow: 'light', sleigh: 'none', garland: true, key: 'play' };
}
