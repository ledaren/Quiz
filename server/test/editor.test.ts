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
