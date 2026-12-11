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
