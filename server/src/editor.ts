import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { Store } from './store';

export interface EditorDeps { now?: () => number }

const SESSION_MS = 30 * 24 * 3600 * 1000;
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 60_000;

function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  return `${salt.toString('hex')}:${scryptSync(pw, salt, 64).toString('hex')}`;
}

function checkPassword(pw: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  const want = Buffer.from(hash, 'hex');
  const got = scryptSync(pw, Buffer.from(salt, 'hex'), want.length);
  return timingSafeEqual(got, want);
}

const bearer = (req: FastifyRequest) => {
  const h = req.headers.authorization;
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
};

export type EditorGuard = (req: FastifyRequest, reply: FastifyReply) => Promise<void>;

/** Editorns inloggning och skydd. Returnerar preHandlern som skyddar editorns rutter. */
export function registerEditor(app: FastifyInstance, store: Store, deps: EditorDeps): EditorGuard {
  const now = deps.now ?? Date.now;
  const attempts = new Map<string, number[]>();

  const authed = (req: FastifyRequest) => {
    const t = bearer(req);
    return !!t && store.sessionValid(t);
  };
  const requireEditor: EditorGuard = async (req, reply) => {
    if (!authed(req)) await reply.code(401).send({ error: 'Logga in i editorn' });
  };
  const newSession = () => {
    const token = randomBytes(32).toString('hex');
    store.addSession(token, now() + SESSION_MS);
    return { token };
  };
  const passwordOf = (body: unknown) => {
    const pw = (body as { password?: unknown } | null)?.password;
    return typeof pw === 'string' ? pw : '';
  };

  app.get('/api/editor/status', async req => ({
    setup: store.getSetting('editorPassword') !== undefined,
    authed: authed(req),
    spotify: store.getSetting('spotify') !== undefined,
  }));

  app.post('/api/editor/setup', async (req, reply) => {
    if (store.getSetting('editorPassword') !== undefined) return reply.code(409).send({ error: 'Lösenordet är redan satt – logga in' });
    const pw = passwordOf(req.body);
    if (pw.length < 6) return reply.code(400).send({ error: 'Lösenordet måste ha minst 6 tecken' });
    store.setSetting('editorPassword', hashPassword(pw));
    return newSession();
  });

  app.post('/api/editor/login', async (req, reply) => {
    const t = now();
    const recent = (attempts.get(req.ip) ?? []).filter(a => t - a < WINDOW_MS);
    if (recent.length >= MAX_ATTEMPTS) {
      attempts.set(req.ip, recent);
      return reply.code(429).send({ error: 'För många försök – vänta en minut' });
    }
    recent.push(t);
    attempts.set(req.ip, recent);
    const stored = store.getSetting('editorPassword');
    if (!stored || !checkPassword(passwordOf(req.body), stored)) return reply.code(401).send({ error: 'Fel lösenord' });
    return newSession();
  });

  app.get('/api/quizzes', { preHandler: requireEditor }, async () =>
    store.listQuizzes().map(({ id, title, updated }) => ({ id, title, updated })));

  return requireEditor;
}
