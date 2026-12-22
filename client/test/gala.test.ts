import { describe, expect, it } from 'vitest';
import { presentationStep } from '@julquiz/shared';
import { galaSounds, settledStep } from '../src/gala';

const IDS = ['a', 'b'];
const step = (show: string, ms: number, opening?: boolean) => presentationStep({ show, at: 0, opening, dropAt: 0 }, ms, IDS);

describe('lagpresentationens ljud', () => {
  it('spelar rätt ljud i varje steg', () => {
    const steps = [step('host', -1), step('host', 0), step('host', 2400), step('a', 0, true), step('a', 3000, true), step('a', 5000, true), step('a', 6400, true), step('b', 0), step('b', 2000), step('b', 3400), step('lineup', 0)];
    const sounds = steps.map((s, i) => galaSounds(steps[i - 1], s));
    // Entrén har introlåten: den sköter smällen själv, och bara applåden läggs till.
    expect(sounds.map(s => s.play)).toEqual([undefined, undefined, 'applause', 'jingle', 'drumrollLoop', 'cymbal', undefined, 'drumrollLoop', 'cymbal', undefined, 'applause']);
    // Virveln är en loop: allt som följer på den måste stoppa den.
    expect(sounds.filter(s => s.play === 'drumrollLoop').every(s => s.loop)).toBe(true);
    expect(sounds.filter((_, i) => steps[i]!.stage !== 'dark' && steps[i - 1]?.stage === 'dark').every(s => s.stop === 'drumrollLoop')).toBe(true);
  });

  it('uppladdningen är tyst till musik, och utan musik slår TV:n trumvirveln själv', () => {
    const build = [20_000, 12_000, 8000, 3000, 2000, 1000, 100].map(left => step('host', -left));
    const sounds = (drums: boolean) => build.map((s, i) => galaSounds(build[i - 1], s, false, drums));
    expect(sounds(false).every(s => !s.play && s.stop === 'drumrollLoop')).toBe(true);
    expect(sounds(true).map(s => s.play)).toEqual([undefined, 'gong', 'drumrollLoop', 'tick', 'tick', 'tick', undefined]);
    // Virveln rullar under hela nedräkningen och tystnar i mörkret före smällen.
    expect(sounds(true).map(s => !!s.stop)).toEqual([true, true, false, false, false, false, true]);
    expect(sounds(true)[2]!.loop).toBe(true);
  });

  it('utan introlåt slår TV:n cymbalen själv när quizmastern kör in', () => {
    expect(galaSounds(step('host', -1), step('host', 0), false, true)).toEqual({ stop: 'drumrollLoop', play: 'cymbal' });
    expect(galaSounds(step('host', -1), step('host', 0))).toEqual({ stop: 'drumrollLoop' });
  });

  it('minskad rörelse visar steget färdigt, och smällen hörs ändå', () => {
    expect(settledStep({ show: 'host', at: 0 }, IDS)).toEqual({ stage: 'host', team: -1 });
    expect(settledStep({ show: 'a', at: 0, opening: true }, IDS)).toEqual({ stage: 'motto', team: 0 });
    expect(settledStep({ show: 'lineup', at: 0 }, IDS)).toEqual({ stage: 'lineup', team: 2 });
    expect(galaSounds(step('host', 9000), settledStep({ show: 'a', at: 0 }, IDS))).toEqual({ stop: 'drumrollLoop', play: 'cymbal' });
  });

  it('omladdad TV är tyst i steget som redan har visats', () => {
    expect(galaSounds(undefined, step('a', 9000), true)).toEqual({});
    expect(galaSounds(step('a', 0), step('a', 2000)).play).toBe('cymbal');
  });

  it('ett nytt lag ändrar inte steget som visas', () => {
    expect(presentationStep({ show: 'b', at: 0 }, 5000, [...IDS, 'c'])).toEqual(step('b', 5000));
    // Alla lag visas redan: podierna blir fler, men applåden kommer inte en gång till.
    expect(galaSounds(step('lineup', 0), { stage: 'lineup', team: 3 })).toEqual({});
  });
});
