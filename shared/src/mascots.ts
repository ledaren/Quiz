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

/** Lagpresentationen på TV:n: quizmastern på skateboard, kort intro, sedan ett lag i taget (siluett, smäll, stridsrop). */
export const PRESENT_HOST_MS = 6500;
/** Så långt in har quizmastern rullat in och landat: då visas namnet. */
export const PRESENT_LAND_MS = 2400;
export const PRESENT_INTRO_MS = 3000;
export const PRESENT_TEAM_MS = 8000;
/** Så långt in i lagets tid smäller det: ljuset tänds och namnet visas. */
export const PRESENT_HIT_MS = 2000;
/** Så långt in i lagets tid kommer stridsropet. */
export const PRESENT_MOTTO_MS = 3400;
export const presentationMs = (teams: number) => PRESENT_HOST_MS + PRESENT_INTRO_MS + teams * PRESENT_TEAM_MS;

/** team är lagets plats i ordningen; -1 före första laget och antalet lag i uppställningen. */
export interface PresentationStep { stage: 'skate' | 'host' | 'intro' | 'dark' | 'hit' | 'motto' | 'lineup'; team: number }

/** Var presentationen är, elapsed ms efter att den startade. TV:n och mobilerna räknar likadant. */
export function presentationStep(elapsed: number, teams: number): PresentationStep {
  if (elapsed < PRESENT_LAND_MS) return { stage: 'skate', team: -1 };
  if (elapsed < PRESENT_HOST_MS) return { stage: 'host', team: -1 };
  if (elapsed < PRESENT_HOST_MS + PRESENT_INTRO_MS) return { stage: 'intro', team: -1 };
  if (elapsed >= presentationMs(teams)) return { stage: 'lineup', team: teams };
  const t = elapsed - PRESENT_HOST_MS - PRESENT_INTRO_MS;
  const team = Math.floor(t / PRESENT_TEAM_MS);
  const into = t - team * PRESENT_TEAM_MS;
  return { stage: into < PRESENT_HIT_MS ? 'dark' : into < PRESENT_MOTTO_MS ? 'hit' : 'motto', team };
}
