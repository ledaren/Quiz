import { describe, it, expect } from 'vitest';
import type { HostView } from '@julquiz/shared';
import { questionStep } from '../src/questionStep';
import { primaryStep } from '../src/pages/Host';
import { sackFigureState } from '../src/rounds/Sack';
import { chosenTitle } from '../src/rounds/SackStage';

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
    expect(primaryStep(open, undefined, true)).toMatchObject({ label: expect.stringMatching(/^Låten presenteras/), disabled: true });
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

describe('Tomtens säck', () => {
  const sack = (chose: string[], choosing: boolean) => v({
    phase: 'revealed', roundType: 'sack', itemNo: 2, itemCount: 5, sackChoosing: choosing || undefined,
    teams: [{ id: 'a', name: 'Nissarna' }, { id: 'b', name: 'Rävarna' }, { id: 'c', name: 'Ugglorna' }],
    sack: Object.fromEntries(['a', 'b', 'c'].map(id => [id, { pot: 3, status: 'in', canChoose: true, ...(chose.includes(id) ? { chose: true } : {}) }])),
  } as unknown as Partial<HostView>);
  it('låter quizmastern gå vidare utan att vänta, men säger vilka som då stannar', () => {
    const step = primaryStep(sack(['a'], true));
    expect(step).toMatchObject({ label: 'Vänta inte, Rävarna och Ugglorna stannar', action: { type: 'next' }, quiet: true });
    expect(step.disabled).toBeUndefined();
  });
  it('tänder knappen när alla har valt', () => {
    const step = primaryStep(sack(['a', 'b', 'c'], false));
    expect(step.label).toBe('Nästa fråga');
    expect(step.quiet).toBeUndefined();
  });
  it('säcken knyts först när alla har valt, och spricker direkt vid fel', () => {
    const row = { pot: 3, status: 'stayed' as const };
    expect(sackFigureState({ ...row, canChoose: true }, false)).toBe('open');
    expect(sackFigureState({ ...row, canChoose: true }, true)).toBe('tied');
    expect(sackFigureState(row, false)).toBe('tied');
    expect(sackFigureState({ pot: 0, status: 'bust' }, false)).toBe('burst');
  });
  it('rubriken berättar hur många som fortsätter', () => {
    const view = sack(['a', 'b', 'c'], false);
    expect(chosenTitle(view)).toBe('Alla fortsätter!');
    view.sack!.a.status = 'stayed';
    expect(chosenTitle(view)).toBe('Två lag fortsätter!');
    view.sack!.b.status = 'stayed';
    expect(chosenTitle(view)).toBe('Ugglorna fortsätter!');
    view.sack!.c.status = 'stayed';
    expect(chosenTitle(view)).toBe('Alla stannar!');
  });
});
