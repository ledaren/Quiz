import { describe, it, expect, afterEach, vi } from 'vitest';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { io as ioc, type Socket } from 'socket.io-client';
import { startServer, type RunningServer } from '../src/index';
import { createGame, validateQuiz } from '@julquiz/shared';
import { RoomManager } from '../src/rooms';
import { Store } from '../src/store';

const quiz = {
  id: 'q', title: 'Testquiz',
  rounds: [{ id: 'r1', type: 'nearYear', title: 'Årtal', items: [
    { id: 'i1', spotifyUri: 'spotify:track:a', title: 'Last Christmas', artist: 'Wham!', year: 1984 },
    { id: 'i2', spotifyUri: 'spotify:track:b', title: 'Jul, jul', artist: 'X', year: 1990 },
  ] }],
};

let servers: RunningServer[] = [];
let sockets: Socket[] = [];
afterEach(async () => {
  sockets.forEach(s => s.close());
  for (const s of servers) await s.close();
  servers = []; sockets = [];
});

async function boot(dataDir = mkdtempSync(join(tmpdir(), 'julquiz-')), disconnectGraceMs = 0) {
  const srv = await startServer({ port: 0, dataDir, backOnSilence: false, disconnectGraceMs });
  servers.push(srv);
  return { srv, dataDir };
}
function connect(port: number) {
  const s = ioc(`http://127.0.0.1:${port}`, { transports: ['websocket'], forceNew: true });
  sockets.push(s);
  return s;
}
const call = (s: Socket, ev: string, p: unknown): Promise<any> => new Promise(r => s.emit(ev, p, r));
const nextView = (s: Socket, pred: (v: any) => boolean = () => true): Promise<any> =>
  new Promise(r => { const h = (v: any) => { if (pred(v)) { s.off('view', h); r(v); } }; s.on('view', h); });

async function setup(port: number) {
  const host = connect(port);
  const created = await call(host, 'host:create', { quiz, pin: '1234' });
  expect(created.ok).toBe(true);
  const code: string = created.code;
  expect(code).toMatch(/^[A-HJ-NP-Z]{4}$/);
  expect((await call(host, 'host:auth', { code, pin: '1234' })).ok).toBe(true);
  return { host, code };
}

describe('rooms over sockets', () => {
  it('a phone that is gone for a moment keeps its team in the question', async () => {
    const { srv } = await boot(undefined, 300);
    const { code } = await setup(srv.port);
    const phone = connect(srv.port);
    const a = await call(phone, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    const online = () => srv.rooms.get(code).state.teams[0].connected;
    phone.close();
    await new Promise(r => setTimeout(r, 100));
    expect(online()).toBe(true);
    const back = connect(srv.port);
    await call(back, 'team:join', { code, name: 'Tomtarna', color: 'red', token: a.token });
    await new Promise(r => setTimeout(r, 400));
    expect(online()).toBe(true);
    back.close();
    await vi.waitFor(() => expect(online()).toBe(false), 3000);
  });

  it('stops PIN guessing, but the quizmaster can reconnect', async () => {
    const { srv } = await boot();
    const { host, code } = await setup(srv.port);
    const { token } = await call(host, 'host:auth', { code, pin: '1234' });
    const guess = (pin: string, t?: string) => call(connect(srv.port), 'host:auth', { code: code.toLowerCase(), pin, token: t });
    // Samma fel PIN om och om igen räknas en gång.
    for (let i = 0; i < 12; i++) expect((await guess('0000')).error).toBe('Fel PIN');
    for (let i = 1; i < 10; i++) expect((await guess(`000${i}`)).error).toBe('Fel PIN');
    expect((await guess('1234')).error).toMatch(/För många fel PIN/);
    expect((await guess('1234', 'påhittat')).error).toMatch(/För många fel PIN/);
    expect((await guess('1234', token)).ok).toBe(true);
    expect((await guess('9999', token)).error).toBe('Fel PIN');
  });

  it('teams join and host sees them', async () => {
    const { srv } = await boot();
    const { host, code } = await setup(srv.port);
    const seen = nextView(host, v => v.teams.length === 2);
    const a = await call(connect(srv.port), 'team:join', { code, name: 'Tomtarna', color: 'red' });
    const b = await call(connect(srv.port), 'team:join', { code, name: 'Renarna', color: 'green' });
    expect(a.ok && b.ok).toBe(true);
    expect((await seen).teams.map((t: any) => t.name)).toEqual(['Tomtarna', 'Renarna']);
  });

  it('a colour another team has is refused, and the join page can see the taken colours', async () => {
    const { srv } = await boot();
    const { code } = await setup(srv.port);
    expect((await call(connect(srv.port), 'team:join', { code, name: 'Tomtarna', color: 'red' })).ok).toBe(true);
    const clash = await call(connect(srv.port), 'team:join', { code, name: 'Renarna', color: 'red' });
    expect(clash.ok).toBe(false);
    expect(clash.error).toContain('Tomtarna');
    const peek = await call(connect(srv.port), 'room:peek', { code });
    expect(peek).toMatchObject({ ok: true, title: 'Testquiz', teams: [{ name: 'Tomtarna', color: 'red' }], full: false });
  });

  it('a mascot another team has is refused, an unknown one is ignored and the motto is trimmed', async () => {
    const { srv } = await boot();
    const { host, code } = await setup(srv.port);
    expect((await call(connect(srv.port), 'team:join', { code, name: 'Tomtarna', color: 'red', mascot: 'tomte', motto: '  Vi   kör!  ' })).ok).toBe(true);
    const clash = await call(connect(srv.port), 'team:join', { code, name: 'Renarna', color: 'green', mascot: 'tomte' });
    expect(clash.ok).toBe(false);
    expect(clash.error).toContain('Tomtarna');
    const seen = nextView(host, v => v.teams.length === 2);
    expect((await call(connect(srv.port), 'team:join', { code, name: 'Renarna', color: 'green', mascot: 'drake', motto: 'x'.repeat(100) })).ok).toBe(true);
    const [a, b] = (await seen).teams;
    expect(a).toMatchObject({ mascot: 'tomte', motto: 'Vi kör!' });
    expect(b.mascot).toBeUndefined();
    expect(b.motto).toHaveLength(60);
    const peek = await call(connect(srv.port), 'room:peek', { code });
    expect(peek.teams[0]).toMatchObject({ name: 'Tomtarna', mascot: 'tomte' });
  });

  it('plays a full item and the screen shows who scored, not the score', async () => {
    const { srv } = await boot();
    const { host, code } = await setup(srv.port);
    const screen = connect(srv.port);
    expect((await call(screen, 'screen:watch', { code })).ok).toBe(true);
    const ta = connect(srv.port);
    const a = await call(ta, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    // Närmast året: svaren öppnas när låten börjar (serverns klocka).
    for (const type of ['startRound', 'play']) {
      expect((await call(host, 'host:action', { code, action: { type } })).ok).toBe(true);
    }
    expect(srv.rooms.get(code).state.phase).toBe('answering');
    expect((await call(ta, 'team:action', { code, token: a.token, action: { type: 'submitYear', year: 1984 } })).ok).toBe(true);
    const revealed = nextView(screen, v => v.phase === 'revealed');
    await call(host, 'host:action', { code, action: { type: 'reveal' } });
    const v = await revealed;
    expect(v.teams[0].score).toBe(0);
    expect(v.reveal.winners).toEqual([a.teamId]);
    expect(srv.rooms.get(code).state.teams[0].score).toBe(6); // 5 p + närmast
    expect(v.reveal.year).toBe(1984);
  });

  it('an automatic close goes straight to the reveal, and undo takes back the reveal', async () => {
    const { srv } = await boot();
    const host = connect(srv.port);
    const fast = { ...quiz, rounds: [{ ...quiz.rounds[0], settings: { answerSeconds: 1 } }] };
    const { code } = await call(host, 'host:create', { quiz: fast, pin: '1234' });
    await call(host, 'host:auth', { code, pin: '1234' });
    // Närmast året: svaren öppnas när låten börjar (serverns klocka).
    for (const type of ['startRound', 'play']) {
      expect((await call(host, 'host:action', { code, action: { type } })).ok).toBe(true);
    }
    expect(srv.rooms.get(code).state.phase).toBe('answering');
    // Årtal rättas av sig självt: när tiden är ute kommer facit utan att quizmastern behöver trycka.
    await nextView(host, v => v.phase === 'revealed');
    expect((await call(host, 'host:action', { code, action: { type: 'undo' } })).ok).toBe(true);
    const st = srv.rooms.get(code).state;
    expect(st.phase).toBe('playing');
    expect(st.answersOpened).toBe(true);
    expect(st.undoCount).toBe(1);
  });

  it('a team rejoining with its token keeps id and score', async () => {
    const { srv } = await boot();
    const { host, code } = await setup(srv.port);
    const t1 = connect(srv.port);
    const a = await call(t1, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    await call(host, 'host:action', { code, action: { type: 'adjustScore', teamId: a.teamId, delta: 2 } });
    const offline = nextView(host, v => v.teams[0].connected === false);
    t1.close();
    await offline;
    const t2 = connect(srv.port);
    const view = nextView(t2);
    const again = await call(t2, 'team:join', { code, name: 'Tomtarna', color: 'red', token: a.token });
    expect(again.teamId).toBe(a.teamId);
    const v = await view;
    expect(srv.rooms.get(code).state.teams[0].score).toBe(2);
    expect(v.me.connected).toBe(true);
  });

  it('survives a server restart', async () => {
    const { srv, dataDir } = await boot();
    const { host, code } = await setup(srv.port);
    const a = await call(connect(srv.port), 'team:join', { code, name: 'Tomtarna', color: 'red' });
    await call(host, 'host:action', { code, action: { type: 'adjustScore', teamId: a.teamId, delta: 5 } });
    await call(host, 'host:action', { code, action: { type: 'startRound' } });
    sockets.forEach(s => s.close()); sockets = [];
    await srv.close(); servers = [];

    const { srv: srv2 } = await boot(dataDir);
    const t = connect(srv2.port);
    const view = nextView(t);
    const again = await call(t, 'team:join', { code, name: 'Tomtarna', color: 'red', token: a.token });
    expect(again.teamId).toBe(a.teamId);
    const v = await view;
    expect(srv2.rooms.get(code).state.teams[0].score).toBe(5);
    expect(v.phase).toBe('roundIntro');
    const h = connect(srv2.port);
    expect((await call(h, 'host:auth', { code, pin: '1234' })).ok).toBe(true);
  });

  it('rejects wrong pin and unauthenticated or team host actions', async () => {
    const { srv } = await boot();
    const { code } = await setup(srv.port);
    const other = connect(srv.port);
    expect((await call(other, 'host:auth', { code, pin: '9999' })).ok).toBe(false);
    expect((await call(other, 'host:action', { code, action: { type: 'startRound' } })).ok).toBe(false);
    const team = connect(srv.port);
    await call(team, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    expect((await call(team, 'host:action', { code, action: { type: 'startRound' } })).ok).toBe(false);
  });

  it('rejects an invalid quiz and unknown room codes', async () => {
    const { srv } = await boot();
    const s = connect(srv.port);
    const bad = await call(s, 'host:create', { quiz: { id: 'x' }, pin: '1234' });
    expect(bad.ok).toBe(false);
    expect(bad.error).toMatch(/rundor/);
    expect((await call(s, 'team:join', { code: 'ZZZZ', name: 'X', color: 'red' })).ok).toBe(false);
  });

  it('a join without token using an existing team name rejoins that team', async () => {
    const { srv } = await boot();
    const { code } = await setup(srv.port);
    const a = await call(connect(srv.port), 'team:join', { code, name: 'Tomtarna', color: 'red' });
    const b = await call(connect(srv.port), 'team:join', { code, name: ' tomtarna ', color: 'red' });
    expect(b.teamId).toBe(a.teamId);
    expect(srv.rooms.get(code).state.teams).toHaveLength(1);
  });

  it('teams cannot send host actions through team:action', async () => {
    const { srv } = await boot();
    const { host, code } = await setup(srv.port);
    const t = connect(srv.port);
    const a = await call(t, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    await call(host, 'host:action', { code, action: { type: 'startRound' } });
    for (const type of ['reveal', 'judgeBuzz', 'adjustScore', 'next']) {
      expect((await call(t, 'team:action', { code, token: a.token, action: { type, teamId: a.teamId, delta: 99, correct: true } })).ok).toBe(false);
    }
    expect(srv.rooms.get(code).state.teams[0].score).toBe(0);
  });

  it('teams use powerups and the server takes teamId from the token', async () => {
    const { srv } = await boot();
    const { host, code } = await setup(srv.port);
    const a = await call(connect(srv.port), 'team:join', { code, name: 'Tomtarna', color: 'red' });
    const b = await call(connect(srv.port), 'team:join', { code, name: 'Renarna', color: 'green' });
    const ta = connect(srv.port);
    await call(host, 'host:action', { code, action: { type: 'startRound' } });
    expect((await call(ta, 'team:action', { code, token: a.token, action: { type: 'usePowerup', kind: 'joker', teamId: b.teamId } })).ok).toBe(true);
    expect(srv.rooms.get(code).state.jokers).toEqual([a.teamId]);
    expect((await call(ta, 'team:action', { code, token: a.token, action: { type: 'usePowerup', kind: 'nuke' } })).ok).toBe(false);
    await call(host, 'host:action', { code, action: { type: 'play' } });
    expect((await call(ta, 'team:action', { code, token: a.token, action: { type: 'usePowerup', kind: 'fifty' } })).ok).toBe(true);
    expect(srv.rooms.get(code).state.fifty).toEqual([a.teamId]);
    // Blockeraren är borttagen och går inte att använda.
    expect((await call(ta, 'team:action', { code, token: a.token, action: { type: 'usePowerup', kind: 'blocker', targetId: b.teamId } })).ok).toBe(false);
  });

  it('an unknown token cannot act', async () => {
    const { srv } = await boot();
    const { code } = await setup(srv.port);
    expect((await call(connect(srv.port), 'team:action', { code, token: 'fake', action: { type: 'submitYear', year: 1984 } })).ok).toBe(false);
  });

  it('a buzz survives a server restart and can be judged', async () => {
    const introQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'intro', title: 'Intro', items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990 }] }] };
    const { srv, dataDir } = await boot();
    const host = connect(srv.port);
    const { code } = await call(host, 'host:create', { quiz: introQuiz, pin: '1234' });
    await call(host, 'host:auth', { code, pin: '1234' });
    const t = connect(srv.port);
    const a = await call(t, 'team:join', { code, name: 'Tomtarna', color: 'red' });
    await call(host, 'host:action', { code, action: { type: 'startRound' } });
    await call(host, 'host:action', { code, action: { type: 'play' } });
    expect((await call(t, 'team:action', { code, token: a.token, action: { type: 'buzz' } })).ok).toBe(true);
    sockets.forEach(s => s.close()); sockets = [];
    await srv.close(); servers = [];

    const { srv: srv2 } = await boot(dataDir);
    const h2 = connect(srv2.port);
    await call(h2, 'host:auth', { code, pin: '1234' });
    expect(srv2.rooms.get(code).state.phase).toBe('buzzed');
    expect((await call(h2, 'host:action', { code, action: { type: 'judgeBuzz', correct: true } })).ok).toBe(true);
    expect(srv2.rooms.get(code).state.teams[0].score).toBe(3);
  });
});

describe('older saved rooms', () => {
  it('a room saved before phase 2 loads and can be played', async () => {
    const { Store } = await import('../src/store');
    const { hashPin } = await import('../src/rooms');
    const dataDir = mkdtempSync(join(tmpdir(), 'julquiz-'));
    const store = new Store(dataDir);
    const oldQuiz = { id: 'q', title: 'T', rounds: [{ id: 'r', type: 'nearYear', title: 'Årtal', settings: { closestPoints: 1, exactBonus: 2, answerSeconds: 30 },
      items: [{ id: 'i', spotifyUri: 'spotify:track:a', title: 'A', artist: 'B', year: 1990, startMs: 0 }] }] };
    const oldState = { code: 'OLDR', quiz: oldQuiz, teams: [], phase: 'lobby', roundIndex: 0, itemIndex: 0, answers: {} };
    store.save('OLDR', { state: oldState as any, pinHash: hashPin('OLDR', '1234'), tokens: {} });
    store.close();

    const { srv } = await boot(dataDir);
    const host = connect(srv.port);
    const view = nextView(host);
    expect((await call(host, 'host:auth', { code: 'OLDR', pin: '1234' })).ok).toBe(true);
    expect((await view).phase).toBe('lobby');
    expect((await call(host, 'host:action', { code: 'OLDR', action: { type: 'startRound' } })).ok).toBe(true);
    expect((await call(host, 'host:action', { code: 'OLDR', action: { type: 'play' } })).ok).toBe(true);
    expect((await fetch(`http://127.0.0.1:${srv.port}/health`)).status).toBe(200);
  });
});

describe('saved rooms from an older version', () => {
  it('explains that a quiz with a removed round type cannot be opened', () => {
    const store = new Store(mkdtempSync(join(tmpdir(), 'julquiz-old-')));
    const state = createGame('GAML', validateQuiz(quiz));
    (state.quiz.rounds[0] as { type: string }).type = 'year';
    store.save('GAML', { state, pinHash: 'x', tokens: {} });
    const rooms = new RoomManager(store, () => {});
    expect(() => rooms.get('GAML')).toThrow('Det här quizet använder rundtyper som inte finns längre');
  });
});
