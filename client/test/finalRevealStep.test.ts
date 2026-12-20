import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { endingStep, finalRevealStep } from '../src/questionStep';

const teams = [{ id: 'a', name: 'Tomtarna' }, { id: 'b', name: 'Mormors gäng' }] as HostView['teams'];

describe('finalRevealStep – tre takter per lag', () => {
  const v = { teams, finalOrder: ['b', 'a'], finalShown: 0 };
  const wager = { teamId: 'b', wager: 44, before: 44 };
  it('insatsen, svaret, sedan domen', () => {
    expect(finalRevealStep(v)).toEqual({ label: 'Visa insatsen – Mormors gäng (2 kvar)', action: { type: 'revealFinalTeam', only: 'wager' } });
    expect(finalRevealStep({ ...v, finalWager: wager })).toEqual({ label: 'Visa svaret – Mormors gäng', action: { type: 'revealFinalTeam', only: 'answer' } });
    expect(finalRevealStep({ ...v, finalWager: { ...wager, answer: 'Die Hard' } })).toEqual({ label: 'Visa rätt eller fel – Mormors gäng', action: { type: 'revealFinalTeam' } });
  });
  it('sista lagets dom kommer med vinnaren', () => {
    expect(finalRevealStep({ ...v, finalOrder: ['a', 'b'], finalShown: 1, finalWager: { ...wager, answer: 'Die Hard' } })).toEqual({ label: 'Visa vinnaren', action: { type: 'next' } });
  });
  it('ett lag utan svar har också sin svarstakt: tomt svar är inte samma sak som ovisat', () => {
    expect(finalRevealStep({ ...v, finalWager: { ...wager, answer: '' } }).action).toEqual({ type: 'revealFinalTeam' });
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
