import { describe, it, expect } from 'vitest';
import { publicView } from '../src/views';
import type { Action } from '../src/types';
import { HURRY_MS } from '../src/rounds/common';
import { gameWith, item, run } from './helpers';

// openAnswers i spelmotorn sätter deadline från now (0) + svarstiden.
const open: Action[] = [{ type: 'play' }, { type: 'openAnswers', now: 0 }];
const text = (teamId: string, t: string, done = false, now = 1000): Action =>
  ({ type: 'submitTexts', teamId, texts: { q1: t }, now, ...(done ? { done: true } : {}) });

describe('när alla har svarat blir det HURRY_MS kvar', () => {
  it('Närmast året: sista lagets svar kortar tiden, ett ändrat svar förlänger den inte', () => {
    const near = gameWith({ type: 'nearYear', items: [item('x', 1990)] });
    const one = run(near, ...open, { type: 'submitYear', teamId: 'a', year: 1980, now: 1000 });
    expect(one.answersClosesAt).toBe(30_000);
    const all = run(one, { type: 'submitYear', teamId: 'b', year: 1985, now: 2000 });
    expect(all.answersClosesAt).toBe(2000 + HURRY_MS);
    expect(run(all, { type: 'submitYear', teamId: 'a', year: 1990, now: 3000 }).answersClosesAt).toBe(2000 + HURRY_MS);
  });

  it('kortar aldrig en tid som redan är kortare', () => {
    const near = gameWith({ type: 'nearYear', items: [item('x', 1990)] });
    const s = run(near, ...open, { type: 'submitYear', teamId: 'a', year: 1980, now: 28_000 }, { type: 'submitYear', teamId: 'b', year: 1985, now: 28_000 });
    expect(s.answersClosesAt).toBe(30_000);
  });

  it('Tidslinjen: när alla placerat', () => {
    const tl = gameWith({ type: 'timeline', items: [item('s', 1970), item('x', 1990)] });
    const s = run(tl, ...open, { type: 'place', teamId: 'a', slot: 1, now: 1000 }, { type: 'place', teamId: 'b', slot: 0, now: 4000 });
    expect(s.answersClosesAt).toBe(4000 + HURRY_MS);
  });

  it('frånkopplade lag väntar man inte på', () => {
    const near = gameWith({ type: 'nearYear', items: [item('x', 1990)] }, ['a', 'b', 'c']);
    const s = run(near, { type: 'setConnected', teamId: 'c', connected: false }, ...open,
      { type: 'submitYear', teamId: 'a', year: 1980, now: 1000 }, { type: 'submitYear', teamId: 'b', year: 1980, now: 1500 });
    expect(s.answersClosesAt).toBe(1500 + HURRY_MS);
  });

  describe('fritext: bara "Vi är klara" räknas, inte autosparat', () => {
    const lyrics = () => gameWith({ type: 'lyrics', items: [item('x', 1990, { pauseMs: 5000, questions: [{ id: 'q1', text: 'Hur?', answer: 'så här', points: 1 }] })] });

    it('autosparade svar kortar inte tiden', () => {
      const s = run(lyrics(), ...open, text('a', 'så'), text('b', 'nå'));
      expect(s.answersClosesAt).toBe(40_000);
      expect(publicView(s).readyTeamIds).toEqual([]);
    });

    it('alla klara kortar tiden; den som ändrar sitt svar är inte klar längre', () => {
      const s = run(lyrics(), ...open, text('a', 'så här', true), text('b', 'nå', false, 2000));
      expect(publicView(s).readyTeamIds).toEqual(['a']);
      const edited = run(s, text('a', 'så där', false, 2500));
      expect(publicView(edited).readyTeamIds).toEqual([]);
      const all = run(s, text('b', 'nå', true, 3000));
      expect(all.answersClosesAt).toBe(3000 + HURRY_MS);
    });

    it('lagens svar visas först när svaren är stängda, och utan dom eller facit', () => {
      const s = run(lyrics(), ...open, text('a', 'så där'));
      expect(publicView(s).answerTexts).toBeUndefined();
      const v = publicView(run(s, { type: 'closeAnswers', now: 5000 }, { type: 'judgeText', teamId: 'a', questionId: 'q1', verdict: 'wrong' }));
      expect(v.phase).toBe('playing');
      expect(v.answerTexts).toEqual({ a: { q1: 'så där' } });
      expect(JSON.stringify(v)).not.toContain('så här');
      expect(JSON.stringify(v)).not.toContain('"wrong"');
      expect(v.reveal).toBeUndefined();
    });

    it('klar-listan nollställs på nästa låt', () => {
      const two = gameWith({ type: 'lyrics', items: [
        item('x', 1990, { pauseMs: 5000, questions: [{ id: 'q1', text: 'Hur?', answer: 'a', points: 1 }] }),
        item('y', 1991, { pauseMs: 5000, questions: [{ id: 'q1', text: 'Hur?', answer: 'b', points: 1 }] }),
      ] });
      const s = run(two, ...open, text('a', 'x', true), { type: 'reveal' }, { type: 'next' });
      expect(publicView(s).readyTeamIds).toEqual([]);
    });
  });
});

describe('när svaren stängs går flödet vidare', () => {
  it('flerval: sista lagets svar visar svaret direkt', () => {
    const mc = gameWith({ type: 'questions', items: [item('x', 1990, { questions: [
      { id: 'q1', text: 'Vilket band?', answer: 'Coldplay', wrongs: ['Keane', 'Travis', 'Snow Patrol'], points: 1 },
      { id: 'q2', text: 'Vilken stad?', answer: 'London', wrongs: ['Oslo', 'Rom', 'Paris'], points: 1 },
    ] })] });
    const s = run(mc, ...open, { type: 'submitTexts', teamId: 'a', texts: { q1: 'Coldplay' }, now: 1000 },
      { type: 'submitTexts', teamId: 'b', texts: { q1: 'Keane' }, now: 1500 }, { type: 'closeAnswers', auto: true });
    expect(s.questionShown).toBe(true);
    expect(publicView(s).questionReveal?.answer).toBe('Coldplay');
  });

  it('flerval: en frånkoppling som gör att alla har svarat visar också svaret', () => {
    const mc = gameWith({ type: 'questions', items: [item('x', 1990, { questions: [{ id: 'q1', text: 'Vilket?', answer: 'A', wrongs: ['B', 'C', 'D'], points: 1 }] })] });
    const s = run(mc, ...open, { type: 'submitTexts', teamId: 'a', texts: { q1: 'A' }, now: 1000 }, { type: 'setConnected', teamId: 'b', connected: false });
    expect(s.questionShown).toBe(true);
  });

  it('Närmast året och Tidslinjen går direkt till facit', () => {
    const near = gameWith({ type: 'nearYear', items: [item('x', 1990)] });
    const s = run(near, ...open, { type: 'submitYear', teamId: 'a', year: 1990, now: 1000 }, { type: 'closeAnswers', auto: true });
    expect(s.phase).toBe('revealed');
    expect(publicView(s).reveal!.points).toEqual({ a: 6 }); // exakt + närmast
    const tl = gameWith({ type: 'timeline', items: [item('s', 1970), item('x', 1990)] });
    expect(run(tl, ...open, { type: 'closeAnswers' }).phase).toBe('revealed');
  });

  it('fritext väntar på domen: svaren är stängda men inget facit', () => {
    const lyrics = gameWith({ type: 'lyrics', items: [item('x', 1990, { pauseMs: 5000, questions: [{ id: 'q1', text: 'Hur?', answer: 'a', points: 1 }] })] });
    const s = run(lyrics, ...open, { type: 'closeAnswers', auto: true });
    expect(s.phase).toBe('playing');
    expect(s.answersOpened).toBe(true);
  });
});
