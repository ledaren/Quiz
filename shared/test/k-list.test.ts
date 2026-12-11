import { describe, it, expect } from 'vitest';
import { applyAction } from '../src/game';
import { fiftyBlocked } from '../src/powerups';
import { validateQuiz } from '../src/quiz';
import { publicView, teamView } from '../src/views';
import type { Action } from '../src/types';
import { gameWith, item, run } from './helpers';

const fifty = (teamId = 'a'): Action => ({ type: 'usePowerup', teamId, kind: 'fifty' });

describe('50/50 när den inte kan hjälpa (K6)', () => {
  it('ett utelåst lag i introt kan inte ta 50/50', () => {
    const s = run(gameWith({ type: 'intro', items: [item('i1')] }), { type: 'play' }, { type: 'buzz', teamId: 'a', now: 1 }, { type: 'judgeBuzz', correct: false });
    expect(fiftyBlocked(s, 'a')).toMatch(/utelåsta/);
    expect(teamView(s, 'a').fiftyOff).toMatch(/utelåsta/);
    expect(() => applyAction(s, fifty('a'))).toThrow(/utelåsta/);
    expect(fiftyBlocked(s, 'b')).toBeUndefined();
  });
  it('ett lag som redan gissat i steg-introt kan inte ta 50/50', () => {
    const s = run(gameWith({ type: 'snippet', items: [item('s1')] }), { type: 'play' }, { type: 'guessClue', teamId: 'a', text: 'Titel s1' });
    expect(() => applyAction(s, fifty('a'))).toThrow(/redan gissat/);
    expect(teamView(s, 'b').fiftyOff).toBeUndefined();
  });
  it('filmen säger "bilden", inte "låten"', () => {
    const s = run(gameWith({ type: 'film', items: [{ id: 'f', title: 'Ensam hemma', image: `/media/${'a'.repeat(64)}.png`, questions: [{ id: 'q', text: 'Film?', answer: 'Ensam hemma' }] }] }), { type: 'play' });
    expect(fiftyBlocked(s, 'a')).toBe('Den här bilden har ingen 50/50');
  });
});

describe('raden före tystnaden (K3)', () => {
  const lyrics = (extra: Record<string, unknown>) => gameWith({ type: 'lyrics', items: [{ ...item('l1'), pauseMs: 5000, questions: [{ id: 'q', text: 'Hur fortsätter texten?', answer: 'på jordens mörka rund' }], ...extra }] });
  it('TV:n får raden medan lagen svarar, inte innan', () => {
    let s = run(lyrics({ lineBefore: '  Nu tändas tusen juleljus ' }), { type: 'play' });
    expect(publicView(s).lineBefore).toBeUndefined();
    s = applyAction(s, { type: 'openAnswers', now: 0 });
    expect(publicView(s).lineBefore).toBe('Nu tändas tusen juleljus');
  });
  it('fältet är valfritt', () => {
    expect(validateQuiz({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'R', type: 'lyrics', items: [{ ...item('l1'), pauseMs: 5000, questions: [{ id: 'q', answer: 'x' }] }] }] }).rounds[0].items[0].lineBefore).toBeUndefined();
  });
});

describe('ställningen vid pausen i stöldvalet (K8)', () => {
  it('Grinchen ser poängen och placeringen från pausen, TV:n inte', async () => {
    const { hostView } = await import('../src/views');
    let s = run(gameWith({ type: 'nearYear', settings: { closestBonus: 0 }, items: [item('a'), item('b'), item('c')] }, ['a', 'b', 'c']),
      { type: 'adjustScore', teamId: 'a', delta: 10 }, { type: 'adjustScore', teamId: 'b', delta: 5 },
      { type: 'startIntermission' }, { type: 'revealGrinch' }, { type: 'endIntermission' });
    const grinch = s.grinch!.teamId;
    expect(teamView(s, grinch).grinch?.pauseStandings?.a).toEqual({ score: 10, place: 1 });
    expect(hostView(s).grinch?.pauseStandings?.b).toEqual({ score: 5, place: 2 });
    expect(publicView(s).grinch?.pauseStandings).toBeUndefined();
    s = run(s, { type: 'adjustScore', teamId: 'b', delta: 20 });
    expect(teamView(s, grinch).grinch?.pauseStandings?.b).toEqual({ score: 5, place: 2 });
  });
});
