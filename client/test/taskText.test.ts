import { describe, it, expect } from 'vitest';
import { itemLabel, jokerHint, nextUnit, lastClueWarning, pointsLabel, taskText, unitWord, yearWinLabel } from '../src/taskText';

describe('taskText', () => {
  it('says what to listen for in each round type', () => {
    expect(taskText({ roundType: 'nearYear' })).toBe('Vilket år kom den här inspelningen?');
    expect(taskText({ roundType: 'intro' })).toBe('Buzza och säg titeln!');
    expect(taskText({ roundType: 'journey' })).toBe('Vart är vi på väg?');
    expect(taskText({ roundType: 'questions' })).toBe('Lyssna och välj rätt alternativ');
    expect(taskText({ roundType: 'timeline' })).toBe('Var på tidslinjen hör låten hemma?');
  });
  it('the final shows the category at the round intro and the question after', () => {
    expect(taskText({ roundType: 'final', phase: 'roundIntro', category: 'Julfilmer' })).toBe('Kategori: Julfilmer');
    expect(taskText({ roundType: 'final', phase: 'playing', category: 'Julfilmer', questions: [{ id: 'q', text: 'Vilken film?', points: 1 }] })).toBe('Vilken film?');
  });
  it('the final question shows no points – the wager decides', () => {
    expect(pointsLabel({ roundType: 'final' }, 1)).toBe('');
    expect(pointsLabel({ roundType: 'film' }, 2)).toBe('2 p');
    // Tomtesäcken: säckens värde för frågan, inte frågans standardpoäng.
    expect(pointsLabel({ roundType: 'sack', sackValue: 3 }, 2)).toBe('+3 p');
  });
  it('film uses the question text of the picture', () => {
    expect(taskText({ roundType: 'film', questions: [{ id: 'f', text: 'Vilken julfilm?', points: 1 }] })).toBe('Vilken julfilm?');
    expect(taskText({ roundType: 'film' })).toBe('Vilken film?');
  });
});

describe('itemLabel', () => {
  it('counts songs, pictures and destinations', () => {
    expect(itemLabel({ roundType: 'nearYear', itemNo: 2, itemCount: 5 })).toBe('Låt 2 av 5');
    expect(itemLabel({ roundType: 'film', itemNo: 1, itemCount: 3 })).toBe('Bild 1 av 3');
    expect(itemLabel({ roundType: 'journey', itemNo: 1, itemCount: 2 })).toBe('Resmål 1 av 2');
  });
});

describe('yearWinLabel', () => {
  it('closest is not called right', () => {
    expect(yearWinLabel(1975, 1958)).toBe('Närmast!');
    expect(yearWinLabel(1958, 1958)).toBe('Exakt!');
  });
});

describe('unitWord och jokerHint – rätt ord för rundan', () => {
  it('jokern i rundintrot gäller första låten, frågan, bilden eller resmålet', () => {
    expect(unitWord('nearYear', 'first')).toBe('låten');
    expect(unitWord('sack', 'first')).toBe('frågan');
    expect(unitWord('film', 'first')).toBe('bilden');
    expect(unitWord('journey', 'first')).toBe('resmålet');
    expect(unitWord('snippet', 'first')).toBe('låten');
  });
  it('jokern vid facit gäller nästa', () => {
    expect((['nearYear', 'sack', 'film', 'journey'] as const).map(nextUnit)).toEqual(['nästa låt', 'nästa fråga', 'nästa bild', 'nästa resmål']);
  });
  it('50/50 och stölden', () => {
    expect(unitWord('questions', 'fifty')).toBe('frågan');
    expect(unitWord('questions', 'steal')).toBe('låten');
    expect(unitWord('journey', 'steal')).toBe('resan');
    expect(unitWord('film', 'fifty')).toBe('bilden');
  });
  it('första rundan: spara jokern; sedan en fråga, inte en order', () => {
    expect(jokerHint({ roundType: 'nearYear', roundNo: 1 }, 1)).toBe('🃏 Jokern dubblar en enda låt – en gång per kväll. Ta den i mobilen före låten ni tror på!');
    expect(jokerHint({ roundType: 'film', roundNo: 3 }, 1)).toBe('🃏 Vill ni köra jokern på första bilden? Ta den i mobilen nu.');
    expect(jokerHint({ roundType: 'nearYear', roundNo: 1 }, 2)).toContain('2 gånger per kväll');
  });
});

describe('lastClueWarning – sista ledtråden i resan', () => {
  it('bara på sista ledtråden', () => {
    expect(lastClueWarning({ roundType: 'journey', clueStep: 4, clueCount: 5, cluePointsNow: 2 })).toBe('Sista ledtråden – 2 p. Bromsa nu eller aldrig!');
    expect(lastClueWarning({ roundType: 'journey', clueStep: 3, clueCount: 5, cluePointsNow: 4 })).toBe('');
    expect(lastClueWarning({ roundType: 'snippet', clueStep: 3, clueCount: 4, cluePointsNow: 1 })).toBe('');
  });
});
