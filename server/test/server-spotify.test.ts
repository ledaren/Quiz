import { describe, it, expect, afterEach, vi } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as ioc, type Socket } from 'socket.io-client';
import { startServer, type RunningServer } from '../src/index';

const quiz = {
  id: 'q', title: 'Testquiz',
  rounds: [{ id: 'r1', type: 'nearYear', title: 'Årtal', items: [
    { id: 'i1', spotifyUri: 'spotify:track:a', title: 'Last Christmas', artist: 'Wham!', year: 1984, startMs: 15000, clipMs: 100 },
    { id: 'i2', spotifyUri: 'spotify:track:b', title: 'Jul', artist: 'X', year: 1990 },
  ] }],
};
const tokens = { accessToken: 'AT', refreshToken: 'RT', expiresAt: Date.now() + 3_600_000, clientId: 'CID' };

let srv: RunningServer | undefined; let sock: Socket | undefined;
afterEach(async () => { sock?.close(); await srv?.close(); srv = undefined; });

const call = (s: Socket, ev: string, p: unknown): Promise<any> => new Promise(r => s.emit(ev, p, r));

async function setup(fetchFn: typeof fetch, playCheckMs?: number, soundcheckGapMs = 0) {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, soundcheckGapMs, ...(playCheckMs !== undefined ? { playCheckMs } : {}) });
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

  it('backs the step when spotify fails, and goes on without music on the second try', async () => {
    const fetchFn = (async () => new Response(JSON.stringify({ error: { message: 'x' } }), { status: 404 })) as unknown as typeof fetch;
    const code = await setup(fetchFn);
    await call(sock!, 'host:spotify', { code, tokens });
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    let notice = new Promise<any>(r => sock!.once('notice', r));
    expect((await call(sock!, 'host:action', { code, action: { type: 'play' } })).ok).toBe(true);
    const n = await notice;
    expect(n.level).toBe('error');
    expect(n.text).toMatch(/Ingen aktiv Spotify-enhet/);
    expect(n.text).toMatch(/backade/);
    // Lagen svarar inte i tystnad: rundintrot står kvar.
    expect(srv!.rooms.get(code).state.phase).toBe('roundIntro');
    // Andra försöket på samma låt körs utan musik.
    notice = new Promise<any>(r => sock!.once('notice', r));
    await call(sock!, 'host:action', { code, action: { type: 'play' } });
    expect((await notice).text).not.toMatch(/backade/);
    expect(srv!.rooms.get(code).state.phase).toBe('answering');
  });

  it('does not back a replay in the middle of a song', async () => {
    let fail = false;
    const fetchFn = (async () => (fail ? new Response(JSON.stringify({ error: { message: 'x' } }), { status: 404 }) : new Response(null, { status: 204 }))) as unknown as typeof fetch;
    const code = await setup(fetchFn);
    await call(sock!, 'host:spotify', { code, tokens });
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock!, 'host:action', { code, action: { type: 'play' } });
    await new Promise(r => setTimeout(r, 50));
    fail = true;
    const notice = new Promise<any>(r => sock!.once('notice', r));
    await call(sock!, 'host:action', { code, action: { type: 'play' } }); // Spela igen
    expect((await notice).text).not.toMatch(/backade/);
    expect(srv!.rooms.get(code).state.phase).toBe('answering');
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
    const vquiz = { id: 'v', title: 'V', rounds: [{ id: 'r', type: 'nearYear', title: 'Å', items: [
      { id: 'i', spotifyUri: 'spotify:track:a', title: 'So Cold', artist: 'Breaking Benjamin', year: 2004, video: 'https://www.youtube.com/watch?v=UkI4KejmSfY' }] }] };
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn: (async () => new Response(null, { status: 204 })) as unknown as typeof fetch });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const { code } = await call(sock, 'host:create', { quiz: vquiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    for (const type of ['startRound', 'play', 'reveal', 'showVideo']) await call(sock, 'host:action', { code, action: { type } });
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

  describe('sound check', () => {
    const playing = (async (url: string, init: RequestInit = {}) =>
      (init.method ?? 'GET') === 'GET' && url.includes('/me/player?')
        ? new Response(JSON.stringify({ item: { uri: 'spotify:track:a' }, is_playing: true, progress_ms: 0 }))
        : new Response(null, { status: 204 })) as unknown as typeof fetch;

    it('plays the first song and asks the started TV for an effect', async () => {
      const code = await setup(playing, 20);
      await call(sock!, 'host:spotify', { code, tokens });
      const screen = ioc(`http://127.0.0.1:${srv!.port}`, { transports: ['websocket'], forceNew: true });
      try {
        screen.on('soundcheck', (ack: (r: { started: boolean }) => void) => ack({ started: true }));
        await call(screen, 'screen:watch', { code });
        const r = await call(sock!, 'host:soundcheck', { code });
        expect(r.ok).toBe(true);
        expect(r.spotify).toEqual({ ok: true, text: 'Wham! – Last Christmas spelar på högtalaren – hördes den?' });
        expect(r.tv.ok).toBe(true);
      } finally { screen.close(); }
    });

    it('plays the TV effect first and the song on the speaker after a pause, so each can be heard alone', async () => {
      let playAt = 0;
      const fetchFn = (async (url: string, init: RequestInit = {}) => {
        if (init.method === 'PUT' && url.includes('/me/player/play')) playAt = Date.now();
        return (playing as any)(url, init);
      }) as unknown as typeof fetch;
      const code = await setup(fetchFn, 20, 300);
      await call(sock!, 'host:spotify', { code, tokens });
      const screen = ioc(`http://127.0.0.1:${srv!.port}`, { transports: ['websocket'], forceNew: true });
      try {
        let tvAt = 0;
        screen.on('soundcheck', (ack: (r: { started: boolean }) => void) => { tvAt = Date.now(); ack({ started: true }); });
        await call(screen, 'screen:watch', { code });
        const r = await call(sock!, 'host:soundcheck', { code });
        expect(r.spotify.ok).toBe(true);
        expect(r.tv.text).toMatch(/facit-ljudet/);
        expect(tvAt).toBeGreaterThan(0);
        expect(playAt - tvAt).toBeGreaterThanOrEqual(250);
      } finally { screen.close(); }
    });

    it('says what is missing: no spotify, no TV, TV not started', async () => {
      const code = await setup(playing, 20);
      let r = await call(sock!, 'host:soundcheck', { code });
      expect(r.spotify).toEqual({ ok: false, text: 'Spotify är inte kopplat – koppla det ovan' });
      expect(r.tv.ok).toBe(false);
      expect(r.tv.text).toMatch(/inte öppen/);
      const screen = ioc(`http://127.0.0.1:${srv!.port}`, { transports: ['websocket'], forceNew: true });
      try {
        screen.on('soundcheck', (ack: (r: { started: boolean }) => void) => ack({ started: false }));
        await call(screen, 'screen:watch', { code });
        r = await call(sock!, 'host:soundcheck', { code });
        expect(r.tv).toEqual({ ok: false, text: 'Tryck Starta TV-vyn på TV:n, annars hörs inga effekter' });
      } finally { screen.close(); }
    });

    it('only runs in the lobby', async () => {
      const code = await setup(playing, 20);
      await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
      expect((await call(sock!, 'host:soundcheck', { code })).error).toMatch(/lobbyn/);
    });
  });

  it('without spotify connected the step is backed only once per room', async () => {
    const code = await setup((async () => new Response(null, { status: 204 })) as unknown as typeof fetch);
    const notices: any[] = [];
    sock!.on('notice', n => notices.push(n.text));
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock!, 'host:action', { code, action: { type: 'play' } });
    await new Promise(r => setTimeout(r, 50));
    expect(srv!.rooms.get(code).state.phase).toBe('roundIntro');
    await call(sock!, 'host:action', { code, action: { type: 'play' } });
    for (const type of ['reveal', 'next']) await call(sock!, 'host:action', { code, action: { type } });
    await new Promise(r => setTimeout(r, 50));
    // Nästa låt backas inte: quizmastern vet redan att Spotify saknas.
    expect(srv!.rooms.get(code).state.itemIndex).toBe(1);
    expect(notices.filter(t => /backade/.test(t))).toHaveLength(1);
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

  it('a clip still stops after a wrong buzz, and stays silent if it was already over', async () => {
    const calls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => {
      if (init.method === 'PUT') calls.push(/(play|pause)/.exec(url.split('/').pop()!)?.[0] ?? 'annat');
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const song = (id: string) => ({ id, spotifyUri: `spotify:track:${id}`, title: id, artist: 'X', year: 1990, clipMs: 500 });
    const { code } = await call(sock, 'host:create', { quiz: { id: 'q', title: 'Q', rounds: [{ id: 'r', type: 'intro', title: 'I', items: [song('a'), song('b')] }] }, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    for (const t of ['a', 'b', 'c']) srv.rooms.dispatch(code, { type: 'join', teamId: t, name: t, color: t });
    await call(sock, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    await vi.waitFor(() => expect(calls).toEqual(['play']));
    const wrongBuzz = async (teamId: string) => {
      srv!.rooms.dispatch(code, { type: 'buzz', teamId, now: Date.now() });
      await new Promise(r => setTimeout(r, 30));
      await call(sock!, 'host:action', { code, action: { type: 'judgeBuzz', correct: false } });
    };
    await wrongBuzz('a');
    await vi.waitFor(() => expect(calls).toEqual(['play', 'pause', 'play', 'pause']), 3000);
    await wrongBuzz('b');
    await new Promise(r => setTimeout(r, 100));
    expect(calls).toEqual(['play', 'pause', 'play', 'pause', 'pause']);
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

  it('a lyrics song opens the answers the moment the music stops', async () => {
    const fetchFn = (async () => new Response(null, { status: 204 })) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const lyricsQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'lyrics', title: 'Text', items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990, startMs: 10000, pauseMs: 10200, questions: [{ answer: 'x' }] }] }] };
    const { code } = await call(sock, 'host:create', { quiz: lyricsQuiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    await call(sock, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    expect(srv.rooms.get(code).state.phase).toBe('playing');
    await new Promise(r => setTimeout(r, 500));
    const s = srv.rooms.get(code).state;
    expect(s.phase).toBe('answering');
    expect(s.answersClosesAt).toBeGreaterThan(Date.now() + 30_000);
  });

  it('the lyrics reveal plays on from three seconds before the pause', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url} ${init.body ?? ''}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const lyricsQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'lyrics', title: 'Text', items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990, startMs: 10000, pauseMs: 40000, questions: [{ answer: 'x' }] }] }] };
    const { code } = await call(sock, 'host:create', { quiz: lyricsQuiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    for (const type of ['startRound', 'play', 'openAnswers', 'closeAnswers']) await call(sock, 'host:action', { code, action: { type } });
    urls.length = 0;
    await call(sock, 'host:action', { code, action: { type: 'reveal' } });
    await new Promise(r => setTimeout(r, 300));
    expect(urls.some(u => u.includes('/me/player/play') && u.includes('"position_ms":37000'))).toBe(true);
    expect(urls.some(u => u.includes('/me/player/pause'))).toBe(false);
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

  it('Steg-intro replays the song from the start for each step, stops after the step, and plays on at the reveal', async () => {
    const urls: { at: number; url: string }[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push({ at: Date.now(), url: `${init.method} ${url} ${init.body ?? ''}` }); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const snippetQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'snippet', title: 'Steg', settings: { snippetSteps: [500, 900] }, items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990, startMs: 7000 }] }] };
    const { code } = await call(sock, 'host:create', { quiz: snippetQuiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    await call(sock, 'host:action', { code, action: { type: 'startRound' } });
    const plays = () => urls.filter(u => u.url.includes('/me/player/play'));
    const pauses = () => urls.filter(u => u.url.includes('/me/player/pause'));
    await call(sock, 'host:action', { code, action: { type: 'play' } });
    await new Promise(r => setTimeout(r, 250));
    expect(pauses()).toHaveLength(0);
    await new Promise(r => setTimeout(r, 450));
    expect(pauses()).toHaveLength(1);
    await call(sock, 'host:action', { code, action: { type: 'nextClue' } });
    await new Promise(r => setTimeout(r, 600));
    expect(pauses()).toHaveLength(1); // steg 2 är längre
    expect(plays()).toHaveLength(2);
    expect(plays()[1].url).toContain('"position_ms":7000');
    await new Promise(r => setTimeout(r, 500));
    expect(pauses()).toHaveLength(2);
    await call(sock, 'host:action', { code, action: { type: 'reveal' } });
    await new Promise(r => setTimeout(r, 1100));
    expect(plays()).toHaveLength(3);
    expect(pauses()).toHaveLength(2);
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

  it('Vart är vi på väg plays the song of each step and pauses on a step without one', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url} ${init.body ?? ''}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const journey = { id: 'c', title: 'C', rounds: [{ id: 'r', type: 'journey', title: 'Vart är vi på väg?', items: [
      { id: 'a', title: 'Rovaniemi', steps: [
        { clue: 'Norrut', spotifyUri: 'spotify:track:t1', startMs: 7000 },
        { clue: 'Skägg', spotifyUri: 'spotify:track:t2' },
        { clue: 'Utan låt' },
      ] },
    ] }] };
    const { code } = await call(sock, 'host:create', { quiz: journey, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    const host = async (type: string) => expect((await call(sock!, 'host:action', { code, action: { type } })).ok).toBe(true);
    await host('startRound'); await host('play');
    await new Promise(r => setTimeout(r, 100));
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"uris":["spotify:track:t1"],"position_ms":7000}');
    await host('nextClue');
    await new Promise(r => setTimeout(r, 100));
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"uris":["spotify:track:t2"],"position_ms":0}');
    const before = urls.length;
    await host('nextClue');
    await new Promise(r => setTimeout(r, 100));
    expect(urls.slice(before).some(u => u.includes('/me/player/pause'))).toBe(true);
    expect(urls.slice(before).some(u => u.includes('/me/player/play'))).toBe(false);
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

describe('background music', () => {
  const musicQuiz = { ...quiz, backgroundMusic: 'https://open.spotify.com/playlist/JUL123?si=x' };
  const recorder = (volume = 80) => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => {
      // Listan börjar på en slumpad plats (se waiting-music.test.ts); här räcker det att den startar.
      urls.push(`${init.method} ${url} ${init.body ?? ''}`.trim().replace(/,"offset":\{"position":\d+\}/, ''));
      if (init.method === 'GET' && url.endsWith('/me/player')) return new Response(JSON.stringify({ device: { volume_percent: volume } }));
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    return { urls, fetchFn };
  };
  const start = async (fetchFn: typeof fetch, q: unknown = musicQuiz) => {
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, musicDelayMs: 20 });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const { code } = await call(sock, 'host:create', { quiz: q, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    return code as string;
  };
  const wait = (ms = 150) => new Promise(r => setTimeout(r, ms));

  it('the pause plays the playlist at a lower volume, and the next song gets the volume back', async () => {
    const { urls, fetchFn } = recorder(80);
    const code = await start(fetchFn);
    for (const type of ['startRound', 'play', 'reveal', 'startIntermission']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"context_uri":"spotify:playlist:JUL123"}');
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=52');
    expect(srv!.rooms.get(code).musicVolume).toBe(80);
    urls.length = 0;
    for (const type of ['endIntermission', 'next']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    const restore = urls.indexOf('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=80');
    const song = urls.findIndex(u => u.includes('"uris":["spotify:track:b"]'));
    expect(restore).toBeGreaterThanOrEqual(0);
    expect(song).toBeGreaterThan(restore);
    expect(srv!.rooms.get(code).musicVolume).toBeUndefined();
  });

  it('Låt + följdfrågor lowers the music while a question is open and restores it at the answer', async () => {
    const { urls, fetchFn } = recorder(80);
    const qQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'questions', title: 'F', items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990,
      questions: [{ id: 'a', text: 'X?', answer: 'x', wrongs: ['y', 'z', 'w'] }, { id: 'b', text: 'Y?', answer: 'x', wrongs: ['y', 'z', 'w'] }] }] }] };
    const code = await start(fetchFn, qQuiz);
    for (const type of ['startRound', 'play']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    expect(srv!.rooms.get(code).state.phase).toBe('answering');
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=48');
    expect(srv!.rooms.get(code).musicVolume).toBe(80);
    urls.length = 0;
    await call(sock!, 'host:action', { code, action: { type: 'showAnswer' } });
    await wait();
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=80');
    expect(srv!.rooms.get(code).musicVolume).toBeUndefined();
    urls.length = 0;
    await call(sock!, 'host:action', { code, action: { type: 'nextQuestion' } });
    await wait();
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=48');
  });

  const filmItem = (id: string, extra = {}) => ({ id, title: 'Lejonkungen', image: `/media/${'a'.repeat(64)}.png`, questions: [{ answer: 'Lejonkungen' }], ...extra });
  it('Gissa filmen plays the playlist at a lower volume while the image shows and stops at the answer', async () => {
    const { urls, fetchFn } = recorder(80);
    const code = await start(fetchFn, { ...musicQuiz, rounds: [{ id: 'r', type: 'film', title: 'Film', items: [filmItem('a'), filmItem('b')] }] });
    for (const type of ['startRound', 'play']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"context_uri":"spotify:playlist:JUL123"}');
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=52');
    urls.length = 0;
    expect((await call(sock!, 'host:action', { code, action: { type: 'reveal' } })).ok).toBe(true);
    await wait();
    expect(urls.some(u => u.includes('/me/player/pause'))).toBe(true);
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=80');
    urls.length = 0;
    await call(sock!, 'host:action', { code, action: { type: 'next' } });
    await wait();
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"context_uri":"spotify:playlist:JUL123"}');
  });

  it('a film with its own song plays that song, lowered', async () => {
    const { urls, fetchFn } = recorder(80);
    const code = await start(fetchFn, { ...musicQuiz, rounds: [{ id: 'r', type: 'film', title: 'Film', items: [filmItem('a', { spotifyUri: 'spotify:track:hakuna', startMs: 3000 })] }] });
    for (const type of ['startRound', 'play']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"uris":["spotify:track:hakuna"],"position_ms":3000}');
    expect(urls.some(u => u.includes('context_uri'))).toBe(false);
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=48');
  });

  it('Vart är vi på väg plays the playlist lowered all the way, switches to a step song and back without restarting', async () => {
    const { urls, fetchFn } = recorder(80);
    const trip = { id: 'rv', title: 'Rovaniemi', steps: [{ clue: 'Kallt' }, { clue: 'Snö' }, { clue: 'Skägg', spotifyUri: 'spotify:track:s' }, { clue: 'Tomten' }] };
    const code = await start(fetchFn, { ...musicQuiz, rounds: [{ id: 'r', type: 'journey', title: 'Resan', items: [trip] }] });
    const playlist = 'PUT https://api.spotify.com/v1/me/player/play {"context_uri":"spotify:playlist:JUL123"}';
    for (const type of ['startRound', 'play']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    expect(urls.filter(u => u === playlist)).toHaveLength(1);
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=52');
    await call(sock!, 'host:action', { code, action: { type: 'nextClue' } });
    await wait();
    expect(urls.filter(u => u === playlist)).toHaveLength(1); // spelar vidare
    urls.length = 0;
    await call(sock!, 'host:action', { code, action: { type: 'nextClue' } });
    await wait();
    const restore = urls.indexOf('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=80');
    expect(restore).toBeGreaterThanOrEqual(0);
    expect(urls.findIndex(u => u.includes('"uris":["spotify:track:s"]'))).toBeGreaterThan(restore);
    urls.length = 0;
    await call(sock!, 'host:action', { code, action: { type: 'nextClue' } });
    await wait();
    expect(urls).toContain(playlist);
  });

  it('the final plays the playlist lowered while teams answer and stops when the answers close', async () => {
    const { urls, fetchFn } = recorder(80);
    const fin = { id: 'f', type: 'final', title: 'Finalen', category: 'Jul', items: [{ id: 'fi', questions: [{ id: 'q', text: 'Vem?', answer: 'Tomten' }] }] };
    const code = await start(fetchFn, { ...musicQuiz, rounds: [fin] });
    for (const type of ['startRound', 'play', 'openAnswers']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play {"context_uri":"spotify:playlist:JUL123"}');
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=52');
    urls.length = 0;
    await call(sock!, 'host:action', { code, action: { type: 'closeAnswers' } });
    await wait();
    expect(urls.some(u => u.includes('/me/player/pause'))).toBe(true);
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=80');
  });

  it('starting the music twice does not save the lowered volume as the real one', async () => {
    const { fetchFn } = recorder(36);
    const code = await start(fetchFn);
    srv!.rooms.update(code, r => { r.musicVolume = 80; });
    expect((await call(sock!, 'host:music', { code, on: true })).ok).toBe(true);
    await wait(50);
    expect(srv!.rooms.get(code).musicVolume).toBe(80);
  });

  it('the host can start and stop it in the lobby; stopping restores the volume', async () => {
    const { urls, fetchFn } = recorder(60);
    const code = await start(fetchFn);
    await call(sock!, 'host:music', { code, on: true });
    await call(sock!, 'host:music', { code, on: false });
    expect(urls.some(u => u.startsWith('PUT https://api.spotify.com/v1/me/player/pause'))).toBe(true);
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/volume?volume_percent=60');
  });

  /** Spelar igenom quizet med två lag, så att avslutningen står på "Två lag kvar". */
  const CHAMPIONS = 'PUT https://api.spotify.com/v1/me/player/play {"uris":["spotify:track:7ccI9cStQbQdystvc6TvxD"],"position_ms":0}';
  const PLAYLIST = 'PUT https://api.spotify.com/v1/me/player/play {"context_uri":"spotify:playlist:JUL123"}';
  const act = async (code: string, ...types: string[]) => { for (const type of types) expect((await call(sock!, 'host:action', { code, action: { type } })).ok).toBe(true); };
  const toDuel = async (code: string) => {
    for (const id of ['a', 'b']) srv!.rooms.dispatch(code, { type: 'join', teamId: id, name: id, color: id });
    srv!.rooms.dispatch(code, { type: 'adjustScore', teamId: 'a', delta: 5 });
    await act(code, 'startRound', 'play', 'reveal', 'next', 'play', 'reveal', 'next');
    expect(srv!.rooms.get(code).state.ending?.stage).toBe('duel');
  };
  const startEnding = async (fetchFn: typeof fetch, over: object, q: unknown = musicQuiz) => {
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, musicDelayMs: 20, ...over });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const { code } = await call(sock, 'host:create', { quiz: q, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await call(sock, 'host:spotify', { code, tokens });
    return code as string;
  };

  it('the winner song starts with the press that shows the winner, and plays on over the podium', async () => {
    const { urls, fetchFn } = recorder();
    const code = await startEnding(fetchFn, {});
    await toDuel(code);
    await wait();
    // Tyst medan TV:n väntar på quizmastern: ingen bakgrundsmusik som krockar.
    expect(urls.some(u => u.includes('context_uri'))).toBe(false);
    expect(urls).not.toContain(CHAMPIONS);
    await act(code, 'nextEnding');
    await wait();
    expect(urls.filter(u => u === CHAMPIONS)).toHaveLength(1);
    urls.length = 0;
    await act(code, 'nextEnding');
    await wait();
    expect(srv!.rooms.get(code).state.ending?.stage).toBe('podium');
    expect(urls.filter(u => u.includes('/player/play') || u.includes('/pause'))).toEqual([]);
  });

  it('the final: the press that shows the winner stops the round music and then plays the winner song', async () => {
    const { urls, fetchFn } = recorder();
    const fin = { id: 'f', type: 'final', title: 'Finalen', category: 'Jul', items: [{ id: 'fi', questions: [{ id: 'q', text: 'Vem?', answer: 'Tomten' }] }] };
    const code = await startEnding(fetchFn, {}, { ...musicQuiz, rounds: [fin] });
    srv!.rooms.dispatch(code, { type: 'join', teamId: 'a', name: 'a', color: 'a' });
    await act(code, 'startRound', 'play', 'openAnswers', 'closeAnswers', 'reveal');
    await call(sock!, 'host:music', { code, on: true });
    await act(code, 'nextFinal', 'nextFinal');
    urls.length = 0;
    await act(code, 'next');
    await vi.waitFor(() => expect(urls).toContain(CHAMPIONS));
    await wait();
    expect(urls.findIndex(u => u.includes('/pause'))).toBeGreaterThanOrEqual(0);
    expect(urls.map(u => u.includes('/pause')).lastIndexOf(true)).toBeLessThan(urls.indexOf(CHAMPIONS));
    expect(srv!.rooms.get(code).state.ending).toMatchObject({ stage: 'winner', song: true });
  });

  it('the background music takes over when the winner song ends', async () => {
    const { urls, fetchFn } = recorder();
    const code = await startEnding(fetchFn, { winnerSongMs: 60 });
    await toDuel(code);
    await act(code, 'nextEnding');
    await vi.waitFor(() => expect(urls).toContain(PLAYLIST));
    expect(urls.indexOf(PLAYLIST)).toBeGreaterThan(urls.indexOf(CHAMPIONS));
  });

  it('undoing the winner silences the song', async () => {
    const { urls, fetchFn } = recorder();
    const code = await startEnding(fetchFn, {});
    await toDuel(code);
    await act(code, 'nextEnding');
    await vi.waitFor(() => expect(urls).toContain(CHAMPIONS));
    urls.length = 0;
    await act(code, 'undo');
    await vi.waitFor(() => expect(urls.some(u => u.includes('/me/player/pause'))).toBe(true));
    expect(srv!.rooms.get(code).state.ending?.stage).toBe('duel');
  });

  it('if the winner song does not start the host is told, the winner stays and the background music comes instead', async () => {
    const { urls, fetchFn } = recorder();
    const code = await startEnding(((url: string, init: RequestInit = {}) => (String(init.body ?? '').includes('7ccI9cStQbQdystvc6TvxD')
      ? Promise.resolve(new Response(JSON.stringify({ error: { message: 'x' } }), { status: 404 })) : fetchFn(url, init))) as unknown as typeof fetch, {});
    await toDuel(code);
    const notice = new Promise<any>(r => sock!.once('notice', r));
    await act(code, 'nextEnding');
    expect((await notice).text).toMatch(/Vinnarlåten startade inte/);
    await vi.waitFor(() => expect(urls).toContain(PLAYLIST));
    expect(srv!.rooms.get(code).state.ending?.stage).toBe('winner');
  });

  it('without Spotify the ending works, and the host is told that the song is missing', async () => {
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), backOnSilence: false });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const { code } = await call(sock, 'host:create', { quiz: musicQuiz, pin: '1234' });
    await call(sock, 'host:auth', { code, pin: '1234' });
    await toDuel(code);
    const texts: string[] = [];
    sock.on('notice', n => texts.push(n.text));
    await act(code, 'nextEnding', 'nextEnding');
    expect(srv.rooms.get(code).state.ending?.stage).toBe('podium');
    expect(texts.some(x => x.includes('vinnarlåten spelas inte'))).toBe(true);
  });

  it('a pause from the run sheet (next round with pauseBefore) also plays the playlist', async () => {
    const { urls, fetchFn } = recorder();
    const two = { ...musicQuiz, rounds: [{ ...quiz.rounds[0], items: [quiz.rounds[0].items[0]] }, { ...quiz.rounds[0], id: 'r2', pauseBefore: true, items: [quiz.rounds[0].items[1]] }] };
    const code = await start(fetchFn, two);
    for (const type of ['startRound', 'play', 'reveal', 'next']) await call(sock!, 'host:action', { code, action: { type } });
    expect(srv!.rooms.get(code).state.intermission).toBe(true);
    await wait();
    expect(urls.some(u => u.includes('"context_uri":"spotify:playlist:JUL123"'))).toBe(true);
  });

  it('without a playlist the pause stays silent and the host button explains why', async () => {
    const { urls, fetchFn } = recorder();
    const code = await start(fetchFn, quiz);
    for (const type of ['startRound', 'play', 'startIntermission']) await call(sock!, 'host:action', { code, action: { type } });
    await wait();
    expect(urls.some(u => u.includes('context_uri'))).toBe(false);
    expect((await call(sock!, 'host:music', { code, on: true })).error).toMatch(/ingen bakgrundsmusik/);
  });
});
