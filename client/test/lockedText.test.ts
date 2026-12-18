import { describe, it, expect } from 'vitest';
import { lockedText } from '../src/rounds/TeamRound';

describe('lockedText – utelåst efter en fel buzz', () => {
  it('säger −N p bara när poängen faktiskt dras', () => {
    expect(lockedText({ myWrongBuzz: true, myWrongCost: 1 })).toBe('Fel svar (−1 p) – ni är utelåsta resten av låten.');
    expect(lockedText({ myWrongBuzz: true, myWrongCost: 0.5 })).toContain('(−0,5 p)');
    expect(lockedText({ myWrongBuzz: true, myWrongCost: 0 })).toBe('Fel – ni är utelåsta resten av låten.');
    expect(lockedText({ myWrongBuzz: true })).toBe('Fel – ni är utelåsta resten av låten.');
  });
  it('utan fel buzz: bara att vänta', () => {
    expect(lockedText({})).toBe('Ni får vänta till nästa låt.');
  });
});
