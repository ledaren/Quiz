import { describe, it, expect } from 'vitest';
import { revealLeadsWithYear } from '../src/revealHead';

describe('revealLeadsWithYear', () => {
  it('the year leads only where the year is the answer', () => {
    expect(revealLeadsWithYear('timeline')).toBe(true);
    expect(revealLeadsWithYear('year')).toBe(true);
    expect(revealLeadsWithYear('nearYear')).toBe(true);
  });
  it('the song title leads in rounds about something else', () => {
    for (const t of ['intro', 'questions', 'lyrics', 'thread', 'film'] as const) expect(revealLeadsWithYear(t), t).toBe(false);
  });
});
