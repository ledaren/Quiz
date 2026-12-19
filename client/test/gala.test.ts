import { describe, expect, it } from 'vitest';
import { presentationStep } from '@julquiz/shared';
import { galaSounds } from '../src/gala';

describe('lagpresentationens ljud', () => {
  it('jingel, sedan virvel och cymbal för varje lag, och applåder till sist', () => {
    const at = [0, 3000, 5000, 6400, 11000, 13000, 14400, 19000].map(t => presentationStep(t, 2));
    const sounds = at.map((s, i) => galaSounds(at[i - 1], s));
    expect(sounds.map(s => s.play)).toEqual(['jingle', 'drumrollLoop', 'cymbal', undefined, 'drumrollLoop', 'cymbal', undefined, 'applause']);
    // Virveln är en loop: allt som följer på den måste stoppa den.
    expect(sounds.filter(s => s.play === 'drumrollLoop').every(s => s.loop)).toBe(true);
    expect(sounds.filter((_, i) => at[i]!.stage !== 'dark').every(s => s.stop === 'drumrollLoop')).toBe(true);
  });

  it('en TV som laddas om mitt i spelar inget i efterhand, men nästa steg hörs', () => {
    const dark = presentationStep(3500, 2);
    expect(galaSounds(undefined, dark, true)).toEqual({});
    expect(galaSounds(dark, presentationStep(5000, 2)).play).toBe('cymbal');
  });
});
