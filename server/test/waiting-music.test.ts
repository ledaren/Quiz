import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { io as ioc, type Socket } from 'socket.io-client';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer, type RunningServer } from '../src/index';
import { TrackDeck } from '../src/trackDeck';

describe('väntemusikens kortlek', () => {
  const IDS = ['a', 'b', 'c', 'd', 'e'];

  it('varje låt kommer en gång innan någon kommer igen', () => {
    const deck = new TrackDeck(IDS);
    expect(IDS.map(() => deck.next()).sort()).toEqual(IDS);
    expect(IDS.map(() => deck.next()).sort()).toEqual(IDS);
  });

  it('en ny omgång börjar aldrig med låten som just spelades', () => {
    for (const r of [0, 0.3, 0.6, 0.999]) {
      const deck = new TrackDeck(['a', 'b', 'c'], () => r);
      let last = '';
      for (let i = 0; i < 30; i++) { const t = deck.next()!; expect(t).not.toBe(last); last = t; }
    }
  });

  it('en eller ingen låt går också bra, och dubbletter räknas en gång', () => {
    const one = new TrackDeck(['a', 'a']);
    expect([one.next(), one.next()]).toEqual(['a', 'a']);
    expect(new TrackDeck([]).next()).toBeUndefined();
  });
});

let srv: RunningServer | undefined;
const socks: Socket[] = [];
let urls: string[] = [];
let tracks: string[] | undefined;
let fail: ((line: string) => boolean) | undefined;
/** Vad Spotify svarar när servern frågar vad som spelas. */
let playing = true;
beforeEach(() => { urls = []; fail = undefined; playing = true; tracks = ['a', 'b', 'c', 'd']; });
afterEach(async () => { socks.splice(0).forEach(s => s.disconnect()); await srv?.close(); srv = undefined; });

const call = (s: Socket, ev: string, p: unknown) => new Promise<any>(r => s.emit(ev, p, r));
const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));
const fetchFn = (async (url: string, init: RequestInit = {}) => {
  const line = `${init.method} ${url.replace('https://api.spotify.com/v1', '')} ${init.body ?? ''}`.trim();
  urls.push(line);
  if (fail?.(line)) return new Response('{}', { status: 404 });
  if (url.includes('/playlists/')) {
    if (!tracks) return new Response('{}', { status: 404 });
    return new Response(JSON.stringify({ next: null, items: tracks.map(id => ({ item: { type: 'track', id, uri: `spotify:track:${id}`, name: id, artists: [{ name: 'Artist' }], album: { release_date: '1990' } } })) }));
  }
  if (url.includes('/me/player?')) return new Response(JSON.stringify({ is_playing: playing, item: { uri: 'spotify:track:y' } }));
  if (init.method === 'GET' && url.endsWith('/me/player')) return new Response(JSON.stringify({ device: { volume_percent: 80 } }));
  return new Response(null, { status: 204 });
}) as unknown as typeof fetch;

async function start() {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, musicDelayMs: 20, playCheckMs: 20 });
  const host = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
  socks.push(host);
  const quiz = { id: 'q', title: 'T', backgroundMusic: 'spotify:playlist:JUL123', rounds: [{ id: 'r', type: 'intro', title: 'R', items: [{ id: 'x', spotifyUri: 'spotify:track:x', title: 'X', artist: 'A', year: 1990 }] }] };
  const { code } = await call(host, 'host:create', { quiz, pin: '1234' });
  await call(host, 'host:auth', { code, pin: '1234' });
  await call(host, 'host:spotify', { code, tokens: { accessToken: 'a', refreshToken: 'r', expiresIn: 3600, clientId: 'c' } });
  const music = async () => { await call(host, 'host:music', { code, on: true }); await wait(); };
  return { host, code, quiz, music, status: async () => (await call(host, 'host:musicStatus', { code })).music };
}
const started = () => urls.filter(u => u.includes('context_uri')).map(u => JSON.parse(u.slice(u.indexOf('{'))).offset?.uri);

const places = () => urls.filter(u => u.includes('"position"')).map(u => JSON.parse(u.slice(u.indexOf('{'))).offset.position as number);

describe('väntemusiken i spelet', () => {
  it('börjar med en ny låt varje gång, och listan läses bara en gång', async () => {
    const g = await start();
    for (let i = 0; i < 4; i++) await g.music();
    expect(started().sort()).toEqual(['a', 'b', 'c', 'd'].map(t => `spotify:track:${t}`));
    expect(urls.filter(u => u.includes('/playlists/'))).toHaveLength(1);
    expect(urls.some(u => u.includes('/shuffle?state=true'))).toBe(true);
    expect(urls.some(u => u.includes('/next'))).toBe(false);
  });

  it('går listan inte att läsa (Spotifys egna) börjar musiken på en ny plats i den varje gång', async () => {
    tracks = undefined;
    const g = await start();
    for (let i = 0; i < 12; i++) await g.music();
    expect(places()).toHaveLength(12);
    for (const p of places()) { expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThan(50); }
    expect(new Set(places()).size).toBe(12);
    expect(urls.some(u => u.includes('/shuffle?state=true'))).toBe(true);
    expect(urls.some(u => u.includes('/next'))).toBe(false);
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'playlist' });
  });

  it('en ny spelomgång börjar inte om på samma platser', async () => {
    tracks = undefined;
    const g = await start();
    for (let i = 0; i < 6; i++) await g.music();
    const { code } = await call(g.host, 'host:create', { quiz: g.quiz, pin: '1234' });
    await call(g.host, 'host:auth', { code, pin: '1234' });
    await call(g.host, 'host:spotify', { code, tokens: { accessToken: 'a', refreshToken: 'r', expiresIn: 3600, clientId: 'c' } });
    for (let i = 0; i < 6; i++) { await call(g.host, 'host:music', { code, on: true }); await wait(); }
    expect(new Set(places()).size).toBe(12);
  });

  it('är listan kortare än platsen spelas den ändå', async () => {
    tracks = undefined;
    fail = line => line.includes('"position"');
    const g = await start();
    await g.music();
    expect(started().at(-1)).toBeUndefined();
    expect(urls.at(-1)).not.toContain('"position"');
    expect(urls.some(u => u.includes('/next'))).toBe(true);
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'playlist' });
  });

  it('svarar Spotify OK men förblir tyst startas listan utan plats', async () => {
    tracks = undefined;
    playing = false;
    const g = await start();
    await g.music();
    const starts = urls.filter(u => u.includes('context_uri'));
    expect(starts).toHaveLength(2);
    expect(starts[0]).toContain('"position"');
    expect(starts[1]).not.toContain('offset');
  });

  it('pausar quizmastern direkt startar kontrollen inte musiken igen', async () => {
    tracks = undefined;
    playing = false;
    const g = await start();
    await call(g.host, 'host:music', { code: g.code, on: true });
    await call(g.host, 'host:music', { code: g.code, on: false });
    await wait(100);
    expect(urls.filter(u => u.includes('context_uri'))).toHaveLength(1);
  });

  it('en låt som inte går att spela stoppar inte musiken', async () => {
    fail = line => line.includes('"offset"');
    const g = await start();
    await g.music();
    expect(started()).toHaveLength(2);
    expect(started()[1]).toBeUndefined();
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'playlist' });
  });
});
