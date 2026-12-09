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
