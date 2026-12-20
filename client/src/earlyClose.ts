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

/** Fritext (Fortsätt texten, Gissa filmen, Röda tråden, finalen): laget är klart först när det trycker Vi är klara, men det som skrivits sparas. */
export const freeText = (t: HostView['roundType']) => t === 'lyrics' || t === 'film' || t === 'final' || t === 'thread';

/** Har laget skrivit något (sparat, men kanske inte tryckt Klara)? */
export const hasWritten = (v: Pick<HostView, 'texts'> & Partial<Pick<HostView, 'thread' | 'threadKey'>>, teamId: string) => v.thread?.step ? !!v.threadKey?.guesses[teamId] : Object.values(v.texts?.[teamId] ?? {}).some(x => x.trim() !== '');

/**
 * Texten på bekräftelseknappen när quizmastern vill stänga innan alla är klara. I fritext skiljer den på lag som
 * har skrivit (svaret räknas ändå) och lag som inte har skrivit något, så att den inte säger emot listan.
 */
export function earlyCloseLabel(v: HostView): string {
  const waiting = stillWaiting(v);
  const lag = (n: number) => (n === 1 ? '1 lag har' : `${n} lag har`);
  if (freeText(v.roundType)) {
    const wrote = waiting.filter(t => hasWritten(v, t)).length;
    const blank = waiting.length - wrote;
    const parts = [wrote ? `${lag(wrote)} skrivit men inte tryckt Klara` : '', blank ? `${lag(blank)} inte svarat` : ''].filter(Boolean);
    return `Säker? ${parts.join(', ')}. Tryck igen`;
  }
  const lost = v.roundType === 'sack' ? ' – deras säck spricker' : '';
  return `Säker? ${lag(waiting.length)} inte svarat${lost}. Tryck igen`;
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

/** Bekräftelsen när quizmastern hoppar över återstående ledtrådar (resan) eller klipp (steg-intro); tom när inget hoppas över. */
export function skipLabel(v: Pick<HostView, 'roundType' | 'clueStep' | 'clueCount'>): string {
  if (v.roundType !== 'journey' && v.roundType !== 'snippet') return '';
  const left = (v.clueCount ?? 0) - (v.clueStep ?? 0) - 1;
  if (left <= 0) return '';
  const what = v.roundType === 'journey' ? (left === 1 ? 'ledtråd' : 'ledtrådar') : 'klipp';
  return `Hoppa över ${left} ${what}? Tryck igen`;
}

/** Film och låttext: TV:n visar lagens svar först, och facit kommer med nästa tryck. */
export const answersFirst = (t: HostView['roundType']) => t === 'film' || t === 'lyrics';

/** Sista klippet eller ledtråden, eller svaren som just stängts: huvudknappen har bytt till facit på samma ställe. */
export const facitJustArrived = (v: Pick<HostView, 'roundType' | 'phase' | 'intermission' | 'clueStep' | 'clueCount' | 'answersOpened'>) =>
  v.phase === 'playing' && !v.intermission && (answersFirst(v.roundType) ? !!v.answersOpened
    : (v.roundType === 'snippet' || v.roundType === 'journey') && (v.clueCount ?? 1) > 1 && (v.clueStep ?? 0) >= (v.clueCount ?? 1) - 1);
