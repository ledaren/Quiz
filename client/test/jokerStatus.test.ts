import { describe, it, expect } from 'vitest';
import { jokerStatus } from '../src/rounds/Powerups';

const v = (o: Partial<Parameters<typeof jokerStatus>[0]>) => ({ phase: 'playing', roundType: 'nearYear', jokers: [], nextJokers: [], final: false, ...o }) as Parameters<typeof jokerStatus>[0];

describe('jokerStatus – vilken låt lagets joker gäller', () => {
  it('rundintrot, låten som spelas och nästa låt', () => {
    expect(jokerStatus(v({ phase: 'roundIntro', jokers: ['a'] }), 'a')).toBe('Joker på första låten – dubbla poäng');
    expect(jokerStatus(v({ jokers: ['a'] }), 'a')).toBe('Joker på den här låten – dubbla poäng');
    expect(jokerStatus(v({ phase: 'revealed', roundType: 'film', nextJokers: ['a'] }), 'a')).toBe('Joker på nästa bild – dubbla poäng');
    expect(jokerStatus(v({ roundType: 'journey', jokers: ['a'] }), 'a')).toBe('Joker på det här resmålet – dubbla poäng');
  });
  it('tomt utan joker och för andra lag', () => {
    expect(jokerStatus(v({ jokers: ['b'] }), 'a')).toBeUndefined();
  });
});
