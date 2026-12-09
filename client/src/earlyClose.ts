import type { HostView } from '@julquiz/shared';

/**
 * Lag som fortfarande borde svara medan svaren är öppna: anslutna och (i Tomtesäcken) kvar i säcken.
 * Samma lag som spelet väntar in innan det stänger av sig självt.
 */
export function stillWaiting(v: HostView): string[] {
  if (v.phase !== 'answering') return [];
  return v.teams
    .filter(t => t.connected && (v.roundType !== 'sack' || v.sack?.[t.id]?.status === 'in'))
    .filter(t => !v.answeredTeamIds.includes(t.id))
    .map(t => t.id);
}

/** Texten på bekräftelseknappen när quizmastern vill stänga innan alla har svarat. */
export function earlyCloseLabel(v: HostView): string {
  const n = stillWaiting(v).length;
  const lost = v.roundType === 'sack' ? ' – deras säck spricker' : '';
  return `Säker? ${n === 1 ? '1 lag har' : `${n} lag har`} inte svarat${lost}. Tryck igen`;
}

/** Finalen före frågan: lag som inte har satsat själva. Visa frågan låser insatserna, och då blir deras insats 0. */
export function notWagered(v: HostView): string[] {
  if (v.roundType !== 'final' || v.phase !== 'roundIntro') return [];
  return v.teams.filter(t => v.wagers[t.id] === undefined).map(t => t.name);
}

const names = (ns: string[]) => ns.length < 2 ? ns.join('') : `${ns.slice(0, -1).join(', ')} och ${ns[ns.length - 1]}`;

/** Bekräftelsen när quizmastern visar finalfrågan fast något lag inte har satsat. */
export function notWageredLabel(v: HostView): string {
  return `${names(notWagered(v))} har inte satsat – insatsen blir 0. Tryck igen`;
}
