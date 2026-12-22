import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { io as ioc, type Socket } from 'socket.io-client';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer, type RunningServer } from '../src/index';

// Quizmasterns musikkontroll: pausa och fortsätt, väntemusik i alla rundor, och ingen låt som följer med till nästa runda.
let srv: RunningServer | undefined;
const socks: Socket[] = [];
let urls: string[] = [];
let fail: ((url: string) => boolean) | undefined;
beforeEach(() => { urls = []; fail = undefined; });
afterEach(async () => { socks.splice(0).forEach(s => s.disconnect()); await srv?.close(); srv = undefined; });

const call = (s: Socket, ev: string, p: unknown) => new Promise<any>(r => s.emit(ev, p, r));
const fetchFn = (async (url: string, init: RequestInit = {}) => {
  // Listan börjar på en slumpad plats (se waiting-music.test.ts); här räcker det att den startar.
  urls.push(`${init.method} ${url.replace('https://api.spotify.com/v1/me/player', '')} ${init.body ?? ''}`.trim().replace(/,"offset":\{"position":\d+\}/, ''));
  if (fail?.(url)) return new Response('{}', { status: 404 });
  if (init.method === 'GET' && url.endsWith('/me/player')) return new Response(JSON.stringify({ device: { volume_percent: 80 } }));
  return new Response(null, { status: 204 });
}) as unknown as typeof fetch;
const tokens = { accessToken: 'a', refreshToken: 'r', expiresIn: 3600, clientId: 'c' };
const PLAYLIST = 'PUT /play {"context_uri":"spotify:playlist:JUL123"}';
const PAUSE = 'PUT /pause';
const RESUME = 'PUT /play';
const song = (id: string, extra = {}) => ({ id, spotifyUri: `spotify:track:${id}`, title: `Titel ${id}`, artist: 'Artist', year: 1990, ...extra });
const image = `/media/${'a'.repeat(64)}.png`;
const film = { id: 'film', type: 'film', title: 'Film', items: ['f1', 'f2'].map(id => ({ id, title: 'Lejonkungen', image, questions: [{ answer: 'Lejonkungen' }] })) };
const lyrics = (id: string) => ({ id, type: 'lyrics', title: 'Texten', items: [song(`${id}1`, { pauseMs: 400, questions: [{ text: 'Nästa rad?', answer: 'rad' }] })] });
const intro = (id: string, extra = {}) => ({ id, type: 'intro', title: 'Intro', items: [song(`${id}1`, extra), song(`${id}2`, extra)] });

async function start(rounds: unknown[], backgroundMusic: string | undefined = 'spotify:playlist:JUL123') {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, musicDelayMs: 20 });
  const connect = () => { const s = ioc(`http://127.0.0.1:${srv!.port}`, { transports: ['websocket'], forceNew: true }); socks.push(s); return s; };
  const host = connect();
  const made = await call(host, 'host:create', { quiz: { id: 'q', title: 'T', rounds, ...(backgroundMusic ? { backgroundMusic } : {}) }, pin: '1234' });
  expect(made.error).toBeUndefined();
  const code = made.code as string;
  await call(host, 'host:auth', { code, pin: '1234' });
  await call(host, 'host:spotify', { code, tokens });
  const act = async (...types: string[]) => { for (const type of types) expect(await call(host, 'host:action', { code, action: { type } })).toEqual({ ok: true }); await wait(); };
  return { host, code, connect, act, send: (ev: string, p = {}) => call(host, ev, { code, ...p }), status: async () => (await call(host, 'host:musicStatus', { code })).music };
}
const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));

describe('pause and resume', () => {
  it('continues where the song stopped instead of starting over', async () => {
    const g = await start([intro('a')]);
    await g.act('startRound', 'play');
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'song', label: 'Artist – Titel a1' });
    await g.send('host:pause');
    expect(await g.status()).toMatchObject({ state: 'paused' });
    urls = [];
    expect(await g.send('host:resume')).toEqual({ ok: true });
    expect(urls).toEqual([RESUME]);
    expect(await g.status()).toMatchObject({ state: 'playing' });
  });

  it('a clip with a stop time only plays what was left', async () => {
    const g = await start([intro('a', { clipMs: 400 })]);
    await g.act('startRound', 'play');
    await g.send('host:pause');
    await wait(500); // pausad längre än klippet: klockan ska stå still
    urls = [];
    await g.send('host:resume');
    await wait(150);
    expect(urls).not.toContain(PAUSE);
    await wait(300);
    expect(urls).toContain(PAUSE);
    expect(await g.status()).toMatchObject({ state: 'ended' });
  });

  it('a clip that is over cannot be continued before the answer, but can after it', async () => {
    const g = await start([intro('a', { clipMs: 50 })]);
    await g.act('startRound', 'play');
    await wait(100);
    expect((await g.send('host:resume')).error).toContain('Klippet är slut');
    await g.act('reveal');
    expect(await g.status()).toMatchObject({ state: 'paused' });
    urls = [];
    expect(await g.send('host:resume')).toEqual({ ok: true });
    await wait(150);
    expect(urls).toEqual([RESUME]);
  });

  it('a lyrics song paused before its stop still opens the answers when it has played to the end', async () => {
    const g = await start([lyrics('l')]);
    await g.act('startRound', 'play');
    await g.send('host:pause');
    await wait(450);
    expect(srv!.rooms.get(g.code).state.phase).toBe('playing');
    await g.send('host:resume');
    await wait(450);
    expect(srv!.rooms.get(g.code).state.phase).toBe('answering');
  });

  it('says so when there is nothing to resume, and stays paused when Spotify refuses', async () => {
    const g = await start([intro('a')]);
    expect((await g.send('host:resume')).error).toContain('ingen pausad musik');
    await g.act('startRound', 'play');
    await g.send('host:pause');
    fail = url => url.endsWith('/play');
    expect((await g.send('host:resume')).ok).toBe(false);
    expect(await g.status()).toMatchObject({ state: 'paused' });
  });

  it('tells the host, but never the TV or someone who is not logged in', async () => {
    const g = await start([intro('a')]);
    const tv = g.connect();
    let leaked = false;
    tv.on('music', () => { leaked = true; });
    await call(tv, 'screen:watch', { code: g.code });
    const seen: any[] = [];
    g.host.on('music', m => seen.push(m));
    await g.act('startRound', 'play');
    expect(seen.at(-1)).toMatchObject({ label: 'Artist – Titel a1' });
    expect(leaked).toBe(false);
    expect((await call(tv, 'host:musicStatus', { code: g.code })).ok).toBe(false);
    expect((await call(tv, 'host:resume', { code: g.code })).ok).toBe(false);
  });
});

describe('music between rounds', () => {
  it('the song at the last answer stops when the next round begins', async () => {
    const g = await start([lyrics('l'), film]);
    await g.act('startRound', 'play', 'reveal');
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'song' });
    urls = [];
    await g.act('next');
    expect(srv!.rooms.get(g.code).state.phase).toBe('roundIntro');
    expect(urls).toContain(PAUSE);
    expect(await g.status()).toMatchObject({ state: 'off' });
  });

  it('waiting music the host started stops too, with the volume back', async () => {
    const g = await start([film, film]);
    await g.act('startRound', 'play', 'reveal', 'next', 'reveal');
    await g.send('host:music', { on: true });
    urls = [];
    await g.act('next');
    expect(urls).toContain(PAUSE);
    expect(urls).toContain('PUT /volume?volume_percent=80');
  });
});

describe('waiting music in every round', () => {
  const sack = { id: 's', type: 'sack', title: 'Säcken', items: ['s1', 's2'].map(id => ({ id, questions: [{ text: 'Hur många?', answer: '1', wrongs: ['2', '3', '4'] }] })) };

  it('the sack plays it through the whole round without starting over', async () => {
    const g = await start([sack]);
    await g.act('startRound', 'play');
    expect(urls).toContain(PLAYLIST);
    urls = [];
    await g.act('reveal');
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'playlist' });
    expect(urls).not.toContain(PLAYLIST);
  });

  it('a host who paused it is not overruled by the next clue, and gets the same playlist back', async () => {
    const steps = ['a', 'b', 'c'].map(clue => ({ clue }));
    const g = await start([{ id: 'j', type: 'journey', title: 'Resan', settings: { cluePoints: [5, 3, 1] }, items: [{ id: 'p', title: 'Paris', steps }] }]);
    await g.act('startRound', 'play');
    expect(urls).toContain(PLAYLIST);
    await g.send('host:music', { on: false });
    urls = [];
    await g.act('nextClue');
    expect(urls).not.toContain(PLAYLIST);
    await g.send('host:music', { on: true });
    expect(urls).toContain(RESUME);
    expect(urls).not.toContain(PLAYLIST);
  });

  it('can be started in a song round, and the next song takes over', async () => {
    const g = await start([intro('a', { clipMs: 100 })]);
    await g.act('startRound', 'play');
    await g.send('host:music', { on: true });
    urls = [];
    await wait(150);
    expect(urls).not.toContain(PAUSE); // låtens stopptid gäller inte väntemusiken
    await g.act('reveal', 'next');
    expect(urls.some(u => u.includes('spotify:track:a2'))).toBe(true);
    expect(await g.status()).toMatchObject({ what: 'song' });
  });

  it('a missing playlist can be added during the game, survives undo, and rejects other links', async () => {
    const g = await start([film], '');
    await g.act('startRound');
    expect(await g.status()).toMatchObject({ playlist: false });
    expect((await g.send('host:playlist', { playlist: 'https://open.spotify.com/track/abc' })).error).toContain('spellista');
    await g.act('play');
    expect(await g.send('host:playlist', { playlist: 'https://open.spotify.com/playlist/JUL123?si=x' })).toEqual({ ok: true });
    await g.act('undo');
    expect(await g.status()).toMatchObject({ playlist: true });
    expect(await g.send('host:music', { on: true })).toEqual({ ok: true });
    expect(urls).toContain(PLAYLIST);
  });
});

describe('Klippt och skuret', () => {
  it('the answer and the full song wait for the quizmaster even when every team has guessed', async () => {
    const g = await start([{ id: 's', type: 'snippet', title: 'Klipp', items: [song('a')] }]);
    const team = g.connect();
    const { token } = await call(team, 'team:join', { code: g.code, name: 'Lag', color: 'gran' });
    await g.act('startRound', 'play');
    urls = [];
    expect(await call(team, 'team:action', { code: g.code, token, action: { type: 'guessClue', text: 'Titel a' } })).toMatchObject({ ok: true });
    await wait();
    expect(srv!.rooms.get(g.code).state.phase).toBe('playing');
    expect(urls).toEqual([]);
    await g.act('reveal');
    expect(srv!.rooms.get(g.code).state.phase).toBe('revealed');
    expect(urls.some(u => u.includes('spotify:track:a'))).toBe(true);
  });
});
