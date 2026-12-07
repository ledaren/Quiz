import { describe, it, expect } from 'vitest';
import { judgingOpen } from '../src/judging';

describe('judgingOpen', () => {
  it('locks the final once it is revealed – the awards are fixed', () => {
    expect(judgingOpen('final', 'answering')).toBe(true);
    expect(judgingOpen('final', 'revealed')).toBe(false);
  });
  it('lets the host correct other rounds after the reveal', () => {
    expect(judgingOpen('film', 'revealed')).toBe(true);
  });
});
