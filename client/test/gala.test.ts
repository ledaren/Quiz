import { describe, expect, it } from 'vitest';
import { PRESENT_HOST_MS, presentationStep } from '@julquiz/shared';
import { galaSounds } from '../src/gala';

describe('lagpresentationens ljud', () => {
  it('quizmastern rullar in med ett svisch och landar i applåder', () => {
    const skate = presentationStep(0, 2);
    const host = presentationStep(3000, 2);
    expect(galaSounds(undefined, skate).play).toBe('swoosh');
    expect(galaSounds(skate, host).play).toBe('applause');
  });

  it('jingel, sedan virvel och cymbal för varje lag, och applåder till sist', () => {
    const at = [0, 3000, 5000, 6400, 11000, 13000, 14400, 19000].map(t => presentationStep(PRESENT_HOST_MS + t, 2));
    const sounds = at.map((s, i) => galaSounds(at[i - 1], s));
    expect(sounds.map(s => s.play)).toEqual(['jingle', 'drumrollLoop', 'cymbal', undefined, 'drumrollLoop', 'cymbal', undefined, 'applause']);
    // Virveln är en loop: allt som följer på den måste stoppa den.
    expect(sounds.filter(s => s.play === 'drumrollLoop').every(s => s.loop)).toBe(true);
    expect(sounds.filter((_, i) => at[i]!.stage !== 'dark').every(s => s.stop === 'drumrollLoop')).toBe(true);
  });

  it('en TV som laddas om mitt i spelar inget i efterhand, men nästa steg hörs', () => {
    const dark = presentationStep(PRESENT_HOST_MS + 3500, 2);
    expect(galaSounds(undefined, dark, true)).toEqual({});
    expect(galaSounds(dark, presentationStep(PRESENT_HOST_MS + 5000, 2)).play).toBe('cymbal');
  });
});
