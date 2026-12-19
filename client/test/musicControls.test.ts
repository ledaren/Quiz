import { describe, expect, it } from 'vitest';
import type { HostMusic, HostView } from '@julquiz/shared';
import { musicControls } from '../src/musicControls';

const view = (p: object) => ({ roundType: 'intro', phase: 'playing', intermission: false, item: { spotifyUri: 'spotify:track:a' }, ...p }) as unknown as HostView;
const music = (p: Partial<HostMusic> = {}): HostMusic => ({ spotify: true, playlist: true, state: 'off', ...p });

describe('musicControls', () => {
  it('the same button pauses and continues', () => {
    expect(musicControls(view({}), music({ state: 'playing', what: 'song', label: 'Wham! – Last Christmas' })))
      .toMatchObject({ status: 'Spelar: Wham! – Last Christmas', toggle: { label: 'Pausa', event: 'host:pause', disabled: false } });
    expect(musicControls(view({}), music({ state: 'paused', what: 'song', label: 'X' })).toggle).toEqual({ label: 'Fortsätt', event: 'host:resume', disabled: false });
  });
  it('a finished clip can only be played again', () => {
    const c = musicControls(view({}), music({ state: 'ended', what: 'song' }));
    expect(c.toggle.disabled).toBe(true);
    expect(c.replay).toBe(true);
  });
  it('can pause even when the server does not know that something plays (after a restart)', () => {
    expect(musicControls(view({}), music()).toggle).toMatchObject({ label: 'Pausa', disabled: false });
  });
  it('there is nothing to replay without a song, in a round intro or during the break', () => {
    expect(musicControls(view({ roundType: 'sack', item: undefined }), music()).replay).toBe(false);
    expect(musicControls(view({ phase: 'roundIntro' }), music()).replay).toBe(false);
    expect(musicControls(view({ intermission: true }), music()).replay).toBe(false);
  });
  it('a destination replays the song of the clue that is shown', () => {
    const v = (clueStep: number) => view({ roundType: 'journey', clueStep, item: { steps: [{ clue: 'a' }, { clue: 'b', spotifyUri: 'spotify:track:b' }] } });
    expect(musicControls(v(0), music()).replay).toBe(false);
    expect(musicControls(v(1), music()).replay).toBe(true);
  });
  it('says what is missing for the waiting music', () => {
    expect(musicControls(view({}), music({ playlist: false })).waiting).toEqual({ on: false, problem: 'playlist' });
    expect(musicControls(view({}), music({ spotify: false, playlist: false })).waiting.problem).toBe('spotify');
    expect(musicControls(view({}), music({ state: 'playing', what: 'playlist' })).waiting).toEqual({ on: true });
  });
});
