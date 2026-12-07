import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { questionStep } from '../src/questionStep';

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
  it('goes to the next question after the answer', () => {
    expect(questionStep(v({ answersOpened: true, questionReveal: { questionId: 'q', answer: 'x', picks: {} } }))).toEqual({ label: 'Nästa fråga (2 av 2)', action: { type: 'nextQuestion' } });
  });
  it('reveals the song after the last answer, also with a single question', () => {
    const shown = { answersOpened: true, questionReveal: { questionId: 'q', answer: 'x', picks: {} } };
    expect(questionStep(v({ ...shown, questionNo: 2 }))).toEqual({ label: 'Visa facit', action: { type: 'reveal' } });
    expect(questionStep(v({ ...shown, questionCount: 1 }))).toEqual({ label: 'Visa facit', action: { type: 'reveal' } });
  });
});
