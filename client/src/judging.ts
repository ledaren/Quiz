import type { PublicView } from '@julquiz/shared';

/** Om värden kan döma eller ändra en dom just nu. Finalen låses vid avslöjandet, där poängen bestäms; andra rundor räknas om. */
export function judgingOpen(roundType: PublicView['roundType'], phase: PublicView['phase']): boolean {
  return !(roundType === 'final' && phase === 'revealed');
}
