import type { HostView } from '@julquiz/shared';

/**
 * Lag som fortfarande borde svara medan svaren är öppna: anslutna, inte blockerade och (i Tomtesäcken) kvar i säcken.
 * Samma lag som spelet väntar in innan det stänger av sig självt.
 */
export function stillWaiting(v: HostView): string[] {
  if (v.phase !== 'answering') return [];
  return v.teams
    .filter(t => t.connected && !v.blocked[t.id] && (v.roundType !== 'sack' || v.sack?.[t.id]?.status === 'in'))
    .filter(t => !v.answeredTeamIds.includes(t.id))
    .map(t => t.id);
}

/** Texten på bekräftelseknappen när quizmastern vill stänga innan alla har svarat. */
export function earlyCloseLabel(v: HostView): string {
  const n = stillWaiting(v).length;
  const lost = v.roundType === 'sack' ? ' – deras säck spricker' : '';
  return `Säker? ${n === 1 ? '1 lag har' : `${n} lag har`} inte svarat${lost}. Tryck igen`;
}
