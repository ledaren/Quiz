import { describe, it, expect } from 'vitest';
import { waitText } from '../src/waitText';

describe('waitText', () => {
  it('a year song shows where we are and that answering is near', () => {
    expect(waitText({ phase: 'playing', roundType: 'nearYear', itemNo: 3, itemCount: 5 })).toEqual({ title: 'Låt 3 av 5', text: 'Lyssna – snart får ni svara.' });
  });
  it('film counts pictures', () => {
    expect(waitText({ phase: 'playing', roundType: 'film', itemNo: 2, itemCount: 4 })).toEqual({ title: 'Bild 2 av 4', text: 'Titta på TV:n – snart får ni svara.' });
  });
  it('timeline uses the view numbers as they are', () => {
    expect(waitText({ phase: 'playing', roundType: 'timeline', itemNo: 1, itemCount: 4 })).toEqual({ title: 'Låt 1 av 4', text: 'Lyssna – snart får ni svara.' });
  });
  it('intro just says listen', () => {
    expect(waitText({ phase: 'buzzed', roundType: 'intro', itemNo: 1, itemCount: 3 })).toEqual({ title: 'Låt 1 av 3', text: 'Lyssna noga.' });
  });
  it('journey counts destinations and says to watch the TV', () => {
    expect(waitText({ phase: 'playing', roundType: 'journey', itemNo: 2, itemCount: 4 })).toEqual({ title: 'Resmål 2 av 4', text: 'Titta på TV:n – gissa när ni vet.' });
  });
  it('the final reveal happens on the TV', () => {
    expect(waitText({ phase: 'revealed', roundType: 'final', itemNo: 1, itemCount: 1 })).toEqual({ title: 'Finalen', text: 'Titta på TV:n – vi avslöjar lag för lag' });
  });
  it('a thread song waits like the other text rounds', () => {
    expect(waitText({ phase: 'playing', roundType: 'thread', itemNo: 2, itemCount: 5 })).toEqual({ title: 'Låt 2 av 5', text: 'Lyssna – snart får ni svara.' });
  });
  it('while others answer', () => {
    expect(waitText({ phase: 'answering', roundType: 'nearYear', itemNo: 2, itemCount: 3 })).toEqual({ title: 'Låt 2 av 3', text: 'Väntar på de andra lagen.' });
  });
});
