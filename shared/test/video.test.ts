import { describe, it, expect } from 'vitest';
import { applyAction } from '../src/game';
import { quizProblems } from '../src/quiz';
import { publicView } from '../src/views';
import { youtubeId } from '../src/youtube';
import { gameWith, item, run } from './helpers';

const ID = 'dQw4w9WgXcQ';

describe('youtubeId', () => {
  it('parses common links', () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${ID}`,
      `https://youtube.com/watch?v=${ID}&t=30s`,
      `http://m.youtube.com/watch?feature=share&v=${ID}`,
      `https://youtu.be/${ID}`,
      `https://youtu.be/${ID}?si=abcDEF123`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://www.youtube.com/embed/${ID}`,
      ` https://youtu.be/${ID} `,
    ]) expect(youtubeId(url), url).toBe(ID);
  });

  it('rejects other urls', () => {
    for (const url of ['https://vimeo.com/123', 'https://youtube.com/watch?v=short', 'not a url', `https://evil.com/watch?v=${ID}`, '']) {
      expect(youtubeId(url), url).toBeUndefined();
    }
  });
});

const withVideo = () => gameWith({ type: 'nearYear', items: [item('x', 1990, { video: `https://youtu.be/${ID}` }), item('y')] });

describe('video overlay', () => {
  it('invalid video link is a quiz problem', () => {
    const p = quizProblems({ id: 'q', title: 'Q', rounds: [{ id: 'r', title: 'R', type: 'nearYear', items: [item('x', 1990, { video: 'https://vimeo.com/1' })] }] });
    expect(p).toEqual([expect.stringMatching(/YouTube/)]);
  });

  it('showVideo sets overlay and is blocked while answering', () => {
    const s = run(withVideo(), { type: 'showVideo' });
    expect(publicView(s).video).toEqual({ id: 1, youtubeId: ID });
    expect(s.phase).toBe('roundIntro');
    expect(() => run(withVideo(), { type: 'play' }, { type: 'openAnswers', now: 0 }, { type: 'showVideo' })).toThrow();
    expect(() => run(withVideo(), { type: 'startIntermission' }, { type: 'showVideo' })).toThrow();
  });

  it('showVideo needs a video on the item', () => {
    const s = run(withVideo(), { type: 'play' }, { type: 'reveal' }, { type: 'next' });
    expect(() => applyAction(s, { type: 'showVideo' })).toThrow(/video/i);
  });

  it('closeVideo with stale id is ignored', () => {
    let s = run(withVideo(), { type: 'showVideo' }, { type: 'closeVideo' }, { type: 'showVideo' });
    expect(s.video!.id).toBe(2);
    s = run(s, { type: 'closeVideo', videoId: 1 });
    expect(s.video?.id).toBe(2);
    s = run(s, { type: 'closeVideo', videoId: 2 });
    expect(s.video).toBeUndefined();
  });

  it('play clears the video', () => {
    expect(run(withVideo(), { type: 'showVideo' }, { type: 'play' }).video).toBeUndefined();
  });
});
