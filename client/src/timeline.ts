import type { PublicView } from '@julquiz/shared';

type V = Pick<PublicView, 'timelines' | 'phase'> & { reveal?: { year: number } };

/** Luckans bokstav, samma på TV:n och i mobilen. */
export const slotLetter = (i: number) => String.fromCharCode(65 + i);

/** Luckans år: "Före 1957", "1957 – 1971" eller "Efter 1971". */
export const slotLabel = (years: number[], i: number) =>
  i === 0 ? `Före ${years[0]}` : i === years.length ? `Efter ${years[years.length - 1]}`
    : years[i - 1] === years[i] ? String(years[i]) : `${years[i - 1]} – ${years[i]}`;

/** Linjen som lagen gissade på. Vid facit ligger låtens år redan på den, så det lyfts bort. */
export function guessLine(v: V): number[] {
  const line = Object.values(v.timelines)[0] ?? [];
  const at = v.phase === 'revealed' && v.reveal ? line.lastIndexOf(v.reveal.year) : -1;
  return at < 0 ? line : line.filter((_, i) => i !== at);
}

/** Luckan där låtens år hamnar. Finns året redan på linjen är luckan efter det. */
export const rightSlot = (line: number[], year: number) => line.filter(y => y <= year).length;
