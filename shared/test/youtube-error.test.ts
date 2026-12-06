import { describe, it, expect } from 'vitest';
import { youtubeErrorText } from '../src/youtube';

describe('youtubeErrorText', () => {
  it('explains a video the owner will not let other sites play', () => {
    expect(youtubeErrorText(150)).toMatch(/ägare/);
    expect(youtubeErrorText(101)).toBe(youtubeErrorText(150));
  });
  it('explains a removed or private video', () => {
    expect(youtubeErrorText(100)).toMatch(/borttagen eller privat/);
  });
  it('falls back to a general text', () => {
    expect(youtubeErrorText(5)).toMatch(/gick inte att spela/);
    expect(youtubeErrorText(undefined)).toMatch(/gick inte att spela/);
  });
});
