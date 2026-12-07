import { describe, it, expect } from 'vitest';
import { validateQuiz, scoringText } from '../src';

const song = (id: string, year = 1980, extra: Record<string, unknown> = {}) =>
  ({ id, spotifyUri: `spotify:track:${id}`, title: `T${id}`, artist: 'A', year, ...extra });
const round = (r: Record<string, unknown>) => validateQuiz({ id: 'q', title: 'Q', rounds: [r] }).rounds[0];

describe('scoringText', () => {
  it('year: closest and exact bonus', () => {
    expect(scoringText(round({ id: 'r', type: 'year', title: 'Å', items: [song('a')] }))).toBe('Närmast: 1 p · Exakt rätt: 2 p extra');
  });
  it('near year: the scale', () => {
    expect(scoringText(round({ id: 'r', type: 'nearYear', title: 'Å', items: [song('a')] }))).toBe('Exakt: 5 p · ±2 år: 3 p · ±5 år: 1 p');
  });
  it('intro: points and lock-out', () => {
    expect(scoringText(round({ id: 'r', type: 'intro', title: 'I', items: [song('a')] }))).toBe('Rätt svar: 2 p · Fel svar: utelåsta resten av låten');
  });
  const wrongs = ['a', 'b', 'c'];
  it('questions: one points value is named, four choices', () => {
    const r = round({ id: 'r', type: 'questions', title: 'F', items: [song('a', 1980, { questions: [{ text: 'X?', answer: 'x', wrongs }, { text: 'Y?', answer: 'y', wrongs }] })] });
    expect(scoringText(r)).toBe('Välj rätt av fyra alternativ · Rätt svar: 1 p per fråga');
  });
  it('questions: mixed points refer to the question', () => {
    const r = round({ id: 'r', type: 'questions', title: 'F', items: [song('a', 1980, { questions: [{ text: 'X?', answer: 'x', wrongs }, { text: 'Y?', answer: 'y', points: 2, wrongs }] })] });
    expect(scoringText(r)).toBe('Välj rätt av fyra alternativ · Rätt svar: poängen står vid frågan');
  });
  it('film: free text, half counts half', () => {
    const r = round({ id: 'r', type: 'film', title: 'F', items: [{ id: 'a', title: 'Film', image: `/media/${'a'.repeat(64)}.png`, questions: [{ answer: 'Film' }] }] });
    expect(scoringText(r)).toBe('Rätt svar: 1 p · Halvrätt: halva poängen');
  });
  it('thread: falling points', () => {
    const r = round({ id: 'r', type: 'thread', title: 'R', thread: 'Snö', items: [song('a'), song('b'), song('c')] });
    expect(scoringText(r)).toBe('Rätt på låt 1: 3 p · låt 2: 2 p · låt 3: 1 p · En gissning per låt');
  });
  it('timeline: card points', () => {
    const r = round({ id: 'r', type: 'timeline', title: 'T', items: [song('a'), song('b')] });
    expect(scoringText(r)).toBe('Rätt placerad: 1 p och kortet');
  });
  it('journey: points per clue', () => {
    const r = round({ id: 'r', type: 'journey', title: 'L', items: [{ id: 'a', title: 'Svar', steps: [{ clue: '1' }, { clue: '2' }, { clue: '3' }] }] });
    expect(scoringText(r)).toBe('Ledtråd 1: 10 p · 2: 8 p · 3: 6 p · En gissning per resmål');
  });
  it('final year: tolerance and the wager', () => {
    const r = round({ id: 'r', type: 'year', title: 'F', final: true, settings: { yearTolerance: 2 }, items: [song('a')] });
    expect(scoringText(r)).toBe('Gissa året – inom ±2 år räknas som rätt · Rätt: ni vinner insatsen · Fel: ni förlorar den');
  });
  it('final year without tolerance needs the exact year', () => {
    const r = round({ id: 'r', type: 'year', title: 'F', final: true, items: [song('a')] });
    expect(scoringText(r)).toBe('Gissa exakt rätt år · Rätt: ni vinner insatsen · Fel: ni förlorar den');
  });
});
