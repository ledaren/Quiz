import { describe, it, expect } from 'vitest';
import { itemNet } from '@julquiz/shared';
import { netLine } from '../src/netPoints';

describe('netLine – poängen vid facit, netto efter Grinchen', () => {
  const steal = { teamId: 'g', targetId: 'v', stolen: 3 };
  it('utan Grinchen: bara lagets poäng', () => {
    expect(netLine(itemNet(undefined, 'a', 3))).toBe('+3');
    expect(netLine(itemNet(undefined, 'a', -1))).toBe('−1');
    expect(netLine(itemNet(undefined, 'a', 0))).toBe('');
  });
  it('det bestulna laget ser att det blev noll', () => {
    expect(netLine(itemNet(steal, 'v', 3))).toBe('+3 −3 😈 = 0');
  });
  it('Grinchen ser sina egna poäng plus det stulna', () => {
    expect(netLine(itemNet(steal, 'g', 3))).toBe('+3 +3 😈 = +6');
    expect(netLine(itemNet(steal, 'g', 0))).toBe('+3 😈');
  });
  it('hjärtat: poängen en gång till', () => {
    expect(netLine(itemNet({ teamId: 'g', heart: 4 }, 'g', 4))).toBe('+4 +4 💚 = +8');
  });
  it('ett lag som Grinchen inte rörde påverkas inte', () => {
    expect(netLine(itemNet(steal, 'x', 2))).toBe('+2');
  });
});
