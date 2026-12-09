import { describe, it, expect } from 'vitest';
import { validateQuiz, scoringText } from '../src';

const song = (id: string, year = 1980, extra: Record<string, unknown> = {}) =>
  ({ id, spotifyUri: `spotify:track:${id}`, title: `T${id}`, artist: 'A', year, ...extra });
const round = (r: Record<string, unknown>) => validateQuiz({ id: 'q', title: 'Q', rounds: [r] }).rounds[0];

describe('scoringText', () => {
  it('near year: the scale', () => {
    expect(scoringText(round({ id: 'r', type: 'nearYear', title: 'Å', items: [song('a')] }))).toBe('Exakt: 5 p · ±2 år: 3 p · ±5 år: 1 p · Närmast av alla: +1 p');
  });
  it('intro: points and lock-out', () => {
    expect(scoringText(round({ id: 'r', type: 'intro', title: 'I', items: [song('a')] }))).toBe('Rätt titel: 3 p · Artisten också: +1 p · Fel buzz: −1 p och utelåsta resten av låten');
    expect(scoringText(round({ id: 'r', type: 'intro', title: 'I', items: [song('a')], settings: { artistBonus: 0, wrongPenalty: 0 } })))
      .toBe('Rätt titel: 3 p · Fel buzz: utelåsta resten av låten');
  });
  const wrongs = ['a', 'b', 'c'];
  it('questions: one points value is named, four choices', () => {
    const r = round({ id: 'r', type: 'questions', title: 'F', items: [song('a', 1980, { questions: [{ text: 'X?', answer: 'x', wrongs }, { text: 'Y?', answer: 'y', wrongs }] })] });
    expect(scoringText(r)).toBe('Välj rätt av fyra alternativ · Rätt svar: 2 p per fråga · Alla rätt på en låt: +1 p');
  });
  it('questions: mixed points refer to the question', () => {
    const r = round({ id: 'r', type: 'questions', title: 'F', items: [song('a', 1980, { questions: [{ text: 'X?', answer: 'x', points: 1, wrongs }, { text: 'Y?', answer: 'y', wrongs }] })] });
    expect(scoringText(r)).toBe('Välj rätt av fyra alternativ · Rätt svar: poängen står vid frågan · Alla rätt på en låt: +1 p');
  });
  it('film: free text, half counts half', () => {
    const r = round({ id: 'r', type: 'film', title: 'F', items: [{ id: 'a', title: 'Film', image: `/media/${'a'.repeat(64)}.png`, questions: [{ answer: 'Film' }] }] });
    expect(scoringText(r)).toBe('Rätt film: 3 p');
  });
  it('timeline: card points', () => {
    const r = round({ id: 'r', type: 'timeline', title: 'T', items: [song('a'), song('b')] });
    expect(scoringText(r)).toBe('Rätt placerad: 3 p och kortet');
  });
  it('journey: points per clue', () => {
    const r = round({ id: 'r', type: 'journey', title: 'L', items: [{ id: 'a', title: 'Svar', steps: [{ clue: '1' }, { clue: '2' }, { clue: '3' }] }] });
    expect(scoringText(r)).toBe('Ledtråd 1: 10 p · 2: 8 p · 3: 6 p · En gissning per resmål');
  });
  it('final: wager on the category', () => {
    const r = round({ id: 'r', type: 'final', title: 'F', category: 'Jul', items: [{ id: 'a', questions: [{ text: 'X?', answer: 'x' }] }] });
    expect(scoringText(r)).toBe('Satsa på kategorin innan frågan visas · Har ni under 5 p får ni ändå satsa 5 · Rätt: ni vinner insatsen · Fel: ni förlorar den');
  });
});
