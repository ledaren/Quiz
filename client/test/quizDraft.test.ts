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
