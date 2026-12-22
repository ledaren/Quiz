import { describe, expect, it } from 'vitest';
import { SCENES } from '../src/scene';
import { resultRows } from '../src/resultRows';
import { draw, facitFor, pills } from './sceneView';

const ROUNDS = ['intro', 'nearYear', 'film', 'lyrics', 'questions', 'snippet', 'timeline', 'thread', 'journey'] as const;

describe('alla rundor på TV:n', () => {
  it('varje runda har sin plats', () => expect(Object.keys(SCENES).sort()).toEqual([...ROUNDS].sort()));

  it.each(ROUNDS.flatMap(r => [2, 5].map(n => [r, n] as const)))('%s med %i lag: Grinchens rad och joker syns vid facit', (roundType, n) => {
    const view = facitFor(roundType, n);
    const html = draw(SCENES[roundType]!, view);
    expect(pills(html)).toHaveLength(n);
    expect(html).toContain('tog 2 poäng.');
    const first = resultRows(view)[0]!.pill;
    expect(first.label).toContain(n > 2 ? 'med joker' : 'stulna');
    expect(html).toContain(first.label);
  });

  // Skylten med svaret hänger rakt ovanför lagen: laget med raden om Grinchen måste krympa för att den ska synas.
  it.each([['questions', 1], ['lyrics', 1]] as const)('%s: laget med raden om Grinchen är mindre', (roundType, target) => {
    const sizes = (targetId?: string) => {
      const view = facitFor(roundType, 5);
      const grinch = targetId ? { teamId: 'e', targetId, stolen: 2 } : undefined;
      const html = draw(SCENES[roundType]!, { ...view, reveal: { ...view.reveal!, grinch } });
      return html.split('class="rum-team').slice(1).map(t => Number(/;width:calc\(var\(--u\) \* ([\d.]+)\)/.exec(t)![1]));
    };
    const [plain, robbed] = [sizes(), sizes('b')];
    expect(robbed[target]).toBeLessThan(plain[target]! - 3);
    expect(robbed.filter((_, i) => i !== target)).toEqual(plain.filter((_, i) => i !== target));
  });
});
