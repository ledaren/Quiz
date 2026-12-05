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
  ] }],
};
const tokens = { accessToken: 'AT', refreshToken: 'RT', expiresAt: Date.now() + 3_600_000, clientId: 'CID' };

let srv: RunningServer | undefined; let sock: Socket | undefined;
afterEach(async () => { sock?.close(); await srv?.close(); srv = undefined; });

const call = (s: Socket, ev: string, p: unknown): Promise<any> => new Promise(r => s.emit(ev, p, r));

async function setup(fetchFn: typeof fetch) {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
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

  it('play without spotify connected tells the host', async () => {
    const code = await setup((async () => new Response(null, { status: 204 })) as unknown as typeof fetch);
    const notice = new Promise<any>(r => sock!.once('notice', r));
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    await call(sock!, 'host:action', { code, action: { type: 'play' } });
    expect((await notice).text).toMatch(/Koppla Spotify/);
  });
});
