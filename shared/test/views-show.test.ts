import { describe, it, expect } from 'vitest';
import { publicView } from '../src/views';
import { gameWith, item, run } from './helpers';

describe('public view for the show', () => {
  it('carries the round scoring text and question points', () => {
    const s = gameWith({ type: 'questions', items: [item('a', 1990, { questions: [{ text: 'Vem?', answer: 'x', points: 2, wrongs: ['y', 'z', 'w'] }] })] });
    const v = publicView(s);
    expect(v.scoring).toBe('Välj rätt av fyra alternativ · Rätt svar: 2 p per fråga');
    expect(publicView(run(s, { type: 'play' })).questions).toMatchObject([{ id: 'q1', text: 'Vem?', points: 2 }]);
  });

  it('thread: points right now and only the songs already shown', () => {
    let s = gameWith({ type: 'thread', thread: 'Snö', items: [item('a'), item('b'), item('c')] });
    s = run(s, { type: 'play' });
    let v = publicView(s);
    expect(v.threadPointsNow).toBe(3);
    expect(v.threadSongs).toEqual([]);
    s = run(s, { type: 'reveal' });
    expect(publicView(s).threadSongs).toEqual([{ artist: 'Artist a', title: 'Titel a' }]);
    s = run(s, { type: 'next' });
    v = publicView(s);
    expect(v.threadPointsNow).toBe(2);
    expect(v.threadSongs).toEqual([{ artist: 'Artist a', title: 'Titel a' }]);
    expect(JSON.stringify(v)).not.toContain('Titel b');
  });

  it('final: who has wagered, never how much', () => {
    let s = gameWith({ type: 'year', final: true, settings: { yearTolerance: 2 }, items: [item('a', 1990)] });
    s.teams[0].score = 5; s.teams[1].score = 5;
    s = run(s, { type: 'placeWager', teamId: 'a', amount: 3 });
    let v = publicView(s);
    expect(v.wageredTeamIds).toEqual(['a']);
    expect(JSON.stringify(v)).not.toMatch(/"wagers"/);
    s = run(s, { type: 'placeWager', teamId: 'b', amount: 4 }, { type: 'play' }, { type: 'openAnswers', now: 0 },
      { type: 'submitYear', teamId: 'a', year: 1991, now: 1 }, { type: 'submitYear', teamId: 'b', year: 1970, now: 1 }, { type: 'reveal' });
    v = publicView(s);
    expect(v.reveal?.winners).toEqual(['a']);
    expect(JSON.stringify(v)).not.toMatch(/"wagers?"/);
  });
});
