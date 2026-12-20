import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { questionStep } from '../src/questionStep';
import { primaryStep } from '../src/pages/Host';

const v = (over: Partial<HostView>): HostView => ({
  phase: 'playing', roundType: 'questions', questionNo: 1, questionCount: 2, answersOpened: false,
  answeredTeamIds: [], teams: [{ id: 'a' }, { id: 'b' }], ...over,
} as unknown as HostView);

describe('questionStep', () => {
  it('opens the first question', () => {
    expect(questionStep(v({}))).toEqual({ label: 'Öppna fråga 1', action: { type: 'openAnswers' } });
  });
  it('shows the answer while open or once closed', () => {
    expect(questionStep(v({ phase: 'answering', answersOpened: true, answeredTeamIds: ['a'] }))).toEqual({ label: 'Visa svar (1 av 2 har svarat)', action: { type: 'showAnswer' } });
    expect(questionStep(v({ answersOpened: true, answeredTeamIds: ['a', 'b'] })).action).toEqual({ type: 'showAnswer' });
  });
  it('locks the button while the song is presented, so the answer never comes before the question', () => {
    const open = v({ phase: 'answering', answersOpened: true });
    expect(primaryStep(open, undefined, undefined, true)).toMatchObject({ label: expect.stringMatching(/^Låten presenteras/), disabled: true });
    expect(primaryStep(open).disabled).toBeUndefined();
  });
  it('goes to the next question after the answer', () => {
    expect(questionStep(v({ answersOpened: true, questionReveal: { questionId: 'q', answer: 'x', picks: {} } }))).toEqual({ label: 'Nästa fråga (2 av 2)', action: { type: 'nextQuestion' } });
  });
  it('says that the last answer brings the points, also with a single question', () => {
    const open = { answersOpened: true };
    expect(questionStep(v({ ...open, questionNo: 2 }))).toMatchObject({ label: expect.stringMatching(/^Visa svar och poäng/), action: { type: 'showAnswer' } });
    expect(questionStep(v({ ...open, questionCount: 1 })).label).toMatch(/^Visa svar och poäng/);
    expect(questionStep(v({ ...open, questionNo: 1 })).label).toMatch(/^Visa svar \(/);
  });
});
