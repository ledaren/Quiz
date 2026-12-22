import type { PublicView } from '@julquiz/shared';

/** Kvällens priser delas ut (eller ska strax delas ut). När de är klara tar finalens vanliga rundintro vid. */
export const givingPrizes = (v: Pick<PublicView, 'prizes'>) => (v.prizes && v.prizes.show !== 'done' ? v.prizes : undefined);
