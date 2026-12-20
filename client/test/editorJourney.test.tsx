import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ItemForm } from '../src/editor/ItemForm';
import { RoundForm } from '../src/editor/RoundForm';

const step = (clue: string) => ({ clue, startMs: 0 });

describe('editor for Vart är vi på väg', () => {
  it('the round form offers destinations and the points ladder', () => {
    const html = renderToStaticMarkup(<RoundForm round={{ id: 'r', type: 'journey', title: 'Resan', items: [], settings: { cluePoints: [5, 3] } }} isLast={false} onChange={() => {}} />);
    expect(html).toContain('Vart är vi på väg?');
    expect(html).toContain('+ Lägg till resmål');
    expect(html).toContain('value="5, 3"');
    expect(html).not.toContain('Importera låtar');
  });

  it('lists the round types in order and the final only for the last round', () => {
    const opts = (isLast: boolean) => [...renderToStaticMarkup(<RoundForm round={{ id: 'r', type: 'nearYear', title: 'R', items: [] }} isLast={isLast} onChange={() => {}} />)
      .matchAll(/<option value="(\w+)"/g)].map(m => m[1]);
    expect(opts(true)).toEqual(['intro', 'nearYear', 'questions', 'lyrics', 'film', 'timeline', 'journey', 'sack', 'snippet', 'thread', 'final']);
    expect(opts(false)).not.toContain('final');
  });

  it('the destination form shows each step with a clue, a song picker and a start time', () => {
    const html = renderToStaticMarkup(<ItemForm item={{ id: 'j1', title: 'Rom', artist: '', steps: [step('Colosseum'), step('Vespa')] }} type="journey" onChange={() => {}} />);
    expect(html).toContain('value="Rom"');
    expect(html).toContain('value="Colosseum"');
    expect(html).toContain('value="Vespa"');
    expect(html).toContain('Välj låt');
    expect(html).toContain('+ Lägg till steg');
  });

  it('each step can carry an optional image, and no song name field for players', () => {
    const img = `/media/${'c'.repeat(64)}.png`;
    const html = renderToStaticMarkup(<ItemForm item={{ id: 'j1', title: 'Rom', artist: '', steps: [{ ...step('Colosseum'), image: img }, step('Vespa')] }} type="journey" onChange={() => {}} />);
    expect(html).toContain(`src="${img}"`);
    expect(html).toContain('Ta bort bilden');
    expect(html.match(/Välj bild/g)).toHaveLength(1);
    expect(html).not.toContain('visas vid facit)</span><input value="Låt');
  });

  it('stops adding at five steps and removing at two', () => {
    const five = renderToStaticMarkup(<ItemForm item={{ id: 'j1', title: 'R', artist: '', steps: ['a', 'b', 'c', 'd', 'e'].map(step) }} type="journey" onChange={() => {}} />);
    expect(five).not.toContain('+ Lägg till steg');
    const two = renderToStaticMarkup(<ItemForm item={{ id: 'j1', title: 'R', artist: '', steps: ['a', 'b'].map(step) }} type="journey" onChange={() => {}} />);
    expect(two).not.toContain('Ta bort steget');
  });
});

describe('editor for multiple choice and the final', () => {
  it('a question has the right answer and three wrong options', () => {
    const html = renderToStaticMarkup(<ItemForm item={{ id: 'a', title: 'T', artist: 'A', questions: [{ id: 'q1', text: 'Vem?', answer: 'X', wrongs: ['', '', ''] }] }} type="questions" onChange={() => {}} />);
    expect(html.match(/Fel alternativ \d/g)).toEqual(['Fel alternativ 1', 'Fel alternativ 2', 'Fel alternativ 3']);
  });

  it('the final round asks for a category', () => {
    const html = renderToStaticMarkup(<RoundForm round={{ id: 'r', type: 'final', title: 'Finalen', category: 'Julfilmer', items: [] }} isLast onChange={() => {}} />);
    expect(html).toContain('Kategori');
    expect(html).toContain('value="Julfilmer"');
  });
});

describe('quizmaster guesses panel', () => {
  it('shows only while a destination is played or revealed', async () => {
    const { HostJudge } = await import('../src/rounds/HostRound');
    const base = { roundType: 'journey', teams: [], allClueGuesses: {}, cluePoints: [10] } as unknown as import('@julquiz/shared').HostView;
    const html = (phase: string) => renderToStaticMarkup(<HostJudge view={{ ...base, phase } as typeof base} act={() => {}} />);
    expect(html('playing')).toContain('Gissningar');
    expect(html('revealed')).toContain('Gissningar');
    expect(html('lobby')).toBe('');
    expect(html('finished')).toBe('');
  });
});
