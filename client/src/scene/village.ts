/** Byn i Resan: var husen står och var lagen som gissat fel hamnar i snön. x är centrum i procent av scenens bredd. */

/** Fasta platser i snön, mellan och bredvid husen. Minst fem, så att alla lag kan ha fel på en gång. */
export const SNOW_SPOTS: readonly number[] = [20.5, 39.5, 58.5, 77.5, 92.5];

/** Ett hus per ledtråd, jämnt runt mitten av byn. Färre hus står glesare. */
export function houseXs(clues: number): number[] {
  const gap = clues > 1 ? Math.min(24, 76 / (clues - 1)) : 0;
  return Array.from({ length: clues }, (_, i) => 49 + (i - (clues - 1) / 2) * gap);
}

/** Var lagen landar när de ramlar från taken: i lagens ordning tar var och en den närmaste lediga platsen. */
export function landings(from: number[]): number[] {
  const free = [...SNOW_SPOTS];
  return from.map(x => {
    let best = 0;
    free.forEach((s, i) => { if (Math.abs(s - x) < Math.abs(free[best]! - x)) best = i; });
    return free.splice(best, 1)[0] ?? x;
  });
}
