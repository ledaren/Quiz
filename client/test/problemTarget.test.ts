import { describe, it, expect } from 'vitest';
import { selectionFor } from '../src/editor/problemTarget';

describe('selectionFor', () => {
  it('jumps to the item for songs, films and destinations', () => {
    expect(selectionFor('Runda 2, låt 3: titel saknas')).toEqual({ kind: 'item', round: 1, item: 2 });
    expect(selectionFor('Runda 1, film 2: bild saknas')).toEqual({ kind: 'item', round: 0, item: 1 });
    expect(selectionFor('Runda 4, resmål 1: ledtråd 2 är tom')).toEqual({ kind: 'item', round: 3, item: 0 });
  });
  it('jumps to the round or the quiz otherwise', () => {
    expect(selectionFor('Runda 3: rubrik saknas')).toEqual({ kind: 'round', round: 2 });
    expect(selectionFor('Quizets namn saknas')).toEqual({ kind: 'quiz' });
  });
});
