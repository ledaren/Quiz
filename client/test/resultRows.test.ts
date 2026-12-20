import { describe, expect, it } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { answerRows, fitText, grinchLine, questionRows, resultPill, resultRows } from '../src/resultRows';

const teams = [{ id: 'a', name: 'Tomtarna' }, { id: 'b', name: 'Granbarren' }, { id: 'c', name: 'Pepparkakorna' }];
const reveal = { title: 'Last Christmas', artist: 'Wham!', year: 1984, answers: {}, winners: [] as string[] };
const view = (roundType: string, more: Record<string, unknown> = {}, r: Record<string, unknown> = {}) =>
  ({ roundType, phase: 'revealed', teams, jokers: [], lockedOut: [], timelines: {}, final: false, reveal: { ...reveal, ...r }, ...more }) as unknown as PublicView;
const q = (id: string) => ({ id, text: `Fråga ${id}` });

describe('answerRows', () => {
  it('visar lagens svar utan märke och poäng, i lagens ordning', () => {
    const rows = answerRows(view('film', { phase: 'playing', questions: [q('1')], answerTexts: { c: { 1: 'Frost' }, a: { 1: ' ' } } }));
    expect(rows.map(r => [r.teamId, r.verdict, r.answer, r.pill.text])).toEqual([['a', 'none', 'Inget svar', ''], ['b', 'none', 'Inget svar', ''], ['c', 'open', 'Frost', '']]);
  });
  it('flera frågor: ett omärkt svar per fråga', () => {
    const [a] = answerRows(view('lyrics', { questions: [q('1'), q('2')], answerTexts: { a: { 1: 'Ja' } } }));
    expect(a.parts).toEqual([{ mark: '', text: 'Ja' }, { mark: '', text: '–' }]);
  });
});

describe('resultRows', () => {
  it('visar alla lag i lagens ordning, även de som inte svarade', () => {
    const rows = resultRows(view('film', { questions: [q('1')] }, {
      texts: { c: { 1: 'Frost' }, a: { 1: 'Mulan' } }, judgments: { c: { 1: 'right' } }, points: { c: 3 },
    }));
    expect(rows.map(r => [r.teamId, r.verdict, r.answer, r.pill.text])).toEqual([
      ['a', 'wrong', 'Mulan', '✗ 0'], ['b', 'none', 'Inget svar', '0'], ['c', 'right', 'Frost', '✓ +3'],
    ]);
  });

  it('halvrätt har ett eget märke', () => {
    const [a] = resultRows(view('lyrics', { questions: [q('1')] }, { texts: { a: { 1: 'x' } }, judgments: { a: { 1: 'half' } }, points: { a: 1.5 } }));
    expect(a.verdict).toBe('half');
    expect(a.pill.text).toBe('½ +1,5');
  });

  it('flera frågor: ett svar per fråga och antal rätt', () => {
    const [a] = resultRows(view('questions', { questions: [q('1'), q('2')] }, {
      questionAnswers: { 1: 'Ja', 2: 'Nej' }, texts: { a: { 1: 'Ja', 2: 'Ja' } }, points: { a: 1 },
    }));
    expect(a.answer).toBe('1 av 2 rätt');
    // Svaren har redan visats fråga för fråga: bara bocken och krysset står kvar.
    expect(a.parts).toEqual([{ mark: '✓', text: '' }, { mark: '✗', text: '' }]);
  });

  it('intro: vinnaren, fel buzz med minus och lag som aldrig buzzade', () => {
    const rows = resultRows(view('intro', {}, { winners: ['a'], points: { a: 2 }, penalties: { b: -1 } }));
    expect(rows.map(r => r.verdict)).toEqual(['right', 'wrong', 'none']);
    expect(rows[1].pill.text).toMatch(/^✗ [-−]1$/);
  });

  it('klippt och skuret och resan visar när laget gissade', () => {
    const g = { clueGuesses: { a: { text: 'Wham', step: 1, verdict: 'right' } }, points: { a: 5 } };
    expect(resultRows(view('snippet', { snippetSteps: [1000, 3000] }, g))[0].sub).toBe('efter 3 s');
    expect(resultRows(view('snippet', { snippetSteps: [1000, 3000] }, g))[1].answer).toBe('Ingen gissning');
  });

  it('närmast året: gissningen, hur nära och hur många år fel', () => {
    const rows = resultRows(view('nearYear', {}, { answers: { a: 1984, b: 1990 }, closest: ['a'], points: { a: 5 } }));
    expect(rows[0]).toMatchObject({ verdict: 'right', answer: '1984', sub: 'Exakt!' });
    expect(rows[1]).toMatchObject({ verdict: 'wrong', answer: '1990', sub: '6 år fel' });
  });

  it('tomtesäcken: pillret visar vad som ligger i säcken', () => {
    const rows = resultRows(view('sack', { questions: [q('1')], sack: { a: { pot: 3, status: 'in' }, b: { pot: 2, status: 'bust' } } }, {
      questionAnswers: { 1: 'Ja' }, texts: { a: { 1: 'Ja' }, b: { 1: 'Nej' } },
    }));
    expect(rows[0].pill.text).toBe('🎅 3 p');
    expect(rows[1].pill.text).toBe('💥 0 p');
  });
});

describe('resultPill', () => {
  it('stulna poäng står överstrukna med det laget fick kvar', () => {
    const v = view('film', {}, { points: { a: 3, b: 1 }, grinch: { teamId: 'b', targetId: 'a', stolen: 3 } });
    expect(resultPill(v, 'a', 'right')).toMatchObject({ struck: '+3', text: '0' });
    expect(resultPill(v, 'b', 'right').struck).toBeUndefined();
  });
  it('jokern syns bara på poäng', () => {
    const v = view('film', { jokers: ['a', 'b'] }, { points: { a: 6 } });
    expect(resultPill(v, 'a', 'right').text).toBe('✓ +6 🃏');
    expect(resultPill(v, 'b', 'wrong').text).toBe('✗ 0');
  });
});

describe('grinchLine', () => {
  const g = (r: Record<string, unknown>, unmasked = false) => view('film', { grinch: { unmasked } }, { grinch: { teamId: 'b', ...r } });
  it('står hos det bestulna laget och säger vem det var', () => {
    const v = g({ targetId: 'a', stolen: 3 }, true);
    expect(grinchLine(v, 'a')).toEqual({ text: 'Det var Granbarren som var Grinchen! De tog 3 poäng.', heart: false });
    expect(grinchLine(v, 'b')).toBeUndefined();
    expect(grinchLine(v, 'c')).toBeUndefined();
  });
  it('tomhänt: säger varför, det är det bestulna lagets poäng som räknas', () => {
    expect(grinchLine(g({ targetId: 'a', stolen: 0 }), 'a')?.text).toBe('Grinchen Granbarren försökte stjäla, men här fanns inga poäng att ta.');
  });
  it('hjärtat står hos Grinchen själv', () => {
    expect(grinchLine(g({ heart: 4 }), 'b')).toMatchObject({ heart: true, text: expect.stringContaining('+4') });
    expect(grinchLine(g({ heart: 4 }), 'a')).toBeUndefined();
  });
  it('utan Grinch på låten står ingenting', () => {
    expect(grinchLine(view('film'), 'a')).toBeUndefined();
  });
});

describe('questionRows', () => {
  it('visar rätt eller fel men inga poäng före låtens facit', () => {
    const rows = questionRows(view('questions', { questions: [q('1')], questionReveal: { questionId: '1', answer: 'Ja', picks: { a: 'Ja', b: 'Nej' } } }));
    expect(rows.map(r => [r.verdict, r.pill.text])).toEqual([['right', '✓'], ['wrong', '✗'], ['none', '–']]);
  });
});

describe('fitText', () => {
  it('låter korta texter vara stora och bryter aldrig det längsta ordet', () => {
    expect(fitText('Frost', 2.9, 44)).toBe(2.9);
    const word = 'Pepparkakshusbyggarmästarna';
    expect(fitText(word, 2.9, 25) * word.length * 0.58).toBeLessThanOrEqual(25.1);
  });
  it('krymper långa svar men inte under minsta läsbara storlek', () => {
    expect(fitText('ord '.repeat(40), 2.9, 44)).toBeLessThan(2.9);
    expect(fitText('ord '.repeat(400), 2.9, 44)).toBe(1.3);
  });
});

describe('Grinchens poäng på tavlan', () => {
  it('Grinchens lag får hela summan med bytet, och det egna pillret sparas till innan', () => {
    const v = view('nearYear', {}, { answers: { a: 1984, b: 1985 }, points: { a: 3, b: 1 }, grinch: { teamId: 'b', targetId: 'a', stolen: 3 } });
    expect(resultPill(v, 'b', 'right')).toMatchObject({ text: '+4', loot: true });
    const rows = resultRows(v);
    expect(rows.find(r => r.teamId === 'a')!.before).toMatchObject({ text: expect.stringContaining('+3') });
    expect(rows.find(r => r.teamId === 'a')!.before!.struck).toBeUndefined();
    expect(rows.find(r => r.teamId === 'b')!.before!.text).toContain('+1');
  });
  it('hjärtat räknas in', () => {
    const v = view('film', {}, { points: { b: 6 }, grinch: { teamId: 'b', heart: 6 } });
    expect(resultPill(v, 'b', 'right')).toMatchObject({ text: '+12', loot: true });
  });
  it('utan byte ändras inget', () => {
    const v = view('nearYear', {}, { answers: { a: 1950, b: 1984 }, points: { a: 0, b: 3 }, grinch: { teamId: 'b', targetId: 'a', stolen: 0 } });
    expect(resultPill(v, 'b', 'right').text).toBe('✓ +3');
    expect(resultRows(v).every(r => !r.before)).toBe(true);
  });
});
