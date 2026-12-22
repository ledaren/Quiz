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

export interface PodiumColumn { team: StandingRow; /** laget avslöjas som nummer så här, nerifrån */ at: number }

/** Pallarna från vänster till höger: 2–1–3 i mitten som på riktigt, plats fyra och nedåt ytterst. Delad placering står bredvid varandra. */
export function podiumColumns(rows: StandingRow[]): PodiumColumn[] {
  const { steps, rest } = podium(rows);
  const step = (i: number) => steps[i]?.teams.map(team => ({ team, at: rest.length + steps.length - i })) ?? [];
  const low = rest.map((team, i) => ({ team, at: rest.length - i }));
  // Ett ensamt lag nedanför pallen står till höger, två står på varsin sida.
  const left = low.length > 1 ? low.slice(0, 1) : [];
  return [...left, ...step(1), ...step(0), ...step(2), ...low.slice(left.length)];
}

/** Alla lag på första plats: "A", "A och B", "A, B och C". */
export function winnersText(rows: StandingRow[]): string {
  const names = rows.filter(r => r.place === 1).map(r => r.name);
  return names.length <= 1 ? names[0] ?? '' : `${names.slice(0, -1).join(', ')} och ${names[names.length - 1]}`;
}
