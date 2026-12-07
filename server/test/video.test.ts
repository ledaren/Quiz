import { describe, it, expect, afterEach } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as ioc, type Socket } from 'socket.io-client';
import { startServer, type RunningServer } from '../src/index';

const quiz = {
  id: 'q', title: 'Video',
  rounds: [{ id: 'r1', type: 'nearYear', title: 'Årtal', items: [
    { id: 'i1', spotifyUri: 'spotify:track:a', title: 'Jul', artist: 'X', year: 1984, video: 'https://youtu.be/dQw4w9WgXcQ' },
  ] }],
};
const tokens = { accessToken: 'AT', refreshToken: 'RT', expiresAt: Date.now() + 3_600_000, clientId: 'CID' };
let srv: RunningServer | undefined; const socks: Socket[] = [];
afterEach(async () => { socks.splice(0).forEach(s => s.close()); await srv?.close(); srv = undefined; });
const call = (s: Socket, ev: string, p: unknown): Promise<any> => new Promise(r => s.emit(ev, p, r));
const connect = () => { const s = ioc(`http://127.0.0.1:${srv!.port}`, { transports: ['websocket'], forceNew: true }); socks.push(s); return s; };

describe('server video', () => {
  it('showVideo pauses spotify; screen:videoEnded closes it', async () => {
    const urls: string[] = [];
    const fetchFn = (async (url: string, init: RequestInit = {}) => { urls.push(`${init.method} ${url}`); return new Response(null, { status: 204 }); }) as unknown as typeof fetch;
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn });
    const host = connect();
    const { code } = await call(host, 'host:create', { quiz, pin: '1234' });
    await call(host, 'host:auth', { code, pin: '1234' });
    await call(host, 'host:spotify', { code, tokens });
    await call(host, 'host:action', { code, action: { type: 'startRound' } });
    expect((await call(host, 'host:action', { code, action: { type: 'showVideo' } })).ok).toBe(true);
    await new Promise(r => setTimeout(r, 100));
    expect(urls.some(u => u.startsWith('PUT https://api.spotify.com/v1/me/player/pause'))).toBe(true);
    const id = srv.rooms.get(code).state.video!.id;
    const screen = connect();
    expect((await call(screen, 'screen:videoEnded', { code, videoId: id + 1 })).ok).toBe(true);
    expect(srv.rooms.get(code).state.video).toBeDefined();
    expect((await call(screen, 'screen:videoEnded', { code, videoId: id })).ok).toBe(true);
    expect(srv.rooms.get(code).state.video).toBeUndefined();
  });
});
