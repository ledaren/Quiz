import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as ioc, type Socket } from 'socket.io-client';
import { startServer, type RunningServer } from '../src/index';

let srv: RunningServer | undefined; let sock: Socket | undefined;
afterEach(async () => { sock?.close(); await srv?.close(); srv = undefined; });
const call = (s: Socket, ev: string, p: unknown): Promise<any> => new Promise(r => s.emit(ev, p, r));

async function editorSession(fetchFn?: typeof fetch) {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-st-')), fetchFn });
  const base = `http://127.0.0.1:${srv.port}`;
  const json = (url: string, body: unknown, token?: string) => fetch(base + url, {
    method: 'POST', body: JSON.stringify(body),
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
  }).then(async r => ({ status: r.status, body: await r.json() as any }));
  const { body: { token } } = await json('/api/editor/setup', { password: 'tomtenisse' });
  const quiz = { title: 'Jul', rounds: [{ id: 'r1', type: 'nearYear', title: 'Årtal', items: [{ id: 'i1', spotifyUri: 'spotify:track:a', title: 'T', artist: 'A', year: 1984, startMs: 5000 }] }] };
  const { body: { id } } = await json('/api/quizzes', { quiz }, token);
  const { body: { code } } = await json(`/api/quizzes/${id}/start`, { pin: '4321' }, token);
  sock = ioc(base, { transports: ['websocket'], forceNew: true });
  await call(sock, 'host:auth', { code, pin: '4321' });
  return { json, token: token as string, code: code as string };
}

describe('starting a saved quiz', () => {
  it('a room without its own spotify plays through the global connection on the global device', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => {
      urls.push(`${init.method} ${url} ${init.body ?? ''}`);
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    const { json, token, code } = await editorSession(fetchFn);
    await json('/api/editor/spotify', { tokens: { accessToken: 'AT', refreshToken: 'RT', clientId: 'CID', expiresIn: 3600 } }, token);
    await json('/api/editor/device', { deviceId: 'tv' }, token);
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    expect((await call(sock!, 'host:action', { code, action: { type: 'play' } })).ok).toBe(true);
    await new Promise(r => setTimeout(r, 50));
    expect(urls).toContain('PUT https://api.spotify.com/v1/me/player/play?device_id=tv {"uris":["spotify:track:a"],"position_ms":5000}');
  });

  it('a room starts fine without any spotify connection', async () => {
    const { code } = await editorSession();
    const notices: any[] = [];
    sock!.on('notice', n => notices.push(n));
    await call(sock!, 'host:action', { code, action: { type: 'startRound' } });
    expect((await call(sock!, 'host:action', { code, action: { type: 'play' } })).ok).toBe(true);
    await new Promise(r => setTimeout(r, 50));
    expect(notices).toHaveLength(1);
    expect(notices[0].text).toMatch(/^Koppla Spotify först för att spela låtar – spelet backade/);
  });

  it('start creates a room playable over sockets', async () => {
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-st-')) });
    const base = `http://127.0.0.1:${srv.port}`;
    const json = (url: string, body: unknown, token?: string) => fetch(base + url, {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    }).then(async r => ({ status: r.status, body: await r.json() as any }));
    const { body: { token } } = await json('/api/editor/setup', { password: 'tomtenisse' });
    const quiz = { title: 'Jul', rounds: [{ id: 'r1', type: 'nearYear', title: 'Årtal', items: [{ id: 'i1', spotifyUri: 'spotify:track:a', title: 'T', artist: 'A', year: 1984 }] }] };
    const { body: { id } } = await json('/api/quizzes', { quiz }, token);
    const start = await json(`/api/quizzes/${id}/start`, { pin: '4321' }, token);
    expect(start.status).toBe(200);
    expect(start.body.code).toMatch(/^[A-Z]{4}$/);
    sock = ioc(base, { transports: ['websocket'], forceNew: true });
    expect((await call(sock, 'host:auth', { code: start.body.code, pin: '4321' })).ok).toBe(true);
    expect((await call(sock, 'host:action', { code: start.body.code, action: { type: 'startRound' } })).ok).toBe(true);
  });

  it('a room created from the start page does not get the global spotify', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => {
      urls.push(`${init.method} ${url}`);
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    const { json, token } = await editorSession(fetchFn);
    await json('/api/editor/spotify', { tokens: { accessToken: 'AT', refreshToken: 'RT', clientId: 'CID', expiresIn: 3600 } }, token);
    const quiz = { id: 'x', title: 'Främling', rounds: [{ id: 'r1', type: 'nearYear', title: 'Å', items: [{ id: 'i1', spotifyUri: 'spotify:track:z', title: 'T', artist: 'A', year: 1984 }] }] };
    const other = ioc(`http://127.0.0.1:${srv!.port}`, { transports: ['websocket'], forceNew: true });
    try {
      const { code } = await call(other, 'host:create', { quiz, pin: '1111' });
      await call(other, 'host:auth', { code, pin: '1111' });
      const notices: any[] = [];
      other.on('notice', n => notices.push(n));
      await call(other, 'host:action', { code, action: { type: 'startRound' } });
      await call(other, 'host:action', { code, action: { type: 'play' } });
      expect((await call(other, 'host:devices', { code })).ok).toBe(false);
      await new Promise(r => setTimeout(r, 50));
      expect(urls.filter(u => u.includes('/me/player'))).toEqual([]);
      expect(notices).toHaveLength(1);
      expect(notices[0].text).toMatch(/^Koppla Spotify först för att spela låtar – spelet backade/);
    } finally { other.close(); }
  });

  it('behind a proxy each client has its own login limit', async () => {
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-px-')), trustProxy: 1 });
    const base = `http://127.0.0.1:${srv.port}`;
    const login = (ip: string, password: string) => fetch(base + '/api/editor/login', {
      method: 'POST', body: JSON.stringify({ password }), headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
    }).then(r => r.status);
    await fetch(base + '/api/editor/setup', { method: 'POST', body: JSON.stringify({ password: 'tomtenisse' }), headers: { 'content-type': 'application/json' } });
    for (let i = 0; i < 10; i++) expect(await login('1.1.1.1', 'fel')).toBe(401);
    expect(await login('2.2.2.2', 'tomtenisse')).toBe(200);
    expect(await login('1.1.1.1', 'tomtenisse')).toBe(429);
    // En påhittad adress längst fram i kedjan hjälper inte: bara det sista steget (proxyn) räknas.
    expect(await login('9.9.9.9, 1.1.1.1', 'tomtenisse')).toBe(429);
  });
});
