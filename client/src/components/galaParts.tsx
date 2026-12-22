import type { Team } from '@julquiz/shared';
import { colorHex } from '../shared-ui';

/** Display-typsnittet är brett: ungefär 0,8 em per tecken. */
export const DISPLAY = 0.8;
export const u = (n: number) => `calc(${n} * var(--u))`;
export const teamColor = (t: Pick<Team, 'color'>) => ({ ['--team' as string]: colorHex(t.color) });

export const Spotlights = () => <div className="gala-spots" aria-hidden><i /><i /></div>;
