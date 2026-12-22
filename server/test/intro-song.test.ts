import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { io as ioc, type Socket } from 'socket.io-client';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startServer, type RunningServer } from '../src/index';

// Introlåten under lagpresentationen: den följer stegen quizmastern väljer och tystnar när runda 1 börjar.
let srv: RunningServer | undefined;
const socks: Socket[] = [];
let urls: string[] = [];
let fail: ((url: string) => boolean) | undefined;
/** Håller kvar en order på vägen till Spotify; den syns i `urls` först när den kommer fram. */
let hold: ((order: string) => Promise<void> | undefined) | undefined;
let volume = 80;
beforeEach(() => { urls = []; fail = undefined; hold = undefined; volume = 80; });
afterEach(async () => { socks.splice(0).forEach(s => s.disconnect()); await srv?.close(); srv = undefined; });

const call = (s: Socket, ev: string, p: unknown) => new Promise<any>(r => s.emit(ev, p, r));
const fetchFn = (async (url: string, init: RequestInit = {}) => {
  const order = `${init.method} ${url.replace('https://api.spotify.com/v1/me/player', '')} ${init.body ?? ''}`.trim();
  await hold?.(order);
  urls.push(order);
  if (fail?.(url)) return new Response('{}', { status: 404 });
  if (init.method === 'GET' && url.endsWith('/me/player')) return new Response(JSON.stringify({ device: { volume_percent: volume } }));
  const set = /volume_percent=(\d+)/.exec(url);
  if (set) volume = Number(set[1]);
  return new Response(null, { status: 204 });
}) as unknown as typeof fetch;
const tokens = { accessToken: 'a', refreshToken: 'r', expiresIn: 3600, clientId: 'c' };
const SIRIUS = 'PUT /play {"uris":["spotify:track:7cElPn4sE6NmVvkA4R67TP"],"position_ms":0}';
const VOLUME = (n: number) => `PUT /volume?volume_percent=${n}`;
const PAUSE = 'PUT /pause';
const RESUME = 'PUT /play';
const LABEL = 'The Alan Parsons Project – Sirius';
const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));
const count = (order: string) => urls.filter(u => u === order).length;
const volumes = () => urls.filter(u => u.startsWith('PUT /volume'));
/** En spärr som testet öppnar själv. */
const gate = () => { let open!: () => void; const shut = new Promise<void>(r => { open = r; }); return { shut, open }; };

async function start({ spotify = true, introSongMs }: { spotify?: boolean; introSongMs?: number } = {}) {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, musicDelayMs: 20, introSongMs });
  const host = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
  socks.push(host);
  const rounds = [{ id: 'r', type: 'intro', title: 'Intro', items: [{ id: 'l', spotifyUri: 'spotify:track:l', title: 'Titel', artist: 'Artist', year: 1990 }] }];
  const made = await call(host, 'host:create', { quiz: { id: 'q', title: 'T', rounds, backgroundMusic: 'spotify:playlist:JUL123' }, pin: '1234' });
  expect(made.error).toBeUndefined();
  const code = made.code as string;
  await call(host, 'host:auth', { code, pin: '1234' });
  if (spotify) await call(host, 'host:spotify', { code, tokens });
  for (const id of ['a', 'b']) srv.rooms.dispatch(code, { type: 'join', teamId: id, name: id, color: id });
  const notices: string[] = [];
  host.on('notice', n => notices.push(n.text));
  const action = (a: object) => call(host, 'host:action', { code, action: a });
  const act = async (a: object) => { expect(await action(a)).toEqual({ ok: true }); await wait(); };
  return {
    code, notices, action, act,
    present: (show: string) => act({ type: 'present', show }),
    send: async (ev: string, p = {}) => { expect(await call(host, ev, { code, ...p })).toEqual({ ok: true }); await wait(); },
    status: async () => (await call(host, 'host:musicStatus', { code })).music,
    shown: () => srv!.rooms.get(code).state.present,
  };
}

describe('steget från quizmastern', () => {
  it('kräver att show är en text', async () => {
    const g = await start();
    await g.present('host');
    const before = g.shown();
    expect((await g.action({ type: 'present' })).error).toBe('Okänt steg');
    expect((await g.action({ type: 'present', show: 7 })).error).toBe('Okänt steg');
    expect(g.shown()).toEqual(before);
  });

  it('servern stämplar tiden', async () => {
    const g = await start();
    await g.act({ type: 'present', show: 'host', now: 1 });
    expect(g.shown()!.at).toBeGreaterThan(1);
  });
});

describe('introlåten följer stegen', () => {
  it('startar vid entrén', async () => {
    const g = await start();
    await g.present('host');
    expect(urls).toContain(SIRIUS);
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'song', label: LABEL });
  });

  it('väntemusiken byts ut och volymen är den valda', async () => {
    const g = await start();
    await g.send('host:music', { on: true });
    expect(volumes()).toEqual([VOLUME(52)]);
    urls = [];
    await g.present('host');
    expect(volumes()).toEqual([VOLUME(80)]);
    expect(urls.indexOf(SIRIUS)).toBeGreaterThan(urls.indexOf(VOLUME(80)));
  });

  it('sänks vid första laget och bara en gång', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    expect(volumes()).toEqual([VOLUME(40)]);
    await g.present('b');
    expect(volumes()).toEqual([VOLUME(40)]);
    expect(count(SIRIUS)).toBe(1);
  });

  it('höjs när alla lag visas', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    await g.present('lineup');
    expect(volumes()).toEqual([VOLUME(40), VOLUME(80)]);
  });

  it('dubbeltryck startar inte om', async () => {
    const g = await start();
    await g.present('host');
    await g.present('host');
    expect(count(SIRIUS)).toBe(1);
  });

  it('börjar om när den tar slut', async () => {
    const g = await start({ introSongMs: 60 });
    await g.present('host');
    await g.present('a');
    urls = [];
    await wait(300);
    expect(count(SIRIUS)).toBeGreaterThanOrEqual(2);
    expect(volumes()).toEqual([]);
    expect(volume).toBe(40);
  });

  it('en omstart som misslyckas lämnar inte volymen sänkt', async () => {
    const g = await start({ introSongMs: 200 });
    await g.present('host');
    await g.present('a');
    fail = url => url.endsWith('/play');
    await wait(250);
    expect(g.notices.filter(t => t.startsWith('Introlåten startade inte:'))).toHaveLength(1);
    expect(await g.status()).toMatchObject({ state: 'off' });
    expect(volume).toBe(80);
  });
});

describe('snabba steg medan Spotify svarar', () => {
  it('uppställningen vinner när volymen fortfarande läses av', async () => {
    const g = await start();
    await g.present('host');
    const slow = gate();
    hold = order => (order === 'GET' ? slow.shut : undefined);
    await g.present('a');
    await g.present('lineup');
    slow.open();
    await wait();
    expect(volume).toBe(80);
  });

  it('uppställningen vinner när sänkningen är på väg', async () => {
    const g = await start();
    await g.present('host');
    const slow = gate();
    hold = order => (order === VOLUME(40) ? slow.shut : undefined);
    await g.present('a');
    await g.present('lineup');
    slow.open();
    await wait();
    expect(volumes()).toEqual([VOLUME(40), VOLUME(80)]);
  });

  it('laget vinner när höjningen är på väg, och den valda volymen glöms inte', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    const slow = gate();
    hold = order => (order === VOLUME(80) ? slow.shut : undefined);
    await g.present('lineup');
    await g.present('b');
    slow.open();
    await wait();
    expect(volume).toBe(40);
    await g.present('lineup');
    expect(volume).toBe(80);
  });

  it('laget vinner när låten inte har hunnit starta', async () => {
    const g = await start();
    const slow = gate();
    hold = order => (order === SIRIUS ? slow.shut : undefined);
    await g.present('host');
    await g.present('a');
    slow.open();
    await wait();
    expect(count(SIRIUS)).toBe(1);
    expect(volume).toBe(40);
  });

  it('runda 1 får den valda volymen även när sänkningen är på väg', async () => {
    const g = await start();
    await g.present('host');
    const slow = gate();
    hold = order => (order === VOLUME(40) ? slow.shut : undefined);
    await g.present('a');
    await g.act({ type: 'startRound' });
    slow.open();
    await wait();
    expect(volume).toBe(80);
  });
});

describe('paus och fortsätt', () => {
  it('pausad förblir pausad', async () => {
    const g = await start();
    await g.present('host');
    await g.send('host:pause');
    urls = [];
    for (const show of ['a', 'b', 'host']) await g.present(show);
    expect(urls).toEqual([]);
    expect(await g.status()).toMatchObject({ state: 'paused' });
  });

  it('fortsätt ger stegets volym', async () => {
    const g = await start();
    await g.present('host');
    await g.send('host:pause');
    await g.present('a');
    expect(volumes()).toEqual([]);
    await g.send('host:resume');
    expect(volumes()).toEqual([VOLUME(40)]);
    await g.present('b');
    await g.send('host:pause');
    await g.present('lineup');
    urls = [];
    await g.send('host:resume');
    expect(urls).toEqual([RESUME, VOLUME(80)]);
  });

  it('visa igen startar en pausad låt', async () => {
    const g = await start();
    await g.present('host');
    await g.present('lineup');
    await g.send('host:pause');
    urls = [];
    await g.present('host');
    expect(count(SIRIUS)).toBe(1);
    expect(await g.status()).toMatchObject({ state: 'playing' });
  });
});

describe('när presentationen är slut', () => {
  it('tystnar vid runda 1', async () => {
    const g = await start({ introSongMs: 400 });
    await g.present('host');
    await g.present('a');
    urls = [];
    await g.act({ type: 'startRound' });
    expect(urls).toEqual([PAUSE, VOLUME(80)]);
    expect(await g.status()).toMatchObject({ state: 'off' });
    await wait(450);
    expect(urls).not.toContain(SIRIUS);
  });

  it('volymen återställs även om pausen misslyckas', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    fail = url => url.endsWith('/pause');
    await g.act({ type: 'startRound' });
    expect(volume).toBe(80);
    expect(g.notices).toHaveLength(1); // felet når fortfarande quizmastern
  });

  it('ångra startar inte låten', async () => {
    const g = await start();
    await g.present('host');
    await g.present('lineup');
    await g.act({ type: 'startRound' });
    urls = [];
    await g.act({ type: 'undo' });
    expect(srv!.rooms.get(g.code).state.phase).toBe('lobby');
    expect(urls).not.toContain(SIRIUS);
  });
});

describe('presentationen fungerar även utan låten', () => {
  it('utan Spotify', async () => {
    const g = await start({ spotify: false });
    await g.present('host');
    expect(g.notices).toEqual(['Spotify är inte kopplat, så introlåten spelas inte. Allt annat fungerar.']);
    expect(g.shown()).toMatchObject({ show: 'host' });
  });

  it('när Spotify svarar med fel', async () => {
    const g = await start();
    fail = url => url.endsWith('/play');
    await g.present('host');
    expect(g.notices).toHaveLength(1);
    expect(g.notices[0]).toMatch(/^Introlåten startade inte:/);
    await g.present('a');
    expect(g.shown()).toMatchObject({ show: 'a' });
  });

  it('en vald väntemusik rörs inte', async () => {
    const g = await start();
    await g.present('host');
    await g.send('host:music', { on: true });
    urls = [];
    await g.present('a');
    await g.present('lineup');
    expect(urls).toEqual([]);
    expect(await g.status()).toMatchObject({ state: 'playing', what: 'playlist' });
  });
});
