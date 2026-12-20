import type { PublicView } from '@julquiz/shared';

/**
 * Vad jultemat på TV:n visar just nu. key byts när en ny engångsslädfärd ska flyga.
 * snow: 'full' mellan frågorna, 'light' (glesa, svaga flingor) medan lagen lyssnar, svarar eller läser facit.
 * garland: ljusslingan överst på alla bilder.
 */
export interface Festivity { snow: 'full' | 'light' | 'none'; sleigh: 'loop' | 'once' | 'none'; gnome: boolean; garland: boolean; key: string }

/** Jultema på alla bilder; släden och tomten bara mellan frågorna, och inget över en video. */
export function festive(v: Pick<PublicView, 'phase' | 'standings' | 'video' | 'roundNo'> & Partial<Pick<PublicView, 'roundType' | 'intermission' | 'presentAt'>>): Festivity {
  if (v.video) return { snow: 'none', sleigh: 'none', gnome: false, garland: false, key: 'off' };
  // Samma regel som TV:n använder för ställningstavlan. I finalen följer ställningen med hela tiden (för insatserna),
  // men då visas frågan, inte tavlan, och släden ska inte flyga förbi under frågan.
  const standingsScreen = !!v.standings && (v.roundType !== 'final' || !!v.intermission || v.phase === 'finished');
  if (standingsScreen) return { snow: 'full', sleigh: 'once', gnome: false, garland: true, key: `standings-${v.roundNo}-${v.phase}` };
  // Medan lagen presenteras ska blicken vara på dem: släden och tomten väntar.
  if (v.phase === 'lobby' && v.presentAt !== undefined) return { snow: 'full', sleigh: 'none', gnome: false, garland: true, key: 'present' };
  if (v.phase === 'lobby') return { snow: 'full', sleigh: 'loop', gnome: true, garland: true, key: 'lobby' };
  // Finalens presentation är allvarlig: ingen släde flyger förbi.
  if (v.phase === 'roundIntro') return { snow: 'full', sleigh: v.roundType === 'final' ? 'none' : 'once', gnome: false, garland: true, key: `intro-${v.roundNo}` };
  if (v.phase === 'finished') return { snow: 'full', sleigh: 'none', gnome: false, garland: true, key: 'finished' };
  return { snow: 'light', sleigh: 'none', gnome: false, garland: true, key: 'play' };
}
