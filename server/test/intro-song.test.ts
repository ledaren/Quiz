import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
/** Vad Spotify säger att den spelar; utan den svarar den ingenting. */
let player: (() => object) | undefined;
beforeEach(() => { urls = []; fail = undefined; hold = undefined; volume = 80; player = undefined; });
afterEach(async () => { socks.splice(0).forEach(s => s.disconnect()); await srv?.close(); srv = undefined; });

const call = (s: Socket, ev: string, p: unknown) => new Promise<any>(r => s.emit(ev, p, r));
const fetchFn = (async (url: string, init: RequestInit = {}) => {
  const order = `${init.method} ${url.replace('https://api.spotify.com/v1/me/player', '')} ${init.body ?? ''}`.trim();
  await hold?.(order);
  init.signal?.throwIfAborted(); // en avbruten order kommer aldrig fram
  // Listan börjar på en slumpad plats (se waiting-music.test.ts); här räcker det att den startar.
  urls.push(order.replace(/,"offset":\{"position":\d+\}/, ''));
  if (fail?.(url)) return new Response('{}', { status: 404 });
  if (player && url.includes('/me/player?market')) return new Response(JSON.stringify(player()));
  if (init.method === 'GET' && url.endsWith('/me/player')) return new Response(JSON.stringify({ device: { volume_percent: volume } }));
  const set = /volume_percent=(\d+)/.exec(url);
  if (set) volume = Number(set[1]);
  return new Response(null, { status: 204 });
}) as unknown as typeof fetch;
const tokens = { accessToken: 'a', refreshToken: 'r', expiresIn: 3600, clientId: 'c' };
const SIRIUS = 'PUT /play {"uris":["spotify:track:7cElPn4sE6NmVvkA4R67TP"],"position_ms":0}';
/** Hoppet till strax före smällen. */
const SIRIUS_HIT = SIRIUS.replace(':0}', ':27780}');
const VOLUME = (n: number) => `PUT /volume?volume_percent=${n}`;
const PAUSE = 'PUT /pause';
const RESUME = 'PUT /play';
const LABEL = 'The Alan Parsons Project – Sirius';
const wait = (ms = 60) => new Promise(r => setTimeout(r, ms));
const count = (order: string) => urls.filter(u => u === order).length;
const volumes = () => urls.filter(u => u.startsWith('PUT /volume'));
/** En spärr som testet öppnar själv. */
const gate = () => { let open!: () => void; const shut = new Promise<void>(r => { open = r; }); return { shut, open }; };

async function start({ spotify = true, round, ...times }: { spotify?: boolean; round?: object; introSongMs?: number; volumeTimeoutMs?: number; introSyncMs?: number } = {}) {
  srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, musicDelayMs: 20, ...times });
  const host = ioc(`http://127.0.0.1:${srv.port}`, { transports: ['websocket'], forceNew: true });
  socks.push(host);
  const rounds = [round ?? { id: 'r', type: 'intro', title: 'Intro', items: [{ id: 'l', spotifyUri: 'spotify:track:l', title: 'Titel', artist: 'Artist', year: 1990 }] }];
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
    host, code, notices, action, act,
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
    expect((await g.action({ type: 'prizes', show: 7 })).error).toBe('Okänt steg');
    expect((await g.action({ type: 'prizes', show: 'title' })).error).toBe('Priserna delas ut före finalen');
    expect(g.shown()).toEqual(before);
  });

  it('servern stämplar tiden', async () => {
    const g = await start();
    await g.act({ type: 'present', show: 'host', now: 1 });
    expect(g.shown()!.at).toBeGreaterThan(1);
  });
});

describe('quizmastern kommer in på droppet', () => {
  const sirius = (progress_ms: number, is_playing = true) => ({ item: { uri: 'spotify:track:7cElPn4sE6NmVvkA4R67TP' }, progress_ms, is_playing });
  const left = (g: { shown(): any }) => g.shown().dropAt - Date.now();

  it('låten börjar från början, och TV:n får veta när det smäller', async () => {
    const g = await start();
    await g.present('host');
    expect(left(g)).toBeGreaterThan(28_900);
    expect(left(g)).toBeLessThanOrEqual(29_400);
    expect(g.shown()).not.toHaveProperty('drums');
  });

  it('rättas efter var låten verkligen är', async () => {
    const g = await start({ introSyncMs: 20 });
    player = () => sirius(23_300);
    await g.present('host');
    await wait(80);
    expect(left(g)).toBeGreaterThan(5_600);
    expect(left(g)).toBeLessThanOrEqual(6_100);
  });

  it('läget läses av två gånger, så att smällen sitter även om den första avläsningen var fel', async () => {
    const g = await start({ introSyncMs: 20 });
    player = () => sirius(2_000);
    await g.present('host');
    player = () => sirius(9_400);
    await wait(250);
    expect(left(g)).toBeGreaterThan(19_500);
    expect(left(g)).toBeLessThanOrEqual(20_000);
    expect(urls.filter(u => u.includes('market'))).toHaveLength(2);
  });

  it('en låt som inte har kommit igång, eller en annan låt, flyttar inget', async () => {
    const g = await start({ introSyncMs: 20 });
    player = () => ({ ...sirius(23_300), item: { uri: 'spotify:track:annan' } });
    await g.present('host');
    player = () => sirius(29_000, false);
    await wait(100);
    expect(left(g)).toBeGreaterThan(28_700);
  });

  it('utan Spotify, eller när låten inte startar, kommer han in ändå', async () => {
    const g = await start({ spotify: false });
    await g.present('host');
    expect(left(g)).toBeGreaterThan(9_000);
    expect(left(g)).toBeLessThanOrEqual(10_000);
    expect(g.shown()!.drums).toBe(true);
    await srv!.close();
    const h = await start();
    fail = url => url.includes('/play');
    await h.present('host');
    expect(left(h)).toBeGreaterThan(9_000);
    expect(left(h)).toBeLessThanOrEqual(10_000);
    expect(h.shown()!.drums).toBe(true);
  });
});

describe('hoppa till smällen', () => {
  const left = (g: { shown(): any }) => g.shown().dropAt - Date.now();
  const soon = (g: { shown(): any }) => { expect(left(g)).toBeGreaterThan(1_000); expect(left(g)).toBeLessThanOrEqual(1_620); };

  it('låten hoppar med bilden, och bara en gång', async () => {
    const g = await start();
    await g.present('host');
    await g.act({ type: 'presentHit' });
    soon(g);
    await g.act({ type: 'presentHit' });
    expect(count(SIRIUS_HIT)).toBe(1);
    expect(await g.status()).toMatchObject({ state: 'playing', label: LABEL });
  });

  it('en avläsning på väg flyttar inte tillbaka smällen', async () => {
    const g = await start({ introSyncMs: 100 });
    player = () => ({ item: { uri: 'spotify:track:7cElPn4sE6NmVvkA4R67TP' }, progress_ms: 100, is_playing: true });
    await g.present('host');
    await g.act({ type: 'presentHit' });
    await wait(150);
    expect(left(g)).toBeLessThan(1_620);
  });

  it('pausad musik förblir pausad', async () => {
    const g = await start();
    await g.present('host');
    await g.send('host:pause');
    urls = [];
    await g.act({ type: 'presentHit' });
    soon(g);
    expect(urls).toEqual([]);
  });

  it('fungerar utan Spotify och när hoppet i låten misslyckas', async () => {
    const g = await start({ spotify: false });
    await g.present('host');
    await g.act({ type: 'presentHit' });
    soon(g);
    await srv!.close();
    const h = await start();
    await h.present('host');
    fail = url => url.includes('/play');
    await h.act({ type: 'presentHit' });
    soon(h);
    expect(h.notices).toHaveLength(1);
  });

  it('gör ingenting när ett lag visas', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    urls = [];
    await g.act({ type: 'presentHit' });
    expect(urls).toEqual([]);
  });
});

describe('bakåt till entrén', () => {
  it('låten spelar vidare, volymen höjs och quizmastern kommer in direkt', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    await g.present('host');
    expect(count(SIRIUS)).toBe(1);
    expect(volume).toBe(80);
    expect(g.shown()!.dropAt).toBeLessThanOrEqual(Date.now());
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

describe('när en volymorder misslyckas', () => {
  const SONG = 'PUT /play {"uris":["spotify:track:l"],"position_ms":0}';
  const noVolume = (url: string) => url.includes('/volume');

  it('runda 1 får den valda volymen när Spotify är tillbaka', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    fail = url => noVolume(url) || url.endsWith('/pause');
    await g.act({ type: 'startRound' });
    fail = undefined;
    urls = [];
    await g.act({ type: 'play' });
    expect(urls.slice(0, 2)).toEqual([VOLUME(80), SONG]);
  });

  it('nästa lag sparar inte den sänkta volymen som den valda', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    fail = noVolume;
    await g.present('lineup');
    fail = undefined;
    await g.present('b');
    expect(volume).toBe(40);
    await g.present('lineup');
    expect(volume).toBe(80);
  });

  it('nästa lag minns den valda volymen även när höjningen misslyckas först efteråt', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    const slow = gate();
    hold = order => (order === VOLUME(80) ? slow.shut : undefined);
    fail = url => url.includes('volume_percent=80');
    await g.present('lineup');
    await g.present('b');
    slow.open();
    await wait();
    expect(volume).toBe(40);
    fail = undefined;
    await g.present('lineup');
    expect(volume).toBe(80);
  });

  it('väntemusiken får sin egen volym efteråt, och den valda kommer tillbaka', async () => {
    const g = await start();
    await g.present('host');
    await g.present('a');
    fail = noVolume;
    await g.present('lineup');
    fail = undefined;
    await g.send('host:music', { on: true });
    expect(volume).toBe(52);
    await g.send('host:music', { on: false });
    expect(volume).toBe(80);
  });

  it('en order som fastnar hindrar inte nästa låt, och kommer inte fram i efterhand', async () => {
    const g = await start({ volumeTimeoutMs: 100 });
    const stuck = gate();
    hold = order => (order === VOLUME(52) ? stuck.shut : undefined);
    void call(g.host, 'host:music', { code: g.code, on: true });
    await wait();
    await g.act({ type: 'startRound' });
    await g.act({ type: 'play' });
    await wait(100);
    expect(urls.slice(-2)).toEqual([VOLUME(80), SONG]);
    stuck.open();
    await wait();
    expect(volumes()).toEqual([VOLUME(80)]);
  });

  it('en återställning som fastnar görs om vid nästa låt', async () => {
    const g = await start({ volumeTimeoutMs: 100 });
    await g.present('host');
    await g.present('a');
    hold = order => (order === VOLUME(80) ? new Promise(() => {}) : undefined);
    await g.act({ type: 'startRound' });
    await wait(100);
    hold = undefined;
    await g.act({ type: 'play' });
    expect(urls.slice(-2)).toEqual([VOLUME(80), SONG]);
  });
});

describe('en misslyckad sänkning görs om vid nästa steg', () => {
  const noVolume = (url: string) => url.includes('/volume');
  const stuck = (order: string) => (order.startsWith('PUT /volume') ? new Promise<void>(() => {}) : undefined);

  it('nästa lag får sänkt musik när Spotify nekade för laget före', async () => {
    const g = await start();
    await g.present('host');
    fail = noVolume;
    await g.present('a');
    fail = undefined;
    urls = [];
    await g.present('b');
    await g.present('a');
    expect(volumes()).toEqual([VOLUME(40)]);
    expect(volume).toBe(40);
  });

  it('nästa lag får sänkt musik när ordern för laget före fastnade', async () => {
    const g = await start({ volumeTimeoutMs: 100 });
    await g.present('host');
    hold = stuck;
    await g.present('a');
    await wait(100);
    hold = undefined;
    await g.present('b');
    expect(volume).toBe(40);
  });

  it('nästa lag får sänkt musik även när det visas medan ordern hänger', async () => {
    const g = await start({ volumeTimeoutMs: 200 });
    await g.present('host');
    hold = stuck;
    await g.present('a');
    hold = undefined;
    await g.present('b');
    expect(volumes()).toEqual([]);
    await wait(200);
    expect(volumes()).toEqual([VOLUME(40)]);
  });

  it('ett lag som visas medan sänkningen är på väg ger ingen extra order', async () => {
    const g = await start();
    await g.present('host');
    const slow = gate();
    hold = order => (order === VOLUME(40) ? slow.shut : undefined);
    await g.present('a');
    await g.present('b');
    slow.open();
    await wait();
    expect(volumes()).toEqual([VOLUME(40)]);
  });

  it('väntemusiken sänks när den fortsätter eller startas om', async () => {
    const g = await start();
    for (const again of [['host:pause', 'host:resume'], ['host:music']]) {
      fail = noVolume;
      await g.send('host:music', { on: true });
      expect(volume).toBe(80);
      fail = undefined;
      for (const ev of again) await g.send(ev, { on: true });
      expect(volume).toBe(52);
      await g.send('host:music', { on: false });
      expect(volume).toBe(80);
    }
  });
});

describe('sänkningen under följdfrågorna när Spotify krånglar', () => {
  const wrongs = ['y', 'z', 'w'];
  const round = { id: 'r', type: 'questions', title: 'Frågor', items: [{ id: 'l', spotifyUri: 'spotify:track:l', title: 'Titel', artist: 'Artist', year: 1990,
    questions: [{ id: 'q1', text: 'Vem?', answer: 'x', wrongs }, { id: 'q2', text: 'Var?', answer: 'x', wrongs }] }] };
  /** Runda 1 står klar; fyra av fem lag kan svara utan att frågan stängs. */
  const questions = async (times = {}) => {
    const g = await start({ round, ...times });
    for (const id of ['c', 'd', 'e']) srv!.rooms.dispatch(g.code, { type: 'join', teamId: id, name: id, color: id });
    const answers = () => { for (const teamId of ['a', 'b', 'c', 'd']) srv!.rooms.dispatch(g.code, { type: 'submitTexts', teamId, texts: { q2: 'y' }, now: Date.now() }); };
    await g.act({ type: 'startRound' });
    return { ...g, answers };
  };

  it('den sänkta volymen sparas aldrig som den valda', async () => {
    const g = await questions({ volumeTimeoutMs: 100 });
    await g.act({ type: 'play' });
    expect(volume).toBe(48);
    hold = order => (order.startsWith('PUT /volume') ? new Promise(() => {}) : undefined);
    await g.act({ type: 'showAnswer' });
    await wait(100);
    await g.act({ type: 'nextQuestion' });
    g.answers();
    await g.action({ type: 'showAnswer' });
    hold = undefined;
    // Hur lång tid återställningen tar beror på datorns belastning: vänta på den, inte en fast tid.
    await vi.waitFor(() => {
      expect(volume).toBe(80);
      expect(srv!.rooms.get(g.code).musicVolume).toBeUndefined();
    }, { timeout: 3000 });
  });

  it('den valda volymen är sparad tills den är tillbaka, om servern startas om', async () => {
    const g = await questions();
    await g.act({ type: 'play' });
    const slow = gate();
    hold = order => (order === VOLUME(80) ? slow.shut : undefined);
    await g.act({ type: 'showAnswer' });
    expect(srv!.rooms.get(g.code).musicVolume).toBe(80);
    slow.open();
    await wait();
    expect(srv!.rooms.get(g.code).musicVolume).toBeUndefined();
  });

  it('lagens svar skickar inga nya order när Spotify nekar', async () => {
    const g = await questions();
    await g.act({ type: 'play' });
    fail = url => url.includes('/volume');
    await g.act({ type: 'showAnswer' });
    urls = [];
    await g.act({ type: 'nextQuestion' });
    expect(volumes()).toEqual([VOLUME(48)]);
    g.answers();
    await wait();
    expect(volumes()).toEqual([VOLUME(48)]);
  });

  it('en nekad sänkning görs om när låten fortsätter och vid nästa fråga', async () => {
    const g = await questions();
    fail = url => url.includes('/volume');
    await g.act({ type: 'play' });
    expect(volume).toBe(80);
    fail = undefined;
    await g.send('host:pause');
    await g.send('host:resume');
    expect(volume).toBe(48);
    await g.act({ type: 'showAnswer' });
    expect(volume).toBe(80);
    await g.act({ type: 'nextQuestion' });
    expect(volume).toBe(48);
  });

  it('väntemusik som inte kunde sänkas sänks vid nästa fråga', async () => {
    const g = await questions();
    await g.act({ type: 'play' });
    await g.act({ type: 'showAnswer' });
    fail = url => url.includes('/volume');
    await g.send('host:music', { on: true });
    fail = undefined;
    await g.act({ type: 'nextQuestion' });
    expect(volume).toBe(48);
  });

  it('en låt väntar aldrig längre än gränsen, även när flera order fastnar', async () => {
    const g = await questions({ volumeTimeoutMs: 300 });
    hold = order => (order.startsWith('PUT /volume') ? new Promise(() => {}) : undefined);
    void call(g.host, 'host:music', { code: g.code, on: true });
    await wait();
    await g.act({ type: 'play' });
    await wait(330);
    expect(urls.some(u => u.includes('spotify:track:l'))).toBe(true);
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

describe('flera rum på samma Spotify', () => {
  const SONG = 'PUT /play {"uris":["spotify:track:l"],"position_ms":0}';
  const LIST = 'PUT /play {"context_uri":"spotify:playlist:JUL123"}';
  /** Rum som startas från editorn delar editorns Spotify-koppling. */
  async function startShared(times: { introSongMs?: number } = {}) {
    srv = await startServer({ port: 0, dataDir: mkdtempSync(join(tmpdir(), 'julquiz-')), fetchFn, musicDelayMs: 20, ...times });
    const base = `http://127.0.0.1:${srv.port}`;
    let token = '';
    const post = async (url: string, body: unknown) => (await fetch(base + url, {
      method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    })).json() as any;
    token = (await post('/api/editor/setup', { password: 'tomtenisse' })).token;
    await post('/api/editor/spotify', { tokens });
    const rounds = [{ id: 'r', type: 'intro', title: 'Intro', items: [{ id: 'l', spotifyUri: 'spotify:track:l', title: 'Titel', artist: 'Artist', year: 1990 }] }];
    const { id } = await post('/api/quizzes', { quiz: { title: 'T', rounds, backgroundMusic: 'spotify:playlist:JUL123' } });
    return async () => {
      const { code } = await post(`/api/quizzes/${id}/start`, { pin: '4321' });
      const host = ioc(base, { transports: ['websocket'], forceNew: true });
      socks.push(host);
      await call(host, 'host:auth', { code, pin: '4321' });
      srv!.rooms.dispatch(code, { type: 'join', teamId: 'a', name: 'a', color: 'a' });
      return {
        code,
        act: async (action: object) => { expect(await call(host, 'host:action', { code, action })).toEqual({ ok: true }); await wait(); },
        send: async (ev: string, p = {}) => { expect(await call(host, ev, { code, ...p })).toEqual({ ok: true }); await wait(); },
        status: async () => (await call(host, 'host:musicStatus', { code })).music,
      };
    };
  }

  it('ett gammalt rum som står kvar i presentationen börjar inte om introlåten mitt i det nya rummets runda', async () => {
    const room = await startShared({ introSongMs: 300 });
    const old = await room();
    await old.act({ type: 'present', show: 'host' });
    const now = await room();
    await now.act({ type: 'startRound' });
    await now.act({ type: 'play' });
    expect(count(SONG)).toBe(1);
    urls = [];
    await wait(500);
    expect(urls).not.toContain(SIRIUS);
    expect(urls).not.toContain(PAUSE);
    expect(await old.status()).toMatchObject({ state: 'off' });
    expect(await now.status()).toMatchObject({ state: 'playing', what: 'song' });
  });

  it('ett sent svar till det gamla rummet tystar inte det nya rummets låt', async () => {
    const room = await startShared();
    const old = await room();
    const now = await room();
    const late = gate();
    hold = order => (order === SIRIUS ? late.shut : undefined);
    await old.act({ type: 'present', show: 'host' });
    await now.act({ type: 'startRound' });
    await now.act({ type: 'play' });
    urls = [];
    late.open();
    await wait();
    expect(urls).not.toContain(PAUSE);
  });

  it('det nya rummet tar över den valda volymen, så att musiken inte sänks två gånger', async () => {
    const room = await startShared();
    const old = await room();
    await old.send('host:music', { on: true });
    expect(volume).toBe(52);
    const now = await room();
    await now.send('host:music', { on: true });
    expect(count(LIST)).toBeGreaterThan(1);
    expect(volume).toBe(52);
    await now.act({ type: 'startRound' });
    await now.act({ type: 'play' });
    expect(volume).toBe(80);
  });
});
