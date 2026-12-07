import { describe, it, expect, afterEach } from 'vitest';
import Fastify, { type FastifyInstance } from 'fastify';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as ioc, type Socket } from 'socket.io-client';
import { Store } from '../src/store';
import { registerEditor } from '../src/editor';
import { startServer, type RunningServer } from '../src/index';

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d6a4c50000000049454e44ae426082', 'hex');

let apps: FastifyInstance[] = []; let stores: Store[] = [];
let srv: RunningServer | undefined; let sock: Socket | undefined;
afterEach(async () => {
  for (const a of apps) await a.close();
  stores.forEach(s => s.close());
  apps = []; stores = [];
  sock?.close(); await srv?.close(); srv = undefined;
});

async function make() {
  const dir = mkdtempSync(join(tmpdir(), 'julquiz-media-'));
  const store = new Store(dir);
  const app = Fastify();
  registerEditor(app, store, { mediaDir: join(dir, 'media'), initialPassword: 'tomtenisse' });
  await app.ready();
  apps.push(app); stores.push(store);
  const token = (await app.inject({ method: 'POST', url: '/api/editor/login', payload: { password: 'tomtenisse' } })).json().token as string;
  return { app, token };
}
const auth = (token: string) => ({ authorization: `Bearer ${token}` });
const upload = (app: FastifyInstance, body: Buffer, type: string, token?: string) =>
  app.inject({ method: 'POST', url: '/api/media', payload: body, headers: { 'content-type': type, ...(token ? auth(token) : {}) } });

const filmQuiz = (image: string) => ({
  title: 'Filmer', rounds: [{ id: 'r', type: 'film', title: 'Gissa filmen', items: [{ id: 'f', title: 'Ensam hemma', image, questions: [{ answer: 'Ensam hemma' }] }] }],
});

describe('media', () => {
  it('upload requires login', async () => {
    const { app } = await make();
    expect((await upload(app, PNG, 'image/png')).statusCode).toBe(401);
  });

  it('upload stores by content hash and serves it', async () => {
    const { app, token } = await make();
    const r = await upload(app, PNG, 'image/png', token);
    expect(r.statusCode).toBe(200);
    const url = r.json().url as string;
    expect(url).toMatch(/^\/media\/[a-f0-9]{64}\.png$/);
    const g = await app.inject({ method: 'GET', url });
    expect(g.statusCode).toBe(200);
    expect(g.headers['content-type']).toBe('image/png');
    expect(g.headers['cache-control']).toContain('immutable');
    expect(Buffer.compare(g.rawPayload, PNG)).toBe(0);
    expect((await upload(app, PNG, 'image/png', token)).json().url).toBe(url);
  });

  it('rejects non-images and over 5 MB', async () => {
    const { app, token } = await make();
    expect((await upload(app, Buffer.from('hej'), 'text/plain', token)).statusCode).toBe(415);
    expect((await upload(app, Buffer.alloc(5 * 1024 * 1024 + 1), 'image/png', token)).statusCode).toBe(413);
  });

  it('media path traversal is 404', async () => {
    const { app } = await make();
    expect((await app.inject({ method: 'GET', url: '/media/..%2Fjulquiz.db' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: '/media/abc.png' })).statusCode).toBe(404);
    expect((await app.inject({ method: 'GET', url: `/media/${'b'.repeat(64)}.png` })).statusCode).toBe(404);
  });

  it('export embeds and import restores images', async () => {
    const one = await make();
    const url = (await upload(one.app, PNG, 'image/png', one.token)).json().url as string;
    const id = (await one.app.inject({ method: 'POST', url: '/api/quizzes', payload: { quiz: filmQuiz(url) }, headers: auth(one.token) })).json().id;
    const exported = (await one.app.inject({ method: 'GET', url: `/api/quizzes/${id}/export`, headers: auth(one.token) })).json();
    const image = exported.rounds[0].items[0].image as string;
    expect(image).toMatch(/^data:image\/png;base64,/);

    const two = await make();
    const id2 = (await two.app.inject({ method: 'POST', url: '/api/quizzes', payload: { quiz: exported }, headers: auth(two.token) })).json().id;
    const saved = (await two.app.inject({ method: 'GET', url: `/api/quizzes/${id2}`, headers: auth(two.token) })).json();
    expect(saved.quiz.rounds[0].items[0].image).toBe(url);
    expect(saved.problems).toEqual([]);
    const g = await two.app.inject({ method: 'GET', url });
    expect(Buffer.compare(g.rawPayload, PNG)).toBe(0);
  });

  it('export and import carry journey step images', async () => {
    const one = await make();
    const url = (await upload(one.app, PNG, 'image/png', one.token)).json().url as string;
    const journey = { title: 'Resor', rounds: [{ id: 'r', type: 'journey', title: 'Vart är vi på väg?', items: [{ id: 'j', title: 'Rom', steps: [{ clue: 'Söderut', image: url }, { clue: 'Kolosseum' }] }] }] };
    const id = (await one.app.inject({ method: 'POST', url: '/api/quizzes', payload: { quiz: journey }, headers: auth(one.token) })).json().id;
    const exported = (await one.app.inject({ method: 'GET', url: `/api/quizzes/${id}/export`, headers: auth(one.token) })).json();
    expect(exported.rounds[0].items[0].steps[0].image).toMatch(/^data:image\/png;base64,/);
    expect(exported.rounds[0].items[0].steps[1].image).toBeUndefined();

    const two = await make();
    const id2 = (await two.app.inject({ method: 'POST', url: '/api/quizzes', payload: { quiz: exported }, headers: auth(two.token) })).json().id;
    const saved = (await two.app.inject({ method: 'GET', url: `/api/quizzes/${id2}`, headers: auth(two.token) })).json();
    expect(saved.quiz.rounds[0].items[0].steps[0].image).toBe(url);
    expect(saved.problems).toEqual([]);
  });

  it('saving a quiz with a pasted data url stores a file', async () => {
    const { app, token } = await make();
    const id = (await app.inject({ method: 'POST', url: '/api/quizzes', payload: {}, headers: auth(token) })).json();
    const r = await app.inject({ method: 'PUT', url: `/api/quizzes/${id.id}`, payload: { baseUpdated: id.updated, quiz: filmQuiz(`data:image/png;base64,${PNG.toString('base64')}`) }, headers: auth(token) });
    expect(r.statusCode).toBe(200);
    const saved = (await app.inject({ method: 'GET', url: `/api/quizzes/${id.id}`, headers: auth(token) })).json();
    expect(saved.quiz.rounds[0].items[0].image).toMatch(/^\/media\/[a-f0-9]{64}\.png$/);
  });

  it('starting a room from the start page refuses embedded images (no login there)', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'julquiz-'));
    srv = await startServer({ port: 0, dataDir });
    sock = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
    const r: any = await new Promise(res => sock!.emit('host:create', { quiz: { id: 'q', ...filmQuiz(`data:image/png;base64,${PNG.toString('base64')}`) }, pin: '1234' }, res));
    expect(r.ok).toBe(false);
    expect(r.error).toMatch(/editorn/);
    const { readdirSync, existsSync } = await import('node:fs');
    const dir = join(dataDir, 'media');
    expect(existsSync(dir) ? readdirSync(dir) : []).toEqual([]);
  });
});
