import type { Selection } from './RoundList';

/** "Runda 2, låt 3: …" (eller film/resmål) → vad som ska väljas när man klickar på problemet. */
export function selectionFor(problem: string): Selection {
  const m = problem.match(/^Runda (\d+)(?:, (?:låt|film|resmål) (\d+))?/);
  if (!m) return { kind: 'quiz' };
  const round = Number(m[1]) - 1;
  return m[2] ? { kind: 'item', round, item: Number(m[2]) - 1 } : { kind: 'round', round };
}
