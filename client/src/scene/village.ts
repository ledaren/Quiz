/** Byn i Resan: var husen står och var lagen som gissat fel hamnar i snön. x är centrum i procent av scenens bredd. */

/** Fasta platser i snön, mellan och bredvid husen. Minst fem, så att alla lag kan ha fel på en gång. */
export const SNOW_SPOTS: readonly number[] = [20.5, 39.5, 58.5, 77.5, 92.5];

const TOMTER = [11, 30, 49, 68, 87] as const;
/** Vilka tomter som bebyggs när ledtrådarna är färre än fem, så att platserna i snön alltid ligger bredvid husen. */
const BYAR: Record<number, readonly number[]> = { 1: [2], 2: [1, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4] };

/** Ett hus per ledtråd. Färre hus står glesare. */
export function houseXs(clues: number): number[] {
  return BYAR[clues]?.map(i => TOMTER[i]!) ?? Array.from({ length: clues }, (_, i) => 11 + i * (76 / (clues - 1)));
}

/** Så långt framför det främsta laget på kälken sitter Quizmastern, och hur mycket plats han tar. */
const DRIVER_AHEAD = 12.1;
const DRIVER_HALF = 3.5;

/**
 * Var kälken stannar vid facit: så nära x som möjligt utan att lagen på den täcker någon som jublar på ett tak,
 * och helst så att Quizmastern i släden också syns.
 * roofs är taken där någon står, med halva bredden på det som syns ovanför dem.
 */
export function clearRide(x: number, riders: number, seat: number, roofs: { x: number; half: number }[], lo: number, hi: number): number {
  const front = Math.max(riders - 1, 0) / 2 * seat;
  const hidden = (spot: number, half: number) => roofs.reduce((sum, r) => sum + Math.max(0, r.half + half - Math.abs(spot - r.x)), 0);
  const covered = (at: number) => {
    let sum = hidden(at + front + DRIVER_AHEAD, DRIVER_HALF) * .2;
    for (let k = 0; k < riders; k++) sum += hidden(at - front + k * seat, seat / 2);
    return sum;
  };
  let best = x;
  let least = covered(x);
  // Närmast först, så att kälken inte flyttar sig längre än den måste.
  for (let d = .5; least > 0 && d <= hi - lo; d += .5) {
    for (const at of [x - d, x + d]) {
      if (at < lo || at > hi) continue;
      const c = covered(at);
      if (c < least - .001) { best = at; least = c; }
    }
  }
  return best;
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
