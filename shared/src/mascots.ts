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

/** Lagpresentationen på TV:n: kort intro, sedan ett lag i taget. */
export const PRESENT_INTRO_MS = 2500;
export const PRESENT_TEAM_MS = 4500;
export const presentationMs = (teams: number) => PRESENT_INTRO_MS + teams * PRESENT_TEAM_MS;
