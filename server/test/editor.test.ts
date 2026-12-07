import { describe, it, expect, afterEach } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/store';
import { registerEditor, type EditorDeps } from '../src/editor';

let app: FastifyInstance | undefined; let store: Store | undefined;
afterEach(async () => { await app?.close(); store?.close(); app = undefined; store = undefined; });

async function make(deps: EditorDeps = {}) {
  store = new Store(mkdtempSync(join(tmpdir(), 'julquiz-ed-')));
  app = Fastify();
  registerEditor(app, store, deps);
  await app.ready();
  return app;
}
const post = (a: FastifyInstance, url: string, payload: unknown, token?: string) =>
  a.inject({ method: 'POST', url, payload: payload as any, headers: token ? { authorization: `Bearer ${token}` } : {} });
const get = (a: FastifyInstance, url: string, token?: string) =>
  a.inject({ method: 'GET', url, headers: token ? { authorization: `Bearer ${token}` } : {} });

describe('editor auth', () => {
  it('setup sets a password once and returns a session', async () => {
    const a = await make();
    expect((await get(a, '/api/editor/status')).json()).toEqual({ setup: false, authed: false, spotify: false });
    const r = await post(a, '/api/editor/setup', { password: 'tomtenisse' });
    expect(r.statusCode).toBe(200);
    const { token } = r.json();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect((await get(a, '/api/editor/status', token)).json()).toEqual({ setup: true, authed: true, spotify: false });
    expect(store!.getSetting('editorPassword')).not.toContain('tomtenisse');
  });

  it('setup again is rejected', async () => {
    const a = await make();
    await post(a, '/api/editor/setup', { password: 'tomtenisse' });
    expect((await post(a, '/api/editor/setup', { password: 'annat123' })).statusCode).toBe(409);
  });

  it('login with the right password gives a working session', async () => {
    const a = await make();
    await post(a, '/api/editor/setup', { password: 'tomtenisse' });
    const r = await post(a, '/api/editor/login', { password: 'tomtenisse' });
    expect(r.statusCode).toBe(200);
    expect((await get(a, '/api/quizzes', r.json().token)).statusCode).toBe(200);
  });

  it('wrong password is 401', async () => {
    const a = await make();
    await post(a, '/api/editor/setup', { password: 'tomtenisse' });
    expect((await post(a, '/api/editor/login', { password: 'fel' })).statusCode).toBe(401);
  });

  it('11th attempt within a minute is 429', async () => {
    const a = await make();
    await post(a, '/api/editor/setup', { password: 'tomtenisse' });
    for (let i = 0; i < 10; i++) expect((await post(a, '/api/editor/login', { password: 'fel' })).statusCode).toBe(401);
    const r = await post(a, '/api/editor/login', { password: 'tomtenisse' });
    expect(r.statusCode).toBe(429);
    expect(r.json().error).toBe('För många försök – vänta en minut');
  });

  it('quiz routes need a session', async () => {
    const a = await make();
    const r = await get(a, '/api/quizzes');
    expect(r.statusCode).toBe(401);
    expect(r.json().error).toBe('Logga in i editorn');
    expect((await get(a, '/api/quizzes', 'f'.repeat(64))).statusCode).toBe(401);
  });

  it('password under 6 characters is rejected', async () => {
    const a = await make();
    expect((await post(a, '/api/editor/setup', { password: '12345' })).statusCode).toBe(400);
    expect((await get(a, '/api/editor/status')).json().setup).toBe(false);
  });
});

const valid = {
  id: 'ignored', title: 'Jul 2026',
  rounds: [{ id: 'r1', type: 'nearYear', title: 'Årtal', items: [{ id: 'i1', spotifyUri: 'spotify:track:a', title: 'Last Christmas', artist: 'Wham!', year: 1984 }] }],
};
const put = (a: FastifyInstance, url: string, payload: unknown, token: string) =>
  a.inject({ method: 'PUT', url, payload: payload as any, headers: { authorization: `Bearer ${token}` } });
async function authed(deps: EditorDeps = {}) {
  const a = await make(deps);
  const { token } = (await post(a, '/api/editor/setup', { password: 'tomtenisse' })).json();
  return { a, token: token as string };
}

describe('quiz api', () => {
  it('create, list, get, save and delete a quiz', async () => {
    const { a, token } = await authed();
    const { id, updated } = (await post(a, '/api/quizzes', {}, token)).json();
    let got = (await get(a, `/api/quizzes/${id}`, token)).json();
    expect(got.quiz).toMatchObject({ id, title: 'Nytt quiz', rounds: [] });
    expect(got.problems).toEqual(['Quizet har inga rundor']);
    const saved = await put(a, `/api/quizzes/${id}`, { quiz: { ...valid, id }, baseUpdated: updated }, token);
    expect(saved.statusCode).toBe(200);
    expect(saved.json().problems).toEqual([]);
    expect(saved.json().updated).toBeGreaterThan(updated);
    expect((await get(a, '/api/quizzes', token)).json()).toEqual([{ id, title: 'Jul 2026', updated: saved.json().updated, roundCount: 1, problems: 0 }]);
    expect((await a.inject({ method: 'DELETE', url: `/api/quizzes/${id}`, headers: { authorization: `Bearer ${token}` } })).statusCode).toBe(200);
    expect((await get(a, `/api/quizzes/${id}`, token)).statusCode).toBe(404);
  });

  it('saving with an old baseUpdated is 409 and keeps the newer quiz', async () => {
    const { a, token } = await authed();
    const { id, updated } = (await post(a, '/api/quizzes', {}, token)).json();
    await put(a, `/api/quizzes/${id}`, { quiz: { ...valid, title: 'Ny' }, baseUpdated: updated }, token);
    const r = await put(a, `/api/quizzes/${id}`, { quiz: { ...valid, title: 'Gammal' }, baseUpdated: updated }, token);
    expect(r.statusCode).toBe(409);
    expect(r.json().error).toBe('Quizet har ändrats i en annan flik – ladda om');
    expect((await get(a, `/api/quizzes/${id}`, token)).json().quiz.title).toBe('Ny');
  });

  it('an invalid draft is saved and lists its problems', async () => {
    const { a, token } = await authed();
    const { id, updated } = (await post(a, '/api/quizzes', {}, token)).json();
    const draft = { title: 'Utkast', rounds: [{ id: 'r1', type: 'thread', title: 'Tråd', items: [] }] };
    const r = await put(a, `/api/quizzes/${id}`, { quiz: draft, baseUpdated: updated }, token);
    expect(r.statusCode).toBe(200);
    expect(r.json().problems).toHaveLength(1);
    const got = (await get(a, `/api/quizzes/${id}`, token)).json();
    expect(got.quiz.title).toBe('Utkast');
    expect(got.quiz.id).toBe(id);
    expect((await get(a, '/api/quizzes', token)).json()[0].problems).toBe(1);
  });

  it('start rejects an invalid quiz with its problems', async () => {
    const { a, token } = await authed();
    const { id } = (await post(a, '/api/quizzes', {}, token)).json();
    const r = await post(a, `/api/quizzes/${id}/start`, { pin: '1234' }, token);
    expect(r.statusCode).toBe(400);
    expect(r.json()).toEqual({ error: 'Quizet har fel – rätta dem först', problems: ['Quizet har inga rundor'] });
  });

  it('import replaces the id', async () => {
    const { a, token } = await authed();
    const { id } = (await post(a, '/api/quizzes', { quiz: valid }, token)).json();
    expect(id).not.toBe('ignored');
    const got = (await get(a, `/api/quizzes/${id}`, token)).json();
    expect(got.quiz).toMatchObject({ id, title: 'Jul 2026' });
    expect(got.problems).toEqual([]);
  });

  it('editing routes need a session', async () => {
    const { a, token } = await authed();
    const { id } = (await post(a, '/api/quizzes', {}, token)).json();
    expect((await get(a, `/api/quizzes/${id}`)).statusCode).toBe(401);
    expect((await post(a, '/api/quizzes', {})).statusCode).toBe(401);
    expect((await post(a, `/api/quizzes/${id}/start`, { pin: '1' })).statusCode).toBe(401);
  });
});

const tr = (id: string) => ({ type: 'track', id, uri: `spotify:track:${id}`, name: `Låt ${id}`, duration_ms: 1000, is_local: false, artists: [{ name: 'A' }], album: { name: 'B', release_date: '1999-01-01' } });
function spotifyFake(routes: Record<string, unknown>) {
  const calls: string[] = [];
  const fn = (async (url: string, init: RequestInit = {}) => {
    calls.push(`${init.method ?? 'GET'} ${url}`);
    const key = Object.keys(routes).find(k => url.includes(k));
    const body = key ? routes[key] : undefined;
    return new Response(body === undefined ? null : JSON.stringify(body), { status: body === undefined ? 204 : 200 });
  }) as unknown as typeof fetch;
  return { fn, calls };
}
const spotifyTokens = { accessToken: 'AT', refreshToken: 'RT', clientId: 'CID', expiresIn: 3600 };

describe('editor spotify', () => {
  it('import endpoint returns tracks for a playlist link and 400 for junk', async () => {
    const f = spotifyFake({ '/playlists/PL/items': { items: [{ item: tr('a') }], next: null } });
    const { a, token } = await authed({ fetchFn: f.fn });
    expect((await post(a, '/api/editor/spotify', { tokens: spotifyTokens }, token)).statusCode).toBe(200);
    expect((await get(a, '/api/editor/status', token)).json().spotify).toBe(true);
    const r = await post(a, '/api/editor/import', { link: 'https://open.spotify.com/playlist/PL?si=x' }, token);
    expect(r.json().tracks.map((t: any) => t.spotifyId)).toEqual(['a']);
    const bad = await post(a, '/api/editor/import', { link: 'hej' }, token);
    expect(bad.statusCode).toBe(400);
    expect(bad.json().error).toBe('Klistra in en länk till en Spotify-spellista eller låt');
  });

  it('import without a spotify connection asks to connect', async () => {
    const { a, token } = await authed();
    const r = await post(a, '/api/editor/import', { link: 'spotify:track:abc' }, token);
    expect(r.statusCode).toBe(400);
    expect(r.json().error).toBe('Koppla Spotify först');
  });

  it('position endpoint returns the player state', async () => {
    const f = spotifyFake({ '/me/player/devices': { devices: [{ id: 'd1', name: 'Högtalare', type: 'Speaker', is_active: true }] }, '/me/player': { progress_ms: 42_000, is_playing: true, item: { uri: 'spotify:track:a' } } });
    const { a, token } = await authed({ fetchFn: f.fn });
    await post(a, '/api/editor/spotify', { tokens: spotifyTokens }, token);
    expect((await post(a, '/api/editor/device', { deviceId: 'd1' }, token)).statusCode).toBe(200);
    expect((await get(a, '/api/editor/devices', token)).json()).toEqual({ devices: [{ id: 'd1', name: 'Högtalare', type: 'Speaker', isActive: true }], deviceId: 'd1' });
    expect((await post(a, '/api/editor/play', { uri: 'spotify:track:a', positionMs: 1000 }, token)).statusCode).toBe(200);
    expect(f.calls).toContain('PUT https://api.spotify.com/v1/me/player/play?device_id=d1');
    expect((await get(a, '/api/editor/position', token)).json()).toEqual({ uri: 'spotify:track:a', progressMs: 42_000, isPlaying: true });
    expect((await post(a, '/api/editor/pause', {}, token)).statusCode).toBe(200);
    expect((await get(a, '/api/editor/position')).statusCode).toBe(401);
  });
});

describe('editor password from the environment', () => {
  it('initial password from the environment works for login', async () => {
    const a = await make({ initialPassword: 'julafton24' });
    expect((await get(a, '/api/editor/status')).json().setup).toBe(true);
    expect((await post(a, '/api/editor/login', { password: 'julafton24' })).statusCode).toBe(200);
  });

  it('initial password never replaces a saved one', async () => {
    const a = await make();
    await post(a, '/api/editor/setup', { password: 'tomtenisse' });
    const b = Fastify();
    registerEditor(b, store!, { initialPassword: 'annat123' });
    await b.ready();
    try {
      expect((await post(b, '/api/editor/login', { password: 'tomtenisse' })).statusCode).toBe(200);
      expect((await post(b, '/api/editor/login', { password: 'annat123' })).statusCode).toBe(401);
    } finally { await b.close(); }
  });

  it('initial password under 6 characters is ignored', async () => {
    const a = await make({ initialPassword: '123' });
    expect((await get(a, '/api/editor/status')).json().setup).toBe(false);
  });
});
