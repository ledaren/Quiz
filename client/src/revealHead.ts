import type { RoundType } from '@julquiz/shared';

const YEAR_ROUNDS = new Set<RoundType>(['year', 'nearYear', 'timeline']);

/** Facit på TV:n börjar med det stora årtalet bara när årtalet är svaret; annars med låtens titel. */
export const revealLeadsWithYear = (t: RoundType) => YEAR_ROUNDS.has(t);
