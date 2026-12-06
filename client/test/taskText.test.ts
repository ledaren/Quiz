import { describe, it, expect } from 'vitest';
import { itemLabel, taskText, yearWinLabel } from '../src/taskText';

describe('taskText', () => {
  it('says what to listen for in each round type', () => {
    expect(taskText({ roundType: 'nearYear' })).toBe('Vilket år kom låten?');
    expect(taskText({ roundType: 'intro' })).toBe('Buzza när ni känner igen låten!');
    expect(taskText({ roundType: 'thread' })).toBe('Vad har låtarna gemensamt?');
    expect(taskText({ roundType: 'timeline' })).toBe('Var på tidslinjen hör låten hemma?');
  });
  it('film uses the question text of the picture', () => {
    expect(taskText({ roundType: 'film', questions: [{ id: 'f', text: 'Vilken julfilm?', points: 1 }] })).toBe('Vilken julfilm?');
    expect(taskText({ roundType: 'film' })).toBe('Vilken film?');
  });
});

describe('itemLabel', () => {
  it('counts songs, pictures and rebuses', () => {
    expect(itemLabel({ roundType: 'year', itemNo: 2, itemCount: 5 })).toBe('Låt 2 av 5');
    expect(itemLabel({ roundType: 'film', itemNo: 1, itemCount: 3 })).toBe('Bild 1 av 3');
    expect(itemLabel({ roundType: 'clues', itemNo: 1, itemCount: 2 })).toBe('Rebus 1 av 2');
  });
});

describe('yearWinLabel', () => {
  it('closest is not called right', () => {
    expect(yearWinLabel({ final: false }, 1975, 1958)).toBe('Närmast!');
    expect(yearWinLabel({ final: false }, 1958, 1958)).toBe('Exakt!');
    expect(yearWinLabel({ final: true }, 1957, 1958)).toBe('Rätt!');
  });
});
