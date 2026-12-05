import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server, type Socket } from 'socket.io';
import {
  HOST_ACTIONS, hostView, publicView, teamView,
  type Action, type Ack, type ClientToServer, type GameState, type ServerToClient,
} from '@julquiz/shared';
import { Store } from './store';
import { RoomManager } from './rooms';

export interface ServerOptions { port: number; dataDir: string; clientDist?: string; host?: string }
export interface RunningServer { port: number; close(): Promise<void>; rooms: RoomManager; io: Server }

interface SocketData { hostCodes: Set<string>; team?: { code: string; teamId: string } }
type IO = Server<ClientToServer, ServerToClient, {}, SocketData>;
type Sock = Socket<ClientToServer, ServerToClient, {}, SocketData>;

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Kör handler och svarar {ok:false,error} vid undantag. */
function safe<P, T extends object>(fn: (p: P) => T | Promise<T>) {
  return async (p: P, ack: Ack<T>) => {
    const reply = typeof ack === 'function' ? ack : () => {};
    try {
      reply({ ok: true, ...(await fn(p)) } as any);
    } catch (e) {
      reply({ ok: false, error: errText(e) });
    }
  };
}

export type ActionHook = (code: string, state: GameState, action: Action, io: IO) => void;

export async function startServer(opts: ServerOptions & { onAction?: ActionHook }): Promise<RunningServer> {
  const app = Fastify();
  const store = new Store(opts.dataDir);
  let io!: IO;

  const broadcast = (code: string, state: GameState) => {
    io.to(`host:${code}`).emit('view', hostView(state));
    io.to(`screen:${code}`).emit('view', publicView(state));
    for (const t of state.teams) io.to(`team:${code}:${t.id}`).emit('view', teamView(state, t.id));
  };
  const rooms = new RoomManager(store, (code, state, action) => {
    broadcast(code, state);
    if (action && opts.onAction) opts.onAction(code, state, action, io);
  });

  if (opts.clientDist && existsSync(opts.clientDist)) {
    await app.register(fastifyStatic, { root: opts.clientDist });
    app.setNotFoundHandler((_req, reply) => reply.sendFile('index.html'));
  }
  app.get('/health', async () => ({ ok: true }));

  await app.listen({ port: opts.port, host: opts.host ?? '127.0.0.1' });
  io = new Server(app.server, { cors: { origin: true } });

  const requireHost = (s: Sock, code: string) => {
    const c = String(code ?? '').toUpperCase();
    if (!s.data.hostCodes.has(c)) throw new Error('Inte inloggad som quizmaster');
    return c;
  };
  const sendLater = (s: Sock, fn: () => unknown) => setImmediate(() => s.emit('view', fn()));

  io.on('connection', (s: Sock) => {
    s.data.hostCodes = new Set();

    s.on('host:create', safe(({ quiz, pin }) => {
      const code = rooms.create(quiz, String(pin ?? ''));
      return { code };
    }));

    s.on('host:auth', safe(({ code, pin }) => {
      if (!rooms.checkPin(code, pin)) throw new Error('Fel PIN');
      const c = rooms.get(code).state.code;
      s.data.hostCodes.add(c);
      s.join(`host:${c}`);
      sendLater(s, () => hostView(rooms.get(c).state));
      return {};
    }));

    s.on('host:action', safe(({ code, action }) => {
      const c = requireHost(s, code);
      if (!action || !HOST_ACTIONS.includes(action.type as any)) throw new Error('Okänd action');
      const a = (action.type === 'openAnswers' ? { type: 'openAnswers', now: Date.now() } : action) as Action;
      rooms.dispatch(c, a);
      return {};
    }));

    s.on('screen:watch', safe(({ code }) => {
      const c = rooms.get(code).state.code;
      s.join(`screen:${c}`);
      sendLater(s, () => publicView(rooms.get(c).state));
      return {};
    }));

    s.on('team:join', safe(({ code, name, color, token }) => {
      const c = rooms.get(code).state.code;
      const res = rooms.joinTeam(c, name, color, token);
      if (s.data.team) s.leave(`team:${s.data.team.code}:${s.data.team.teamId}`);
      s.data.team = { code: c, teamId: res.teamId };
      s.join(`team:${c}:${res.teamId}`);
      return res;
    }));

    s.on('team:answer', safe(({ code, token, year }) => {
      const c = rooms.get(code).state.code;
      const teamId = rooms.teamForToken(c, token);
      if (!teamId) throw new Error('Okänt lag – gå med igen');
      rooms.dispatch(c, { type: 'submitYear', teamId, year: Number(year), now: Date.now() });
      return {};
    }));

    s.on('disconnect', async () => {
      const t = s.data.team;
      if (!t) return;
      try {
        const left = await io.in(`team:${t.code}:${t.teamId}`).fetchSockets();
        if (left.length === 0) rooms.dispatch(t.code, { type: 'setConnected', teamId: t.teamId, connected: false });
      } catch { /* servern stängs */ }
    });
  });

  const port = (app.server.address() as { port: number }).port;
  return {
    port, rooms, io: io as unknown as Server,
    async close() {
      rooms.close();
      await new Promise<void>(r => io.close(() => r()));
      await app.close().catch(() => {});
      await new Promise(r => setImmediate(r));
      store.close();
    },
  };
}

// Körs direkt: `tsx src/index.ts`
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 3000);
  const dataDir = process.env.DATA_DIR ?? resolve('data');
  const clientDist = resolve(fileURLToPath(new URL('../../client/dist', import.meta.url)));
  startServer({ port, dataDir, clientDist, host: process.env.HOST ?? '0.0.0.0' }).then(s =>
    console.log(`Julquiz-servern kör på http://localhost:${s.port}`));
}
