import { describe, it, expect } from 'vitest';
import { grinchHow, holdGrinchNote, stealLabel, NOTE_AT_S, OMEN_START_MS, omenAt, omenFor, omenHoldMs } from '../src/rounds/Grinch';

describe('holdGrinchNote', () => {
  it('the phone waits for the build-up only at the first entrance it saw happen', () => {
    expect(holdGrinchNote(0, 1, false)).toBe(true);
    expect(holdGrinchNote(0, 2, false)).toBe(false); // senare entréer är korta
    expect(holdGrinchNote(1, 1, false)).toBe(false); // sidan laddades efter entrén
    expect(holdGrinchNote(0, undefined, false)).toBe(false);
  });
  it('without motion the TV skips the build-up, so the phone does too', () => {
    expect(holdGrinchNote(0, 1, true)).toBe(false);
  });
  it('the phone tells the team only after the TV has stamped its name (5.5 s build-up + 6.2 s + stamp)', () => {
    expect(NOTE_AT_S).toBeGreaterThanOrEqual(5.5 + 6.2 + 0.4);
  });
});

describe('omenAt', () => {
  it('the omens before the first Grinch grow clearer: flicker, eyes, then a hand every other reveal', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map(omenAt)).toEqual([undefined, 'flicker', 'eyes', undefined, 'hand', undefined, 'hand']);
    // Högst fyra lampor plockas.
    expect([9, 11, 13, 15].map(omenAt)).toEqual(['hand', 'hand', undefined, undefined]);
  });

  it('TV:n och mobilen räknar ut samma förebud ur vyn', () => {
    const v = { revealCount: 3, grinchShows: 0, final: false, teams: [{}, {}] };
    expect(omenFor(v)).toBe('eyes');
    expect(omenFor({ ...v, grinchShows: 1 })).toBeUndefined();
    expect(omenFor({ ...v, final: true })).toBeUndefined();
    expect(omenFor({ ...v, teams: [{}] })).toBeUndefined();
    expect(omenFor({ ...v, video: { id: 1, youtubeId: 'x' } })).toBeUndefined();
  });
});

describe('omenHoldMs', () => {
  it('"Och svaret är…" stays until the omen in it is over, and is untouched without one', () => {
    expect(omenHoldMs(undefined, 1500)).toBe(1500);
    expect(omenHoldMs('eyes', 1500)).toBe(OMEN_START_MS + 3000);
    expect(omenHoldMs('flicker', 1500)).toBe(OMEN_START_MS + 1800);
    expect(omenHoldMs('hand', 5000)).toBe(5000);
  });
});

describe('grinchHow – Grinchen får veta hur man stjäl', () => {
  it('i pausen utan rundord, under spelet med rundans ord', () => {
    expect(grinchHow()).not.toMatch(/låten|frågan|resan/);
    expect(grinchHow('journey')).toBe('En gång före nästa paus: tryck ”Stjäl på den här resan” och välj ett lag – ni får allt de får på resan.');
  });
});

describe('stealLabel – poängen i stöldvalet (K8)', () => {
  it('namn, poäng vid pausen och placering', () => {
    expect(stealLabel('Tomtarna', { score: 31, place: 1 })).toBe('Tomtarna · 31 p · leder');
    expect(stealLabel('Tomtarna', { score: 2.5, place: 1 })).toBe('Tomtarna · 2,5 p · leder');
    expect(stealLabel('Renarna', { score: 20, place: 2 })).toBe('Renarna · 20 p · 2:a');
    expect(stealLabel('Kusinerna', { score: 5, place: 3 })).toBe('Kusinerna · 5 p · 3:e');
    expect(stealLabel('Mormors gäng')).toBe('Mormors gäng');
  });
});
