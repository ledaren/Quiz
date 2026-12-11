import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { finalRevealStep } from '../src/questionStep';

const teams = [{ id: 'a', name: 'Tomtarna' }, { id: 'b', name: 'Mormors gäng' }] as HostView['teams'];

describe('finalRevealStep – två takter per lag (B13)', () => {
  it('först insatsen, sedan svaret', () => {
    expect(finalRevealStep({ teams, finalOrder: ['a', 'b'], finalShown: 1 })).toEqual({ label: 'Visa insatsen – Mormors gäng (1 kvar)', action: { type: 'revealFinalTeam', wagerOnly: true } });
    expect(finalRevealStep({ teams, finalOrder: ['a', 'b'], finalShown: 1, finalWager: { teamId: 'b', wager: 44, before: 44 } })).toEqual({ label: 'Visa svaret – Mormors gäng', action: { type: 'revealFinalTeam' } });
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
