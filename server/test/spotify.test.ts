import { describe, it, expect } from 'vitest';
import { SpotifyClient } from '../src/spotify';

type Call = { url: string; method: string; headers: Record<string, string>; body?: string };

function fakeFetch(responses: Array<{ status: number; json?: unknown }>) {
  const calls: Call[] = [];
  const fn = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, method: init.method ?? 'GET', headers: init.headers as Record<string, string>, body: init.body as string | undefined });
    const r = responses.shift() ?? { status: 204 };
    return new Response(r.json === undefined ? null : JSON.stringify(r.json), { status: r.status });
  }) as unknown as typeof fetch;
  return { fn, calls };
}

const fresh = () => ({ accessToken: 'AT', refreshToken: 'RT', expiresAt: Date.now() + 3_600_000, clientId: 'CID' });

describe('SpotifyClient', () => {
  it('play sends uri and position to the chosen device', async () => {
    const f = fakeFetch([{ status: 204 }]);
    await new SpotifyClient(fresh(), f.fn).play('spotify:track:abc', 30_000, 'dev1');
    expect(f.calls).toHaveLength(1);
    expect(f.calls[0].method).toBe('PUT');
    expect(f.calls[0].url).toBe('https://api.spotify.com/v1/me/player/play?device_id=dev1');
    expect(JSON.parse(f.calls[0].body!)).toEqual({ uris: ['spotify:track:abc'], position_ms: 30_000 });
    expect(f.calls[0].headers.Authorization).toBe('Bearer AT');
  });

  it('refreshes an expiring token before calling and reports new tokens', async () => {
    const f = fakeFetch([{ status: 200, json: { access_token: 'NEW', expires_in: 3600, refresh_token: 'RT2' } }, { status: 204 }]);
    let saved: any;
    const c = new SpotifyClient({ ...fresh(), expiresAt: Date.now() + 10_000 }, f.fn, t => { saved = t; });
    await c.pause();
    expect(f.calls[0].url).toBe('https://accounts.spotify.com/api/token');
    expect(f.calls[0].method).toBe('POST');
    const body = new URLSearchParams(f.calls[0].body!);
    expect([body.get('grant_type'), body.get('refresh_token'), body.get('client_id')]).toEqual(['refresh_token', 'RT', 'CID']);
    expect(f.calls[1].url).toBe('https://api.spotify.com/v1/me/player/pause');
    expect(f.calls[1].headers.Authorization).toBe('Bearer NEW');
    expect(saved.accessToken).toBe('NEW');
    expect(saved.refreshToken).toBe('RT2');
  });

  it('throws a Swedish error when there is no active device', async () => {
    const f = fakeFetch([{ status: 404, json: { error: { status: 404, message: 'Player command failed: No active device found' } } }]);
    await expect(new SpotifyClient(fresh(), f.fn).play('spotify:track:abc', 0)).rejects.toThrow('Ingen aktiv Spotify-enhet – öppna Spotify och välj enhet');
  });

  it('lists devices', async () => {
    const f = fakeFetch([{ status: 200, json: { devices: [{ id: 'd1', name: 'Vardagsrum', type: 'Speaker', is_active: true }] } }]);
    expect(await new SpotifyClient(fresh(), f.fn).devices()).toEqual([{ id: 'd1', name: 'Vardagsrum', type: 'Speaker', isActive: true }]);
  });

  it('on 401 refreshes once and retries the call', async () => {
    const f = fakeFetch([{ status: 401 }, { status: 200, json: { access_token: 'NEW', expires_in: 3600 } }, { status: 204 }]);
    await new SpotifyClient(fresh(), f.fn).pause();
    expect(f.calls.map(c => c.url)).toEqual([
      'https://api.spotify.com/v1/me/player/pause', 'https://accounts.spotify.com/api/token', 'https://api.spotify.com/v1/me/player/pause']);
    expect(f.calls[2].headers.Authorization).toBe('Bearer NEW');
  });

  it('shares one in-flight refresh between concurrent calls', async () => {
    const f = fakeFetch([{ status: 200, json: { access_token: 'NEW', expires_in: 3600 } }, { status: 204 }, { status: 204 }]);
    const c = new SpotifyClient({ ...fresh(), expiresAt: 0 }, f.fn);
    await Promise.all([c.pause(), c.pause()]);
    expect(f.calls.filter(x => x.url.includes('/api/token'))).toHaveLength(1);
  });

  it('resume continues playback without a body', async () => {
    const f = fakeFetch([{ status: 204 }]);
    await new SpotifyClient(fresh(), f.fn).resume('dev1');
    expect(f.calls[0].method).toBe('PUT');
    expect(f.calls[0].url).toBe('https://api.spotify.com/v1/me/player/play?device_id=dev1');
    expect(f.calls[0].body).toBeUndefined();
  });
});
