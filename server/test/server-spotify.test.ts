import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as ioc, type Socket } from 'socket.io-client';
import { startServer, type RunningServer } from '../src/index';

const quiz = {
  id: 'q', title: 'Testquiz',
  rounds: [{ id: 'r1', type: 'year', title: 'Årtal', items: [
    { id: 'i1', spotifyUri: 'spotify:track:a', title: 'Last Christmas', artist: 'Wham!', year: 1984, startMs: 15000, clipMs: 100 },
    { id: 'i2', spotifyUri: 'spotify:track:b', title: 'Jul', artist: 'X', year: 1990 },
  ] }],
};
const tokens = { accessToken: 'AT', refreshToken: 'RT', expiresAt: Date.now() + 3_600_000, clientId: 'CID' };

let srv: RunningServer | undefined; let sock: Socket | undefined;
afterEach(async () => { sock?.close(); await srv?.close(); srv = undefined; });

const call = (s: Socket, ev: string, p: unknown): Promise<any> => new Promise(r => s.emit(ev, p, r));

async function setup(fetchFn: typeof fetch, playCheckMs?: number) {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, ...(playCheckMs !== undefined ? { playCheckMs } : {}) });
  sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
  const { code } = await call(sock, 'host:create', { quiz, pin: '1234' });
  await call(sock, 'host:auth', { code, pin: '1234' });
  return code as string;
}

describe('server spotify integration', () => {
  it('plays the item from startMs on the chosen device and pauses after clipMs', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => {
      urls.push(`${init.method} ${url} ${init.body ?? ''}`);
      if (url.endsWith('/devices')) return new Response(JSON.stringify({ devices: [{ id: 'd1', name: 'Högtalare', type: 'Speaker', is_active: false }] }));
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    const code = await setup(fetchFn);
    expect((await call(sock!, 'host:spotify', { code, tokens })).ok).toBe(true);
    const devs = await call(sock!, 'host:devices', { code });
    expect(devs.devices[0].id).toBe('d1');
    expect((await call(sock!, 'host:setDevice', { code, deviceId: 'd1' })).ok).toBe(true);
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock!, 'host:action', { code, action: { type: 'play' } });
    await new Promise(r => setTimeout(r, 400));
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play?device_id=d1 {"uris":["spotify:track:a"],"position_ms":15000}');
    expect(urls.some(u => u.startsWith('PUT https://api.spotify.com/v1/me/player/pause'))).toBe(true);
  });

  it('sends a notice to the host when spotify fails and the game continues', async () => {
    const fetchFn = (async () => new Response(JSON.stringify({ error: { message: 'x' } }), { status: 404 })) as unknown as typeof fetch;
    const code = await setup(fetchFn);
    await call(sock!, 'host:spotify', { code, tokens });
    const notice = new Promise<any>(r => sock!.once('notice', r));
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    expect((await call(sock!, 'host:action', { code, action: { type: 'play' } })).ok).toBe(true);
    const n = await notice;
    expect(n.level).toBe('error');
    expect(n.text).toMatch(/Ingen aktiv Spotify-enhet/);
    expect((await call(sock!, 'host:action', { code, action: { type: 'openAnswers' } })).ok).toBe(true);
  });

  describe('checks that the song really started', () => {
    /** Spotify svarar OK på play, och /me/player svarar med player. */
    const fake = (player: unknown) => (async (url: string, init: RequestInit = {}) =>
      (init.method ?? 'GET') === 'GET' && url.includes('/me/player?')
        ? (player === null ? new Response(null, { status: 204 }) : new Response(JSON.stringify(player)))
        : new Response(null, { status: 204 })) as unknown as typeof fetch;
    const playAndCollect = async (fetchFn: typeof fetch) => {
      const code = await setup(fetchFn, 50);
      await call(sock!, 'host:spotify', { code, tokens });
      const notices: any[] = [];
      sock!.on('notice', n => notices.push(n));
      await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
      await call(sock!, 'host:action', { code, action: { type: 'play' } });
      await new Promise(r => setTimeout(r, 250));
      return notices;
    };

    it('warns when spotify plays another song', async () => {
      const n = await playAndCollect(fake({ item: { uri: 'spotify:track:other' }, is_playing: true, progress_ms: 0 }));
      expect(n).toHaveLength(1);
      expect(n[0].level).toBe('error');
      expect(n[0].text).toMatch(/Wham! – Last Christmas/);
      expect(n[0].text).toMatch(/startade inte/);
    });
    it('warns when nothing plays at all', async () => {
      const n = await playAndCollect(fake(null));
      expect(n.map(x => x.text).join()).toMatch(/startade inte/);
    });
    it('is quiet when the song starts a little late', async () => {
      let asks = 0;
      const slow = (async (url: string, init: RequestInit = {}) => {
        if ((init.method ?? 'GET') === 'GET' && url.includes('/me/player?')) {
          asks++;
          return new Response(JSON.stringify({ item: { uri: asks === 1 ? 'spotify:track:old' : 'spotify:track:a' }, is_playing: true, progress_ms: 0 }));
        }
        return new Response(null, { status: 204 });
      }) as unknown as typeof fetch;
      expect(await playAndCollect(slow)).toEqual([]);
      expect(asks).toBe(2);
    });

    it('is quiet when the right song plays, also when spotify relinked it', async () => {
      expect(await playAndCollect(fake({ item: { uri: 'spotify:track:a' }, is_playing: true, progress_ms: 0 }))).toEqual([]);
      await srv!.close(); sock!.close(); srv = undefined;
      expect(await playAndCollect(fake({ item: { uri: 'spotify:track:x', linked_from: { uri: 'spotify:track:a' } }, is_playing: true, progress_ms: 0 }))).toEqual([]);
    });
  });

  it('a video youtube refuses to embed tells the host why', async () => {
    const vquiz = { id: 'v', title: 'V', rounds: [{ id: 'r', type: 'year', title: 'Å', items: [
      { id: 'i', spotifyUri: 'spotify:track:a', title: 'So Cold', artist: 'Breaking Benjamin', year: 2004, video: 'https://www.youtube.com/watch?v=UkI4KejmSfY' }] }] };
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn: (async () => new Response(null, { status: 204 })) as unknown as typeof fetch });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const { code } = await call(sock, 'host:create', { quiz: vquiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    for (const type of ['startRound', 'play', 'showVideo']) await call(sock, 'host:action', { code, action: { type } });
    const videoId = srv.rooms.get(code).state.video!.id;
    const notice = new Promise<any>(r => sock!.once('notice', r));
    const screen = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    await call(screen, 'screen:watch', { code });
    await call(screen, 'screen:videoEnded', { code, videoId, error: 150 });
    const n = await notice;
    expect(n.level).toBe('error');
    expect(n.text).toMatch(/Breaking Benjamin – So Cold/);
    expect(n.text).toMatch(/ägare/);
    expect(srv.rooms.get(code).state.video).toBeUndefined();
    screen.close();
  });

  it('play without spotify connected tells the host', async () => {
    const code = await setup((async () => new Response(null, { status: 204 })) as unknown as typeof fetch);
    const notice = new Promise<any>(r => sock!.once('notice', r));
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock!, 'host:action', { code, action: { type: 'play' } });
    expect((await notice).text).toMatch(/Koppla Spotify/);
  });

  it('starts the next song automatically when the host moves to the next item', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url} ${init.body ?? ''}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    const code = await setup(fetchFn);
    await call(sock!, 'host:spotify', { code, tokens });
    for (const type of ['startRound', 'play', 'reveal', 'next']) await call(sock!, 'host:action', { code, action: { type } });
    await new Promise(r => setTimeout(r, 200));
    expect(urls.some(u => u.includes('"uris":["spotify:track:b"]'))).toBe(true);
  });

  it('computes token expiry from expiresIn on the server clock', async () => {
    const code = await setup((async () => new Response(null, { status: 204 })) as unknown as typeof fetch);
    const before = Date.now();
    await call(sock!, 'host:spotify', { code, tokens: { accessToken: 'AT', refreshToken: 'RT', clientId: 'CID', expiresIn: 3600, expiresAt: 1 } });
    const saved = srv!.rooms.get(code).spotify!;
    expect(saved.expiresAt).toBeGreaterThanOrEqual(before + 3_599_000);
  });

  it('reports the LAN address for join links', async () => {
    await setup((async () => new Response(null, { status: 204 })) as unknown as typeof fetch);
    const r = await fetch(`http://127.0.0.1:${srv!.port}/api/lan`);
    const j = await r.json();
    expect(r.status).toBe(200);
    expect(j.address === null || /^\d+\.\d+\.\d+\.\d+$/.test(j.address)).toBe(true);
  });

  it('a buzz pauses spotify and a wrong answer resumes it', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url} ${init.body ?? ''}`.trim()); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const introQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'intro', title: 'Intro', items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990 }] }] };
    const { code } = await call(sock, 'host:create', { quiz: introQuiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    const team = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const a = await call(team, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    await call(sock, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    await call(team, 'team:action', { code, token: a.token, action: { type: 'buzz' } });
    await new Promise(r => setTimeout(r, 100));
    expect(urls.at(-1)).toBe('PUT https://api.spotify.com/v1/me/player/pause');
    await call(sock, 'host:action', { code, action: { type: 'judgeBuzz', correct: false } });
    await new Promise(r => setTimeout(r, 100));
    expect(urls.at(-1)).toBe('PUT https://api.spotify.com/v1/me/player/play');
    team.close();
  });

  it('a lyrics song pauses automatically at pauseMs', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const lyricsQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'lyrics', title: 'Text', items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990, startMs: 10000, pauseMs: 10100, questions: [{ answer: 'x' }] }] }] };
    const { code } = await call(sock, 'host:create', { quiz: lyricsQuiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    await call(sock, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    await new Promise(r => setTimeout(r, 400));
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/pause');
  });

  it('replaying a lyrics song after the reveal does not stop at pauseMs', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const lyricsQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'lyrics', title: 'Text', items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990, startMs: 10000, pauseMs: 10100, questions: [{ answer: 'x' }] }] }] };
    const { code } = await call(sock, 'host:create', { quiz: lyricsQuiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    await call(sock, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    expect((await call(sock, 'host:action', { code, action: { type: 'reveal' } })).ok).toBe(true);
    urls.length = 0;
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    await new Promise(r => setTimeout(r, 400));
    expect(urls.some(u => u.includes('/me/player/play'))).toBe(true);
    expect(urls).not.toContain('PUT https://api.spotify.com/v1/me/player/pause');
  });

  it('showing a film image pauses music still playing from before', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const film = { id: 'f', title: 'F', rounds: [{ id: 'r', type: 'film', title: 'Film', items: [{ id: 'a', title: 'Ensam hemma', image: `/media/${'a'.repeat(64)}.png`, questions: [{ answer: 'Ensam hemma' }] }] }] };
    const { code } = await call(sock, 'host:create', { quiz: film, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    await call(sock, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    await new Promise(r => setTimeout(r, 100));
    expect(urls.some(u => u.startsWith('PUT https://api.spotify.com/v1/me/player/pause'))).toBe(true);
    expect(urls.some(u => u.includes('/me/player/play'))).toBe(false);
  });

  it('Ledtrådar plays music only at the reveal, from startMs and without the clip', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url} ${init.body ?? ''}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const clues = { id: 'c', title: 'C', rounds: [{ id: 'r', type: 'clues', title: 'Ledtrådar', items: [
      { id: 'a', title: 'Tomten', clues: ['🎅', '🎄'], spotifyUri: 'spotify:track:t', startMs: 7000, clipMs: 100 },
      { id: 'b', title: 'Ensam hemma', clues: ['🏠', '👦'] },
    ] }] };
    const { code } = await call(sock, 'host:create', { quiz: clues, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    const team = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const { token } = await call(team, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    const host = async (type: string) => expect((await call(sock!, 'host:action', { code, action: { type } })).ok).toBe(true);
    await host('startRound'); await host('play'); await host('nextClue');
    expect((await call(team, 'team:action', { code, token, action: { type: 'guessClue', text: 'Tomten' } })).ok).toBe(true);
    await new Promise(r => setTimeout(r, 100));
    expect(urls.some(u => u.includes('/me/player/play'))).toBe(false);
    const atReveal = urls.length;
    await host('reveal');
    await new Promise(r => setTimeout(r, 300));
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"uris":["spotify:track:t"],"position_ms":7000}');
    expect(urls.slice(atReveal).some(u => u.includes('/me/player/pause'))).toBe(false);
    await host('next');
    await host('reveal');
    await new Promise(r => setTimeout(r, 100));
    expect(urls.filter(u => u.includes('/me/player/play'))).toHaveLength(1);
    team.close();
  });

  it('Ledtrådar: undoing the reveal stops the answer song', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const clues = { id: 'c', title: 'C', rounds: [{ id: 'r', type: 'clues', title: 'Ledtrådar', items: [
      { id: 'a', title: 'Tomten', clues: ['🎅', '🎄'], spotifyUri: 'spotify:track:t' },
    ] }] };
    const { code } = await call(sock, 'host:create', { quiz: clues, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    for (const type of ['startRound', 'play', 'reveal']) await call(sock, 'host:action', { code, action: { type } });
    await new Promise(r => setTimeout(r, 100));
    const before = urls.length;
    expect((await call(sock, 'host:action', { code, action: { type: 'undo' } })).ok).toBe(true);
    await new Promise(r => setTimeout(r, 100));
    expect(urls.slice(before).some(u => u.includes('/me/player/pause'))).toBe(true);
  });

  it('startIntermission pauses spotify', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    const code = await setup(fetchFn);
    await call(sock!, 'host:spotify', { code, tokens });
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    expect((await call(sock!, 'host:action', { code, action: { type: 'startIntermission' } })).ok).toBe(true);
    await new Promise(r => setTimeout(r, 100));
    expect(urls.some(u => u.startsWith('PUT https://api.spotify.com/v1/me/player/pause'))).toBe(true);
  });
});
