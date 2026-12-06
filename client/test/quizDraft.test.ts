import { describe, it, expect } from 'vitest';
import { addTracks, formatTime, moveItem, parseTime } from '../src/editor/quizDraft';

const track = (id: string) => ({ spotifyId: id, spotifyUri: `spotify:track:${id}`, title: `T${id}`, artist: 'A', year: 1984, album: 'Alb', durationMs: 1000 });

describe('quizDraft', () => {
  it('parseTime accepts m:ss, s and rejects junk', () => {
    expect(parseTime('1:05')).toBe(65_000);
    expect(parseTime(' 0:07.5 ')).toBe(7_500);
    expect(parseTime('42')).toBe(42_000);
    expect(parseTime('12:00')).toBe(720_000);
    expect(parseTime('1:75')).toBeUndefined();
    expect(parseTime('abc')).toBeUndefined();
    expect(parseTime('')).toBeUndefined();
    expect(parseTime('-3')).toBeUndefined();
  });

  it('formatTime', () => {
    expect(formatTime(65_000)).toBe('1:05');
    expect(formatTime(7_500)).toBe('0:07.5');
    expect(formatTime(61_340)).toBe('1:01.3');
    expect(formatTime(0)).toBe('0:00');
    expect(parseTime(formatTime(123_400))).toBe(123_400);
  });

  it('addTracks gives duplicate ids a suffix', () => {
    const round = { id: 'r', type: 'year', title: 'R', items: [{ id: 'a', spotifyUri: 'spotify:track:a', title: 'x', artist: 'y', year: 1 }] };
    const out = addTracks(round, [track('a'), track('b'), track('a')]);
    expect(out.items.map(i => i.id)).toEqual(['a', 'a-2', 'b', 'a-3']);
    expect(out.items[2]).toEqual({ id: 'b', spotifyUri: 'spotify:track:b', title: 'Tb', artist: 'A', year: 1984, album: 'Alb', startMs: 0 });
    expect(round.items).toHaveLength(1);
  });

  it('moveItem up and down at the ends', () => {
    expect(moveItem(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(['a', 'b', 'c'], 1, 1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c']);
    expect(moveItem(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c']);
  });
});

describe('addFilm', () => {
  it('adds a film item with the default question and unique id', async () => {
    const { addFilm } = await import('../src/editor/quizDraft');
    const one = addFilm({ items: [] });
    expect(one.items).toEqual([{ id: 'f1', title: '', artist: '', questions: [{ id: 'q1', text: 'Vilken film?', answer: '' }] }]);
    const two = addFilm({ items: [{ ...one.items[0], id: 'f2' }] });
    expect(two.items.map(i => i.id)).toEqual(['f2', 'f1']);
    expect(addFilm(two).items.map(i => i.id)).toEqual(['f2', 'f1', 'f3']);
  });
});

import { quizProblems, DEFAULT_NEAR_SCALE } from '@julquiz/shared';
import { setNearStep } from '../src/editor/quizDraft';
describe('near year draft', () => {
  it('nearYear draft round validates', () => {
    const round = addTracks({ id: 'r', type: 'nearYear', title: 'Närmast', items: [], settings: { nearScale: [{ within: 0, points: 4 }], sliderMin: 1960 } }, [track('a')]);
    expect(quizProblems({ id: 'q', title: 'Q', rounds: [round] })).toEqual([]);
  });
  it('setNearStep edits a copy of the default scale', () => {
    const s = setNearStep(undefined, 0, 'points', '4');
    expect(s.nearScale).toEqual([{ within: 0, points: 4 }, { within: 2, points: 3 }, { within: 5, points: 1 }]);
    expect(DEFAULT_NEAR_SCALE[0].points).toBe(5);
  });
  it('setNearStep keeps a row while one field is cleared, removes it when both are', () => {
    const half = setNearStep({}, 1, 'within', '');
    expect(half.nearScale).toEqual([{ within: 0, points: 5 }, { points: 3 }, { within: 5, points: 1 }]);
    expect(setNearStep(half, 1, 'within', '3').nearScale).toEqual([{ within: 0, points: 5 }, { within: 3, points: 3 }, { within: 5, points: 1 }]);
    expect(setNearStep(half, 1, 'points', '').nearScale).toEqual([{ within: 0, points: 5 }, { within: 5, points: 1 }]);
  });
  it('setNearStep appends a new row', () => {
    expect(setNearStep({ nearScale: [{ within: 0, points: 5 }] }, 1, 'within', '3').nearScale).toEqual([{ within: 0, points: 5 }, { within: 3, points: 0 }]);
  });
});

describe('Ledtrådar draft', () => {
  it('adds an empty rebus with a free id', async () => {
    const { addClue } = await import('../src/editor/quizDraft');
    const one = addClue({ items: [] });
    expect(one.items).toEqual([{ id: 'c1', title: '', artist: '', clues: [] }]);
    expect(addClue({ items: [{ ...one.items[0] }] }).items.map(i => i.id)).toEqual(['c1', 'c2']);
  });
  it('reads one clue per line, trimmed, empty lines dropped', async () => {
    const { cluesFromText } = await import('../src/editor/quizDraft');
    expect(cluesFromText(' 🎅 ❤️ \n\n🇸🇪 🎬\r\n  1999  \n')).toEqual(['🎅 ❤️', '🇸🇪 🎬', '1999']);
    expect(cluesFromText('')).toEqual([]);
  });
  it('reads the points ladder', async () => {
    const { parseCluePoints } = await import('../src/editor/quizDraft');
    expect(parseCluePoints('10, 8, 6')).toEqual([10, 8, 6]);
    expect(parseCluePoints('10,,8')).toEqual([10, 8]);
    expect(parseCluePoints('  ')).toBeUndefined();
    expect(parseCluePoints('a')).toBeUndefined();
  });
});
