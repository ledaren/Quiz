import type { StandingRow } from '@julquiz/shared';

/** Prispallen: lag med samma plats står på samma steg (1, 1, 3). Plats 4 och nedåt blir en lista. */
export function podium(rows: StandingRow[]): { steps: { place: number; teams: StandingRow[] }[]; rest: StandingRow[] } {
  const steps: { place: number; teams: StandingRow[] }[] = [];
  const rest: StandingRow[] = [];
  for (const r of [...rows].sort((a, b) => a.place - b.place)) {
    if (r.place > 3) { rest.push(r); continue; }
    const step = steps.find(s => s.place === r.place);
    if (step) step.teams.push(r); else steps.push({ place: r.place, teams: [r] });
  }
  return { steps, rest };
}

/** Alla lag på första plats: "A", "A och B", "A, B och C". */
export function winnersText(rows: StandingRow[]): string {
  const names = rows.filter(r => r.place === 1).map(r => r.name);
  return names.length <= 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} och ${names[names.length - 1]}`;
}

/**
 * Rader för tidslinjens etiketter. pos är procent, sorterade stigande. Jämna rader ligger ovanför linjen,
 * udda under, och avståndet till linjen växer med Math.floor(lane / 2). Prickar närmare än gap procent
 * delar aldrig rad, och nära rätt år används bara raderna under linjen, eftersom den gula stapeln står ovanför.
 * widths är etiketternas ungefärliga bredd i procent; utan dem räknas bara gap.
 */
export function labelLanes(pos: number[], correct: number, gap = 9, widths?: number[]): number[] {
  const lanes: number[] = [];
  // Två etiketter krockar om prickarna ligger närmare än gap, eller närmare än halva etiketternas bredd tillsammans.
  const room = (i: number, j: number) => Math.max(gap, widths ? (widths[i] + widths[j]) / 2 : 0);
  pos.forEach((p, i) => {
    // Den gula stapeln står ovanför linjen, så etiketter nära rätt år läggs bara under.
    const near = Math.abs(p - correct) < Math.max(gap, widths ? widths[i] : 0) / 2;
    let lane = near ? 1 : 0;
    while (pos.some((q, j) => j < i && lanes[j] === lane && Math.abs(p - q) < room(i, j))) lane += near ? 2 : 1;
    lanes.push(lane);
  });
  return lanes;
}
