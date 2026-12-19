import { describe, it, expect } from 'vitest';
import type { PublicView } from '@julquiz/shared';
import { festive } from '../src/festive';

type V = Parameters<typeof festive>[0];
const v = (over: Partial<V> = {}): V => ({ phase: 'lobby', roundNo: 1, ...over });
const standings = { teams: [], final: false } as unknown as PublicView['standings'];
const off = { snow: 'none', sleigh: 'none', gnome: false, garland: false };

describe('festive', () => {
  it('lobby: snow, a sleigh now and then, and the gnome', () => {
    expect(festive(v())).toMatchObject({ snow: 'full', sleigh: 'loop', gnome: true, garland: true });
  });
  it('team presentation: the sleigh and the gnome wait', () => {
    expect(festive(v({ presentAt: 1 }))).toMatchObject({ snow: 'full', sleigh: 'none', gnome: false, garland: true });
  });
  it('round intro: snow and one sleigh per round', () => {
    expect(festive(v({ phase: 'roundIntro' }))).toMatchObject({ snow: 'full', sleigh: 'once', gnome: false });
    expect(festive(v({ phase: 'roundIntro', roundNo: 1 })).key).not.toBe(festive(v({ phase: 'roundIntro', roundNo: 2 })).key);
  });
  it('standings: snow and one sleigh, also when the pause starts from a round intro', () => {
    expect(festive(v({ phase: 'revealed', standings }))).toMatchObject({ snow: 'full', sleigh: 'once', gnome: false });
    const s = festive(v({ phase: 'roundIntro', standings }));
    expect(s).toMatchObject({ snow: 'full', sleigh: 'once', gnome: false });
    expect(s.key).not.toBe(festive(v({ phase: 'roundIntro' })).key);
  });
  it('the final carries standings for the wagers, but its question is not a standings screen', () => {
    for (const phase of ['playing', 'answering', 'revealed'] as const) {
      expect(festive(v({ phase, standings, roundType: 'final' })), phase).toMatchObject({ snow: 'light', sleigh: 'none' });
    }
    expect(festive(v({ phase: 'roundIntro', standings, roundType: 'final' }))).toMatchObject({ snow: 'full', sleigh: 'once' });
    expect(festive(v({ phase: 'finished', standings, roundType: 'final' }))).toMatchObject({ snow: 'full', sleigh: 'once' });
  });
  it('only light snow and the garland while a song plays, during answers, buzz or the answer', () => {
    for (const phase of ['playing', 'answering', 'buzzed', 'revealed'] as const) {
      expect(festive(v({ phase })), phase).toMatchObject({ snow: 'light', sleigh: 'none', gnome: false, garland: true });
    }
  });
  it('nothing while a video plays', () => {
    expect(festive(v({ video: { id: 1, youtubeId: 'x' } }))).toMatchObject(off);
  });
});
