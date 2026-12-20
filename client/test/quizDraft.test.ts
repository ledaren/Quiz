import { describe, it, expect } from 'vitest';
import { addTracks, finalLoss, formatTime, moveItem, parseTime, patched, updateItem, updateRound } from '../src/editor/quizDraft';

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

describe('journey and final drafts', () => {
  it('lists the round types in order, the final only for the last round', async () => {
    const { typeOptions } = await import('../src/editor/quizDraft');
    expect(typeOptions(true, 'nearYear')).toEqual(['intro', 'nearYear', 'questions', 'lyrics', 'film', 'timeline', 'journey', 'sack', 'snippet', 'thread', 'final']);
    expect(typeOptions(false, 'nearYear')).not.toContain('final');
    expect(typeOptions(false, 'final')).toContain('final');
  });
  it('adds a destination with two empty steps and a free id', async () => {
    const { addJourney } = await import('../src/editor/quizDraft');
    const one = addJourney({ items: [] });
    expect(one.items).toEqual([{ id: 'j1', title: '', artist: '', steps: [{ clue: '', startMs: 0 }, { clue: '', startMs: 0 }] }]);
    expect(addJourney({ items: [{ ...one.items[0] }] }).items.map(i => i.id)).toEqual(['j1', 'j2']);
  });
  it('adds steps up to five and removes down to two', async () => {
    const { addJourney, addStep, removeStep } = await import('../src/editor/quizDraft');
    let item = addJourney({ items: [] }).items[0];
    for (let i = 0; i < 5; i++) item = addStep(item);
    expect(item.steps).toHaveLength(5);
    for (let i = 0; i < 5; i++) item = removeStep(item, 0);
    expect(item.steps).toHaveLength(2);
  });
  it('a new multiple choice question has three empty wrong options', async () => {
    const { newQuestion } = await import('../src/editor/quizDraft');
    expect(newQuestion('questions', [])).toEqual({ id: 'q1', text: '', answer: '', wrongs: ['', '', ''] });
    expect(newQuestion('lyrics', [{ id: 'q1' }])).toEqual({ id: 'q2', text: 'Hur fortsätter texten?', answer: '' });
  });
  it('a new final has an empty category, one item and one question', async () => {
    const { changeType } = await import('../src/editor/quizDraft');
    const r = changeType({ id: 'r', type: 'nearYear', title: 'R', items: [] }, 'final');
    expect(r.category).toBe('');
    expect(r.items).toHaveLength(1);
    expect(r.items[0].questions).toHaveLength(1);
    expect(changeType(r, 'nearYear').category).toBeUndefined();
  });
  it('reads the points ladder', async () => {
    const { parseCluePoints } = await import('../src/editor/quizDraft');
    expect(parseCluePoints('10, 8, 6')).toEqual([10, 8, 6]);
    expect(parseCluePoints('10,,8')).toEqual([10, 8]);
    expect(parseCluePoints('  ')).toBeUndefined();
    expect(parseCluePoints('a')).toBeUndefined();
  });
});

describe('sena ändringar i editorn', () => {
  const quiz = () => ({ id: 'q', title: 'Q', rounds: [{ id: 'r1', type: 'film', title: 'R', items: [{ id: 'f1', title: 'Gammal', artist: '' }, { id: 'f2', title: 'Två', artist: '' }] }] });
  const R = { id: 'r1', at: 0 };

  it('en bild som laddats upp läggs på låten som den ser ut nu', () => {
    const typed = updateItem(quiz(), R, { id: 'f1', at: 0 }, it => patched(it, { title: 'Ensam hemma' }));
    const done = updateItem(typed, R, { id: 'f1', at: 0 }, it => patched(it, { image: '/media/a.png' }));
    expect(done.rounds[0].items[0]).toMatchObject({ title: 'Ensam hemma', image: '/media/a.png' });
  });

  it('följer låten om den har flyttats, och gör inget om den är borttagen', () => {
    const q = quiz();
    q.rounds[0].items.reverse();
    expect(updateItem(q, R, { id: 'f1', at: 0 }, it => patched(it, { image: 'x' })).rounds[0].items.map(i => (i as { image?: string }).image)).toEqual([undefined, 'x']);
    q.rounds[0].items = q.rounds[0].items.filter(i => i.id !== 'f1');
    expect(updateItem(q, R, { id: 'f1', at: 0 }, it => patched(it, { image: 'x' }))).toEqual(q);
    expect(updateRound(q, { id: 'borta', at: 0 }, r => ({ ...r, title: 'X' }))).toEqual(q);
  });

  it('två låtar med samma id blandas inte ihop', () => {
    const q = quiz();
    q.rounds[0].items[1].id = 'f1';
    expect(updateItem(q, R, { id: 'f1', at: 1 }, it => patched(it, { title: 'Ny' })).rounds[0].items.map(i => i.title)).toEqual(['Gammal', 'Ny']);
  });

  it('undefined tar bort fältet', () => {
    expect(patched<{ a: number; b?: number }>({ a: 1, b: 2 }, { b: undefined })).toEqual({ a: 1 });
  });
});

describe('finalLoss', () => {
  const it2 = (id: string, n: number) => ({ id, title: '', artist: '', questions: Array.from({ length: n }, (_, i) => ({ id: `q${i}` })) });
  const round = (type: string, ...items: ReturnType<typeof it2>[]) => ({ id: 'r', type, title: 'R', items });

  it('säger vad som försvinner när rundan blir final', () => {
    expect(finalLoss(round('questions', it2('a', 2), it2('b', 2)))).toContain('så 1 låt och 1 följdfråga tas bort');
    expect(finalLoss(round('film', it2('a', 1), it2('b', 1), it2('c', 1)))).toContain('så 2 filmer tas bort');
    expect(finalLoss(round('questions', it2('a', 3)))).toContain('så 2 följdfrågor tas bort');
  });

  it('frågar inte när inget försvinner', () => {
    expect(finalLoss(round('nearYear'))).toBeUndefined();
    expect(finalLoss(round('film', it2('a', 1)))).toBeUndefined();
  });
});
