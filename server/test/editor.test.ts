import { describe, it, expect, afterEach } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Store } from '../src/store';
import { registerEditor } from '../src/editor';

let app: FastifyInstance | undefined; let store: Store | undefined;
afterEach(async () => { await app?.close(); store?.close(); app = undefined; store = undefined; });

async function make() {
  store = new Store(mkdtempSync(join(tmpdir(), 'julquiz-ed-')));
  app = Fastify();
  registerEditor(app, store, {});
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
  rounds: [{ id: 'r1', type: 'year', title: 'Årtal', items: [{ id: 'i1', spotifyUri: 'spotify:track:a', title: 'Last Christmas', artist: 'Wham!', year: 1984 }] }],
};
const put = (a: FastifyInstance, url: string, payload: unknown, token: string) =>
  a.inject({ method: 'PUT', url, payload: payload as any, headers: { authorization: `Bearer ${token}` } });
async function authed() {
  const a = await make();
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
