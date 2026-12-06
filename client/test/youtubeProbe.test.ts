import { describe, it, expect } from 'vitest';
import { probeVideo } from '../src/youtubeApi';

/** Falsk YouTube-spelare: gör det som `then` säger efter att den spelats. */
function fakeYT(then: 'play' | number | 'nothing') {
  const made: { muted: boolean; destroyed: boolean; videoId: string }[] = [];
  class Player {
    rec: { muted: boolean; destroyed: boolean; videoId: string };
    constructor(_el: unknown, o: any) {
      this.rec = { muted: false, destroyed: false, videoId: o.videoId };
      made.push(this.rec);
      const target = {
        mute: () => { this.rec.muted = true; },
        playVideo: () => {
          if (then === 'play') setTimeout(() => o.events.onStateChange({ data: 1, target }), 5);
          else if (typeof then === 'number') setTimeout(() => o.events.onError({ data: then, target }), 5);
        },
      };
      setTimeout(() => o.events.onReady({ target }), 5);
    }
    destroy() { this.rec.destroyed = true; }
  }
  return { YT: { Player, PlayerState: { PLAYING: 1 } }, made };
}

describe('probeVideo', () => {
  it('ok when the video starts playing, muted, and the player is removed', async () => {
    const f = fakeYT('play');
    expect(await probeVideo(f.YT, {}, 'abcdefghijk', 1000)).toEqual({ ok: true });
    expect(f.made[0]).toEqual({ muted: true, destroyed: true, videoId: 'abcdefghijk' });
  });
  it('returns the youtube error code', async () => {
    const f = fakeYT(150);
    expect(await probeVideo(f.YT, {}, 'abcdefghijk', 1000)).toEqual({ ok: false, code: 150 });
    expect(f.made[0].destroyed).toBe(true);
  });
  it('gives up after the timeout without an answer', async () => {
    const f = fakeYT('nothing');
    expect(await probeVideo(f.YT, {}, 'abcdefghijk', 50)).toEqual({ ok: false, code: -1 });
    expect(f.made[0].destroyed).toBe(true);
  });
});
