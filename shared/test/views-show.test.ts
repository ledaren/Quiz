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

  it('final: who has wagered, never how much', () => {
    let s = gameWith({ type: 'final', category: 'Jul', items: [{ id: 'f', questions: [{ text: 'X?', answer: 'x' }] }] });
    s.teams[0].score = 5; s.teams[1].score = 5;
    s = run(s, { type: 'placeWager', teamId: 'a', amount: 3 });
    const v = publicView(s);
    expect(v.wageredTeamIds).toEqual(['a']);
    expect(JSON.stringify(v)).not.toMatch(/"wagers?"/);
  });
});
