import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import { quizProblems, type SpotifyTokens } from '@julquiz/shared';
import { SpotifyClient } from './spotify';
import { parseSpotifyLink } from './spotifyLinks';
import type { Store } from './store';

export interface EditorDeps {
  now?: () => number;
  createRoom?: (quiz: unknown, pin: string) => string;
  fetchFn?: typeof fetch;
  /** Lösenord från miljön (EDITOR_PASSWORD), används bara om inget lösenord är sparat. */
  initialPassword?: string;
}

export interface EditorApi {
  /** Den gemensamma Spotify-kopplingen, om den finns. */
  spotify(): SpotifyClient | undefined;
  /** Den gemensamma uppspelningsenheten, om vald. */
  deviceId(): string | undefined;
}

/** Tokens från webbläsaren; utgångstiden räknas på serverns klocka. */
export function tokensFrom(raw: unknown): SpotifyTokens {
  const t = (raw ?? {}) as Record<string, any>;
  if (!t.accessToken || !t.refreshToken || !t.clientId) throw new Error('Ofullständig Spotify-inloggning');
  const expiresAt = Number(t.expiresIn) > 0 ? Date.now() + Number(t.expiresIn) * 1000 : Number(t.expiresAt) || 0;
  return { accessToken: t.accessToken, refreshToken: t.refreshToken, clientId: t.clientId, expiresAt };
}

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

/** Editorns inloggning, sparade quiz och den gemensamma Spotify-kopplingen. */
export function registerEditor(app: FastifyInstance, store: Store, deps: EditorDeps): EditorApi {
  const now = deps.now ?? Date.now;
  const attempts = new Map<string, number[]>();
  if (deps.initialPassword !== undefined && store.getSetting('editorPassword') === undefined) {
    if (deps.initialPassword.length >= 6) store.setSetting('editorPassword', hashPassword(deps.initialPassword));
    else console.warn('EDITOR_PASSWORD är kortare än 6 tecken och används inte');
  }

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

  const guard = { preHandler: requireEditor };
  type Params = { Params: { id: string } };
  const asObj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? { ...(v as Record<string, unknown>) } : {});
  const titleOf = (q: Record<string, unknown>) => (typeof q.title === 'string' && q.title.trim() ? q.title : 'Namnlöst quiz');
  let lastUpdated = 0;
  const stamp = () => (lastUpdated = Math.max(now(), lastUpdated + 1));

  app.get('/api/quizzes', guard, async () =>
    store.listQuizzes().map(({ id, title, updated, data }) => {
      const rounds = asObj(data).rounds;
      return { id, title, updated, roundCount: Array.isArray(rounds) ? rounds.length : 0, problems: quizProblems(data).length };
    }));

  app.post('/api/quizzes', guard, async req => {
    const given = asObj(req.body).quiz;
    const id = randomUUID();
    const quiz = given === undefined ? { title: 'Nytt quiz', rounds: [] } : asObj(given);
    quiz.id = id;
    const updated = stamp();
    store.putQuiz(id, titleOf(quiz), quiz, updated);
    return { id, updated };
  });

  app.get<Params>('/api/quizzes/:id', guard, async (req, reply) => {
    const row = store.getQuiz(req.params.id);
    if (!row) return reply.code(404).send({ error: 'Quizet finns inte' });
    return { id: row.id, quiz: row.data, updated: row.updated, problems: quizProblems(row.data) };
  });

  app.put<Params>('/api/quizzes/:id', guard, async (req, reply) => {
    const row = store.getQuiz(req.params.id);
    if (!row) return reply.code(404).send({ error: 'Quizet finns inte' });
    const body = asObj(req.body);
    if (body.baseUpdated !== row.updated) return reply.code(409).send({ error: 'Quizet har ändrats i en annan flik – ladda om' });
    const quiz = asObj(body.quiz);
    quiz.id = row.id;
    const updated = stamp();
    store.putQuiz(row.id, titleOf(quiz), quiz, updated);
    return { updated, problems: quizProblems(quiz) };
  });

  app.delete<Params>('/api/quizzes/:id', guard, async req => {
    store.deleteQuiz(req.params.id);
    return {};
  });

  app.post<Params>('/api/quizzes/:id/start', guard, async (req, reply) => {
    const row = store.getQuiz(req.params.id);
    if (!row) return reply.code(404).send({ error: 'Quizet finns inte' });
    const problems = quizProblems(row.data);
    if (problems.length) return reply.code(400).send({ error: 'Quizet har fel – rätta dem först', problems });
    const pin = String(asObj(req.body).pin ?? '').trim();
    if (!pin) return reply.code(400).send({ error: 'Välj en PIN-kod' });
    if (!deps.createRoom) return reply.code(500).send({ error: 'Rum kan inte skapas här' });
    return { code: deps.createRoom(row.data, pin) };
  });

  let client: SpotifyClient | undefined;
  const spotify = () => {
    if (client) return client;
    const raw = store.getSetting('spotify');
    if (!raw) return undefined;
    client = new SpotifyClient(JSON.parse(raw) as SpotifyTokens, deps.fetchFn ?? fetch, t => store.setSetting('spotify', JSON.stringify(t)));
    return client;
  };
  const deviceId = () => store.getSetting('spotifyDevice') || undefined;
  const needSpotify = () => {
    const sp = spotify();
    if (!sp) throw new Error('Koppla Spotify först');
    return sp;
  };
  /** Spotify-fel blir 400 med svensk text i stället för 500. */
  const spotifyRoute = (fn: (req: FastifyRequest) => Promise<unknown>) => async (req: FastifyRequest, reply: FastifyReply) => {
    try {
      return (await fn(req)) ?? {};
    } catch (e) {
      return reply.code(400).send({ error: e instanceof Error ? e.message : String(e) });
    }
  };

  app.post('/api/editor/spotify', guard, spotifyRoute(async req => {
    store.setSetting('spotify', JSON.stringify(tokensFrom(asObj(req.body).tokens)));
    client = undefined;
  }));
  app.get('/api/editor/devices', guard, spotifyRoute(async () => ({ devices: await needSpotify().devices(), deviceId: deviceId() ?? null })));
  app.post('/api/editor/device', guard, spotifyRoute(async req => {
    store.setSetting('spotifyDevice', String(asObj(req.body).deviceId ?? ''));
  }));
  app.post('/api/editor/import', guard, spotifyRoute(async req => {
    const link = parseSpotifyLink(String(asObj(req.body).link ?? ''));
    if (!link) throw new Error('Klistra in en länk till en Spotify-spellista eller låt');
    const sp = needSpotify();
    return { tracks: link.kind === 'playlist' ? await sp.playlistTracks(link.id) : [await sp.track(link.id)] };
  }));
  app.post('/api/editor/play', guard, spotifyRoute(async req => {
    const b = asObj(req.body);
    await needSpotify().play(String(b.uri ?? ''), Number(b.positionMs) || 0, deviceId());
  }));
  app.post('/api/editor/pause', guard, spotifyRoute(async () => { await needSpotify().pause(); }));
  app.get('/api/editor/position', guard, spotifyRoute(async () => (await needSpotify().playerState()) ?? { progressMs: 0, isPlaying: false }));

  return { spotify, deviceId };
}
