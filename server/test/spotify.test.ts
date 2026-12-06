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
    expect(f.calls).toHaveLength(2);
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

describe('spotify links', () => {
  it('parses playlist and track links in all forms', async () => {
    const { parseSpotifyLink } = await import('../src/spotifyLinks');
    expect(parseSpotifyLink('https://open.spotify.com/playlist/37i9dQZF1DX0Yxoavh5qJV?si=abc123')).toEqual({ kind: 'playlist', id: '37i9dQZF1DX0Yxoavh5qJV' });
    expect(parseSpotifyLink(' https://open.spotify.com/intl-sv/track/4uLU6hMCjMI75M1A2tKUQC ')).toEqual({ kind: 'track', id: '4uLU6hMCjMI75M1A2tKUQC' });
    expect(parseSpotifyLink('spotify:track:4uLU6hMCjMI75M1A2tKUQC')).toEqual({ kind: 'track', id: '4uLU6hMCjMI75M1A2tKUQC' });
    expect(parseSpotifyLink('spotify:playlist:37i9dQZF1DX0Yxoavh5qJV')).toEqual({ kind: 'playlist', id: '37i9dQZF1DX0Yxoavh5qJV' });
  });

  it('rejects other links', async () => {
    const { parseSpotifyLink } = await import('../src/spotifyLinks');
    expect(parseSpotifyLink('https://open.spotify.com/album/1A2GTWGtFfWp7KSQTwWOyo')).toBeUndefined();
    expect(parseSpotifyLink('https://example.com/playlist/abc')).toBeUndefined();
    expect(parseSpotifyLink('hej')).toBeUndefined();
  });
});

const tr = (id: string, extra: Record<string, unknown> = {}) => ({
  type: 'track', id, uri: `spotify:track:${id}`, name: `Låt ${id}`, duration_ms: 200_000, is_local: false,
  artists: [{ name: 'Wham!' }], album: { name: 'Album', release_date: '1984-12-03' }, ...extra,
});

describe('SpotifyClient import', () => {
  it('imports every page of a playlist and skips local and removed tracks', async () => {
    const f = fakeFetch([
      { status: 200, json: { items: [{ item: tr('a') }, { item: null }], next: 'https://api.spotify.com/v1/playlists/P/items?offset=2&limit=100' } },
      { status: 200, json: { items: [{ item: tr('b', { is_local: true }) }, { item: { type: 'episode', id: 'e' } }, { item: tr('c') }], next: null } },
    ]);
    const list = await new SpotifyClient(fresh(), f.fn).playlistTracks('P');
    expect(list.map(t => t.spotifyId)).toEqual(['a', 'c']);
    expect(f.calls[0].url).toMatch(/^https:\/\/api\.spotify\.com\/v1\/playlists\/P\/items/);
    expect(f.calls[1].url).toBe('https://api.spotify.com/v1/playlists/P/items?offset=2&limit=100');
  });

  it('maps artists and album year', async () => {
    const f = fakeFetch([{ status: 200, json: tr('x', { artists: [{ name: 'Band Aid' }, { name: 'Bono' }], album: { name: 'Christmas Hits', release_date: '2004' } }) }]);
    const t = await new SpotifyClient(fresh(), f.fn).track('x');
    expect(f.calls[0].url).toBe('https://api.spotify.com/v1/tracks/x');
    expect(t).toEqual({ spotifyId: 'x', spotifyUri: 'spotify:track:x', title: 'Låt x', artist: 'Band Aid & Bono', year: 2004, album: 'Christmas Hits', durationMs: 200_000 });
  });

  it('playerState returns progress and uri, null when nothing plays (204)', async () => {
    const f = fakeFetch([{ status: 200, json: { progress_ms: 61_500, is_playing: true, item: { uri: 'spotify:track:x' } } }, { status: 204 }]);
    const sp = new SpotifyClient(fresh(), f.fn);
    expect(await sp.playerState()).toEqual({ uri: 'spotify:track:x', progressMs: 61_500, isPlaying: true });
    expect(f.calls[0].url).toBe('https://api.spotify.com/v1/me/player?market=from_token');
    expect(await sp.playerState()).toBeNull();
  });
});

describe('SpotifyClient playback quirks', () => {
  const textFetch = (status: number, text: string) => {
    const calls: string[] = [];
    const fn = (async (url: string, init: RequestInit = {}) => {
      calls.push(`${init.method} ${url} ${init.body ?? ''}`.trim());
      return new Response(text || null, { status });
    }) as unknown as typeof fetch;
    return { fn, calls };
  };

  it('play seeks to the start position because some clients ignore position_ms', async () => {
    const f = textFetch(204, '');
    await new SpotifyClient(fresh(), f.fn).play('spotify:track:abc', 85_000, 'dev1');
    expect(f.calls).toEqual([
      'PUT https://api.spotify.com/v1/me/player/play?device_id=dev1 {"uris":["spotify:track:abc"],"position_ms":85000}',
      'PUT https://api.spotify.com/v1/me/player/seek?position_ms=85000&device_id=dev1',
    ]);
  });

  it('play from 0 does not seek', async () => {
    const f = textFetch(204, '');
    await new SpotifyClient(fresh(), f.fn).play('spotify:track:abc', 0);
    expect(f.calls).toHaveLength(1);
  });

  it('playerState reports the requested song when spotify relinked it', async () => {
    const f = fakeFetch([{ status: 200, json: { progress_ms: 0, is_playing: true, item: { uri: 'spotify:track:se', linked_from: { uri: 'spotify:track:asked' } } } }]);
    expect((await new SpotifyClient(fresh(), f.fn).playerState())?.linkedUri).toBe('spotify:track:asked');
  });

  it('pausing music that is already paused is not an error', async () => {
    const f = textFetch(403, JSON.stringify({ error: { status: 403, message: 'Player command failed: Restriction violated', reason: 'UNKNOWN' } }));
    await expect(new SpotifyClient(fresh(), f.fn).pause()).resolves.toBeUndefined();
  });

  it('a 403 only says Premium when spotify says so', async () => {
    const restricted = textFetch(403, JSON.stringify({ error: { status: 403, message: 'Player command failed: Restriction violated', reason: 'UNKNOWN' } }));
    await expect(new SpotifyClient(fresh(), restricted.fn).play('spotify:track:a', 0)).rejects.toThrow(/Spotify nekade anropet: Player command failed: Restriction violated/);
    const premium = textFetch(403, JSON.stringify({ error: { status: 403, message: 'Player command failed: Premium required', reason: 'PREMIUM_REQUIRED' } }));
    await expect(new SpotifyClient(fresh(), premium.fn).play('spotify:track:a', 0)).rejects.toThrow(/kräver Premium/);
  });

  it('pause accepts a 200 reply with a plain-text body', async () => {
    const f = textFetch(200, '7YLugtXfKRU5bgeX__npuWpC6r0');
    await expect(new SpotifyClient(fresh(), f.fn).pause()).resolves.toBeUndefined();
  });
});
