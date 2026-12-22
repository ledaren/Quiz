import type { ComponentType } from 'react';
import { mascotEmoji, type MascotId } from '@julquiz/shared';
import { Bell } from './Bell';
import { Fox } from './Fox';
import { Gift } from './Gift';
import { Gingerbread } from './Gingerbread';
import { Nisse } from './Nisse';
import { Owl } from './Owl';
import { Penguin } from './Penguin';
import { Reindeer } from './Reindeer';
import { Snowman } from './Snowman';
import { Star } from './Star';
import { Tomte } from './Tomte';
import { Tree } from './Tree';

/**
 * De tecknade maskotarna. Alla ritas i rutan 0 0 400 400 med marken vid y = 380 och bär något i lagfärgen.
 * Rörelserna (mf-* i theme.css) styrs av galans klasser: gala-lit ger entrén och gala-cheer segergesten.
 * mf-live på elementet runt om ger småliven medan laget väntar.
 */
export const FIGURES: Record<MascotId, ComponentType> = {
  tomte: Tomte, ren: Reindeer, snogubbe: Snowman, pepparkaka: Gingerbread, nisse: Nisse, pingvin: Penguin,
  gran: Tree, stjarna: Star, rav: Fox, uggla: Owl, klapp: Gift, bjallra: Bell,
};

export function MascotFigure({ id }: { id: string }) {
  const Figure = (FIGURES as Record<string, ComponentType | undefined>)[id];
  if (!Figure) return <span className="mf-emoji">{mascotEmoji(id)}</span>;
  return <svg className={`mf mf-${id}`} viewBox="0 0 400 400" aria-hidden><Figure /></svg>;
}
