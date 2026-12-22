import type { Presentation } from './types';

/** Lagens maskotar. Varje lag väljer en; två lag kan inte ha samma. */
export const MASCOTS = [
  { id: 'tomte', emoji: '🎅', name: 'Tomten' },
  { id: 'ren', emoji: '🦌', name: 'Renen' },
  { id: 'snogubbe', emoji: '⛄', name: 'Snögubben' },
  { id: 'pepparkaka', emoji: '🍪', name: 'Pepparkakan' },
  { id: 'nisse', emoji: '🧝', name: 'Nissen' },
  { id: 'pingvin', emoji: '🐧', name: 'Pingvinen' },
  { id: 'gran', emoji: '🎄', name: 'Granen' },
  { id: 'stjarna', emoji: '⭐', name: 'Stjärnan' },
  { id: 'rav', emoji: '🦊', name: 'Räven' },
  { id: 'uggla', emoji: '🦉', name: 'Ugglan' },
  { id: 'klapp', emoji: '🎁', name: 'Julklappen' },
  { id: 'bjallra', emoji: '🔔', name: 'Bjällran' },
] as const;

export type MascotId = typeof MASCOTS[number]['id'];

/** Stridsropet får vara högst så här långt. */
export const MOTTO_MAX = 60;

export const mascotEmoji = (id?: string) => MASCOTS.find(m => m.id === id)?.emoji ?? '';
export const isMascot = (id: unknown): id is MascotId => typeof id === 'string' && MASCOTS.some(m => m.id === id);

/** Lagpresentationen på TV:n: quizmastern väljer stegen (quizmastern, ett lag i taget, uppställningen) och tiden räknas bara inom steget. */
/** Så länge söker strålkastarna i mörkret om servern aldrig säger när droppet kommer. */
export const PRESENT_SEARCH_MAX_MS = 8000;
/** Så långt efter droppet har quizmastern rullat in och landat: då visas namnet. */
export const PRESENT_LAND_MS = 2400;
/** Titeln före första laget, när man kommer från entrén. */
export const PRESENT_INTRO_MS = 3000;
/** Så långt in i lagets steg smäller det: ljuset tänds och namnet visas. */
export const PRESENT_HIT_MS = 2000;
/** Så långt in i lagets steg kommer stridsropet. */
export const PRESENT_MOTTO_MS = 3400;

/** team är lagets plats i ordningen; -1 före första laget och antalet lag i uppställningen. */
export interface PresentationStep { stage: 'search' | 'skate' | 'host' | 'intro' | 'dark' | 'hit' | 'motto' | 'lineup'; team: number }

/** När quizmastern kör in: på droppet, eller efter en stund om servern inte har sagt när. */
export const presentDropAt = (present: Presentation) => present.dropAt ?? present.at + PRESENT_SEARCH_MAX_MS;

/** Var i det valda steget vi är. TV:n och mobilerna räknar likadant. */
export function presentationStep(present: Presentation, now: number, teamIds: readonly string[]): PresentationStep {
  let elapsed = now - present.at;
  if (present.show === 'host') {
    const since = now - presentDropAt(present);
    return { stage: since < 0 ? 'search' : since < PRESENT_LAND_MS ? 'skate' : 'host', team: -1 };
  }
  // Prisutdelningen går i samma steg, efter en egen titel.
  if (present.show === 'title') return { stage: 'intro', team: -1 };
  if (present.show === 'lineup') return { stage: 'lineup', team: teamIds.length };
  if (present.opening) {
    if (elapsed < PRESENT_INTRO_MS) return { stage: 'intro', team: -1 };
    elapsed -= PRESENT_INTRO_MS;
  }
  return { stage: elapsed < PRESENT_HIT_MS ? 'dark' : elapsed < PRESENT_MOTTO_MS ? 'hit' : 'motto', team: teamIds.indexOf(present.show) };
}

/** Stegen före och efter i ordningen host, lagen, lineup. */
export function presentNeighbours(show: string, teamIds: readonly string[]): { prev?: string; next?: string } {
  const order = ['host', ...teamIds, 'lineup'];
  const i = order.indexOf(show);
  return { prev: order[i - 1], next: order[i + 1] };
}
