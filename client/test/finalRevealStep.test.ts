import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { finalIntroStep } from '../src/finalIntro';
import { endingStep, finalRevealStep } from '../src/questionStep';

describe('finalRevealStep – ett tryck per steg', () => {
  const press = (finalNext: HostView['finalNext']) => finalRevealStep({ finalNext });
  it('knappen säger vad nästa tryck visar', () => {
    expect(press({ stage: 'facit' })).toEqual({ label: 'Visa rätt svar', action: { type: 'nextFinal' } });
    expect(press({ stage: 'wagers' })).toEqual({ label: 'Gå till kuverten', action: { type: 'nextFinal' } });
    expect(press({ stage: 'open', place: 5 })).toEqual({ label: 'Öppna kuvertet för plats 5', action: { type: 'nextFinal' } });
    expect(press({ stage: 'duel' })).toEqual({ label: 'Visa lagen som är kvar', action: { type: 'nextFinal' } });
  });
  it('när bara vinnaren är kvar går trycket vidare till avslutningen', () => {
    expect(press({ stage: 'winner' })).toEqual({ label: 'Visa vinnaren', action: { type: 'next' } });
  });
});

describe('finalIntroStep – finalens presentation', () => {
  it('mörker, lagen ett i taget, vad som står på spel och sedan kategorin', () => {
    expect(finalIntroStep(0, 3)).toEqual({ stage: 'dark' });
    expect(finalIntroStep(2600, 3)).toEqual({ stage: 'team', team: 0 });
    expect(finalIntroStep(2600 + 1900, 3)).toEqual({ stage: 'team', team: 1 });
    // Ledaren kommer sist och får lite längre tid.
    expect(finalIntroStep(2600 + 2 * 1900 + 2300, 3)).toEqual({ stage: 'team', team: 2 });
    expect(finalIntroStep(2600 + 2 * 1900 + 2400, 3)).toEqual({ stage: 'stakes' });
    expect(finalIntroStep(60_000, 3)).toEqual({ stage: 'category' });
  });
  it('klarar ett ensamt lag', () => {
    expect(finalIntroStep(2600, 1)).toEqual({ stage: 'team', team: 0 });
    expect(finalIntroStep(5000, 1)).toEqual({ stage: 'stakes' });
  });
});

describe('endingStep – knappen i avslutningen', () => {
  it('säger vad nästa tryck visar och försvinner vid prispallen', () => {
    expect(endingStep({ endingNext: { stage: 'place', place: 4 } })).toEqual({ label: 'Visa plats 4', action: { type: 'nextEnding' } });
    expect(endingStep({ endingNext: { stage: 'duel' } })?.label).toBe('Visa lagen som är kvar');
    expect(endingStep({ endingNext: { stage: 'winner' } })?.label).toBe('Visa vinnaren');
    expect(endingStep({ endingNext: { stage: 'podium' } })?.label).toBe('Visa prispallen');
    expect(endingStep({})).toBeUndefined();
  });
});

describe('questionStep – nästa fråga av sig själv (K9)', () => {
  it('knappen visar nedräkningen och öppnar nästa fråga direkt', async () => {
    const { questionStep } = await import('../src/questionStep');
    const v = { questionNo: 1, questionCount: 2, questionReveal: { questionId: 'q1' } } as unknown as HostView;
    expect(questionStep(v, 4)).toEqual({ label: 'Nästa fråga om 4 s – tryck för direkt', action: { type: 'nextQuestion' } });
    expect(questionStep(v)).toEqual({ label: 'Nästa fråga (2 av 2)', action: { type: 'nextQuestion' } });
  });
});
