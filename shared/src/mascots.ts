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
/** Så länge står byn kvar om servern aldrig säger när droppet kommer. */
export const PRESENT_SEARCH_MAX_MS = 15_000;
/** Quizmastern hoppar till smällen: så långt före den landar bilden och låten. */
export const PRESENT_SKIP_MS = 1620;
/** Så långt efter droppet har quizmastern rullat in och landat: då visas namnet. */
export const PRESENT_LAND_MS = 2400;
/** Titeln före första laget, när man kommer från entrén. */
export const PRESENT_INTRO_MS = 3000;
/** Så långt in i lagets steg smäller det: ljuset tänds och namnet visas. */
export const PRESENT_HIT_MS = 2000;
/** Så långt in i lagets steg kommer stridsropet. */
export const PRESENT_MOTTO_MS = 3400;

/** Uppladdningen före droppet. n: släckta lampor, vilket ord, vilket rop eller siffran i nedräkningen. */
export interface BuildUp { part: 'lights' | 'words' | 'crowd' | 'count' | 'black'; n: number }

/** team är lagets plats i ordningen; -1 före första laget och antalet lag i uppställningen. */
export interface PresentationStep { stage: 'search' | 'skate' | 'host' | 'intro' | 'dark' | 'hit' | 'motto' | 'lineup'; team: number; build?: BuildUp }

/** Så många lampor slocknar i julbyn, en i taget. */
export const BUILD_LIGHTS = 7;

/**
 * Var i uppladdningen vi är, räknat bakåt från droppet så att slutet alltid sitter i musiken.
 * Tiderna följer introlåten (111 slag i minuten: ett slag är 540 ms och en takt 2160 ms).
 */
export function buildUp(left: number): BuildUp {
  if (left > 21_060) return { part: 'lights', n: left > 27_400 ? 0 : Math.min(BUILD_LIGHTS, 1 + Math.floor((27_400 - left) / 810)) };
  if (left > 12_420) return { part: 'words', n: Math.floor((21_060 - left) / 2160) };
  if (left > 3780) return { part: 'crowd', n: left > 8100 ? 0 : 1 };
  if (left > 540) return { part: 'count', n: left > 2700 ? 3 : left > 1620 ? 2 : 1 };
  return { part: 'black', n: 0 };
}

/** När quizmastern kör in: på droppet, eller efter en stund om servern inte har sagt när. */
export const presentDropAt = (present: Presentation) => present.dropAt ?? present.at + PRESENT_SEARCH_MAX_MS;

/** Var i det valda steget vi är. TV:n och mobilerna räknar likadant. */
export function presentationStep(present: Presentation, now: number, teamIds: readonly string[]): PresentationStep {
  let elapsed = now - present.at;
  if (present.show === 'host') {
    const since = now - presentDropAt(present);
    if (since < 0) return { stage: 'search', team: -1, build: buildUp(present.dropAt === undefined ? Infinity : -since) };
    return { stage: since < PRESENT_LAND_MS ? 'skate' : 'host', team: -1 };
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
