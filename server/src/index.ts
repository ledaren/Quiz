import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server, type Socket } from 'socket.io';
import {
  HOST_ACTIONS, MAX_TEAMS, POWERUP_KINDS, TEAM_ACTIONS, hostView, publicView, teamView, type PowerupKind,
  type Action, type Ack, type ClientToServer, type GameState, type ServerToClient,
} from '@julquiz/shared';
import { Store } from './store';
import { RoomManager } from './rooms';
import { SpotifyClient } from './spotify';
import { registerEditor, tokensFrom } from './editor';
import { currentItem, playbackFor, youtubeErrorText, type Item } from '@julquiz/shared';
import { join } from 'node:path';

export interface ServerOptions {
  port: number; dataDir: string; clientDist?: string; host?: string; fetchFn?: typeof fetch;
  /** Bakom Flys proxy: antal proxysteg att lita på i X-Forwarded-For (1 på Fly, så att klienten inte kan hitta på sin adress). */
  trustProxy?: number;
  editorPassword?: string;
  /** Så länge servern väntar efter Spela innan den kollar att låten verkligen startade (standard 2500 ms). */
  playCheckMs?: number;
  /** Väntan innan bakgrundsmusiken startar när quizet är slut, efter fanfar och applåd (standard 7000 ms). */
  musicDelayMs?: number;
}
export interface RunningServer { port: number; close(): Promise<void>; rooms: RoomManager; io: Server }

interface SocketData { hostCodes: Set<string>; team?: { code: string; teamId: string } }
type IO = Server<ClientToServer, ServerToClient, {}, SocketData>;
type Sock = Socket<ClientToServer, ServerToClient, {}, SocketData>;

/** Serverns klocka följer med varje vy så att mobilerna kan räkna ner rätt. */
const stamp = <T extends object>(v: T) => ({ ...v, serverNow: Date.now() });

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

/** Bygger en usePowerup från klientens data; kind måste vara känd. */
function powerupAction(teamId: string, a: { kind?: unknown; targetId?: unknown }): Action {
  if (!POWERUP_KINDS.includes(a.kind as PowerupKind)) throw new Error('Okänd power-up');
  return { type: 'usePowerup', teamId, kind: a.kind as PowerupKind, ...(a.targetId !== undefined ? { targetId: String(a.targetId) } : {}) };
}

export async function startServer(opts: ServerOptions & { onAction?: ActionHook }): Promise<RunningServer> {
  const hops = opts.trustProxy ?? 0;
  // Lita bara på de närmaste proxystegen; adressen före dem är klientens.
  const app = Fastify({ trustProxy: hops > 0 ? (_addr: string, hop: number) => hop < hops : false });
  const store = new Store(opts.dataDir);
  const mediaDir = join(opts.dataDir, 'media');
  let io!: IO;

  const broadcast = (code: string, state: GameState) => {
    io.to(`host:${code}`).emit('view', stamp(hostView(state)));
    io.to(`screen:${code}`).emit('view', stamp(publicView(state)));
    for (const t of state.teams) io.to(`team:${code}:${t.id}`).emit('view', stamp(teamView(state, t.id)));
  };
  const editor = registerEditor(app, store, { createRoom: (quiz, pin) => rooms.create(quiz, pin, { sharedSpotify: true }), fetchFn: opts.fetchFn, initialPassword: opts.editorPassword, mediaDir });
  const notifyHost = (code: string, level: 'info' | 'error', text: string) => io.to(`host:${code}`).emit('notice', { level, text });
  // En klient per rum, så att samtidiga anrop delar på samma token-förnyelse.
  const spotifyClients = new Map<string, SpotifyClient>();
  // Rummets egen koppling om den finns, annars den gemensamma från editorn.
  const spotifyFor = (code: string): SpotifyClient | undefined => {
    const rec = rooms.get(code);
    if (!rec.spotify) return rec.sharedSpotify ? editor.spotify() : undefined;
    let c = spotifyClients.get(code);
    if (!c) {
      c = new SpotifyClient(rec.spotify, opts.fetchFn ?? fetch, t => rooms.update(code, r => { r.spotify = t; }));
      spotifyClients.set(code, c);
    }
    return c;
  };
  const deviceFor = (code: string) => {
    const rec = rooms.get(code);
    return rec.deviceId ?? (rec.sharedSpotify ? editor.deviceId() : undefined);
  };
  const clipTimers = new Map<string, NodeJS.Timeout>();
  // Spotify svarar OK även på låtar som inte finns och spelar då ingenting, så servern kollar efteråt.
  const playChecks = new Map<string, NodeJS.Timeout>();
  /** Rum vars senaste kontroll fortfarande gäller (ingen ny låt har startats sedan). */
  const playChecksOk = new Set<string>();
  const checkPlaying = (code: string, sp: SpotifyClient, item: Item) => {
    clearTimeout(playChecks.get(code));
    playChecksOk.add(code);
    playChecks.set(code, setTimeout(async () => {
      playChecks.delete(code);
      try {
        const playing = async () => { const st = await sp.playerState(); return st?.uri === item.spotifyUri || st?.linkedUri === item.spotifyUri; };
        if (await playing()) return;
        // Vissa enheter tar några sekunder på sig att byta låt: fråga en gång till innan quizmastern varnas.
        await new Promise(r => setTimeout(r, opts.playCheckMs ?? 2500));
        if (!playChecksOk.has(code) || await playing()) return;
        notifyHost(code, 'error', `Låten startade inte på Spotify: ${item.artist} – ${item.title}. Kontrollera låten i editorn, eller tryck Spela igen.`);
      } catch (e) {
        notifyHost(code, 'error', errText(e));
      }
    }, opts.playCheckMs ?? 2500));
  };
  // Bakgrundsmusik (quizets spellista) i lobbyn, pausen och efter slutet, på sänkt volym.
  const MUSIC_LEVEL = 0.65;
  const musicTimers = new Map<string, NodeJS.Timeout>();
  /** Rum där spellistan spelar just nu (så att Vart är vi på väg inte börjar om den på varje steg). */
  const playlistOn = new Set<string>();
  /** Startar bakgrundsmusiken. Returnerar false om quizet inte har någon (eller Spotify saknas). */
  const startMusic = async (code: string): Promise<boolean> => {
    clearTimeout(musicTimers.get(code));
    clearTimeout(clipTimers.get(code));
    const rec = rooms.get(code);
    const uri = rec.state.quiz.backgroundMusic;
    const sp = spotifyFor(code);
    if (!uri || !sp) return false;
    try {
      await sp.playContext(uri, deviceFor(code));
      playlistOn.add(code);
      // Sänk bara en gång: är volymen redan sänkt sparas inte den sänkta som "riktig".
      if (rooms.get(code).musicVolume === undefined) {
        const v = await sp.volume().catch(() => undefined);
        if (v !== undefined && v > 0) {
          rooms.update(code, r => { r.musicVolume = v; });
          await sp.setVolume(v * MUSIC_LEVEL, deviceFor(code)).catch(() => {});
        }
      }
    } catch (e) {
      notifyHost(code, 'error', errText(e));
    }
    return true;
  };
  /** Återställer volymen som bakgrundsmusiken sänkte. */
  const restoreVolume = async (code: string, sp: SpotifyClient) => {
    clearTimeout(musicTimers.get(code));
    const v = rooms.get(code).musicVolume;
    if (v === undefined) return;
    rooms.update(code, r => { delete r.musicVolume; });
    await sp.setVolume(v, deviceFor(code)).catch(() => {});
  };

  // Låt + följdfrågor: musiken sänks medan en fråga är öppen, så att lagen kan läsa och prata.
  const DUCK_LEVEL = 0.6;
  const duck = async (code: string, sp: SpotifyClient) => {
    if (rooms.get(code).musicVolume !== undefined) return;
    const v = await sp.volume().catch(() => undefined);
    if (v === undefined || v <= 0 || rooms.get(code).musicVolume !== undefined) return;
    rooms.update(code, r => { r.musicVolume = v; });
    await sp.setVolume(v * DUCK_LEVEL, deviceFor(code)).catch(() => {});
  };
  const questionOpen = (state: GameState) => state.quiz.rounds[state.roundIndex]?.type === 'questions' && state.phase === 'answering' && !state.intermission;

  const LYRICS_LEAD_MS = 3000;
  const onPlay = async (code: string, state: GameState) => {
    clearTimeout(clipTimers.get(code));
    clearTimeout(playChecks.get(code));
    playChecksOk.delete(code);
    const item = currentItem(state);
    const sp = spotifyFor(code);
    if (!item) return;
    // Vart är vi på väg: varje steg har sin egen låt (eller ingen).
    const { uri, startMs: from } = playbackFor(state);
    const round = state.quiz.rounds[state.roundIndex];
    // Fortsätt texten: vid facit börjar musiken strax före pausen, så att alla hör upptakten och sedan rätt rad.
    const lyricsReveal = round?.type === 'lyrics' && state.phase === 'revealed' && item.pauseMs !== undefined;
    const startMs = lyricsReveal ? Math.max(from, item.pauseMs! - LYRICS_LEAD_MS) : from;
    // Gissa filmen och Vart är vi på väg: mysig musik på låg volym medan lagen diskuterar, så att ingen hör grannlaget.
    const filmMusic = round?.type === 'film' && state.phase !== 'revealed';
    const travelMusic = round?.type === 'journey' && state.phase === 'playing';
    // Finalen: musiken spelar medan lagen funderar, och tystnar när svaren stängs.
    const finalMusic = round?.type === 'final' && (state.phase === 'answering' || (state.phase === 'playing' && !state.answersOpened));
    if (!uri) {
      // Resmusiken spelar vidare från steg till steg utan att börja om.
      if (travelMusic && state.quiz.backgroundMusic && playlistOn.has(code)) return;
      if ((filmMusic || travelMusic || finalMusic) && state.quiz.backgroundMusic && await startMusic(code)) return;
      playlistOn.delete(code);
      // Annars tystnad, och låten från förra facit ska tystna.
      sp?.pause().catch(e => notifyHost(code, 'error', errText(e)));
      return;
    }
    if (!sp) return notifyHost(code, 'error', 'Koppla Spotify först för att spela låtar');
    try {
      playlistOn.delete(code);
      await restoreVolume(code, sp);
      await sp.play(uri, startMs, deviceFor(code));
      checkPlaying(code, sp, { ...item, spotifyUri: uri });
      // Första frågan öppnades när låten startade.
      if (questionOpen(state) || filmMusic) await duck(code, sp);
      // Fortsätt texten pausar vid pauseMs; annars ev. klipplängd.
      // Efter facit spelas låten vidare så att alla får höra fortsättningen.
      // Steg-intro: varje steg spelar ett allt längre klipp från samma ställe.
      const stopAfter = state.phase === 'revealed' ? undefined
        : round?.type === 'snippet' ? round.settings.snippetSteps[state.clueStep]
        : item.pauseMs !== undefined ? item.pauseMs - item.startMs : item.clipMs;
      if (stopAfter) {
        const at = { round: state.roundIndex, item: state.itemIndex };
        clipTimers.set(code, setTimeout(() => {
          sp.pause().catch(e => notifyHost(code, 'error', errText(e)));
          // Fortsätt texten: svaren öppnas i samma stund som musiken tystnar (första gången).
          const now = rooms.get(code).state;
          if (round?.type === 'lyrics' && now.phase === 'playing' && !now.answersOpened && now.roundIndex === at.round && now.itemIndex === at.item) {
            try { rooms.dispatch(code, { type: 'openAnswers', now: Date.now() }); } catch (e) { notifyHost(code, 'error', errText(e)); }
          }
        }, stopAfter));
      }
    } catch (e) {
      notifyHost(code, 'error', errText(e));
    }
  };
  const rooms = new RoomManager(store, (code, state, action) => {
    broadcast(code, state);
    if (action?.type === 'play') void onPlay(code, state);
    // Vart är vi på väg: nästa ledtråd byter till stegets låt.
    if (action?.type === 'nextClue') void onPlay(code, state);
    // Fortsätt texten: facit spelar fortsättningen direkt.
    if (action?.type === 'reveal' && state.quiz.rounds[state.roundIndex]?.type === 'lyrics') void onPlay(code, state);
    // Steg-intro: vid facit spelas låten från början, utan stopp (av quizmastern eller när alla har gissat).
    if (state.quiz.rounds[state.roundIndex]?.type === 'snippet' && state.phase === 'revealed' && (action?.type === 'reveal' || action?.type === 'guessClue')) void onPlay(code, state);
    // Finalen: bakgrundsmusiken tystnar när svaren stängs (av tiden eller quizmastern), så att trumvirveln får ta plats.
    if (state.quiz.rounds[state.roundIndex]?.type === 'final' && state.answersOpened && state.phase !== 'answering' && playlistOn.has(code)) {
      const sp = spotifyFor(code);
      playlistOn.delete(code);
      if (sp) void sp.pause().then(() => restoreVolume(code, sp)).catch(e => notifyHost(code, 'error', errText(e)));
    }
    // Gissa filmen: musiken tystnar vid facit.
    if (action?.type === 'reveal' && state.quiz.rounds[state.roundIndex]?.type === 'film') {
      const sp = spotifyFor(code);
      playlistOn.delete(code);
      if (sp) void sp.pause().then(() => restoreVolume(code, sp)).catch(e => notifyHost(code, 'error', errText(e)));
    }
    // Pausen börjar av quizmastern eller av körschemat (Nästa runda med paus före).
    const pauseStarted = action?.type === 'startIntermission' || (action?.type === 'next' && !!state.intermission);
    if (pauseStarted && state.quiz.backgroundMusic) {
      // Pausen får bakgrundsmusik i stället för tystnad.
      void startMusic(code);
    } else if (action?.type === 'buzz' || pauseStarted || action?.type === 'showVideo') {
      playlistOn.delete(code);
      clearTimeout(clipTimers.get(code));
      clearTimeout(musicTimers.get(code));
      spotifyFor(code)?.pause().catch(e => notifyHost(code, 'error', errText(e)));
    }
    if (action?.type === 'next' && state.phase === 'finished' && state.quiz.backgroundMusic) {
      // Fanfaren och applåden först, sedan musik medan alla firar.
      clearTimeout(musicTimers.get(code));
      musicTimers.set(code, setTimeout(() => { void startMusic(code); }, opts.musicDelayMs ?? 7000));
    }
    if (action?.type === 'undo') clearTimeout(musicTimers.get(code));
    if (action?.type === 'endIntermission' && state.quiz.backgroundMusic && state.phase !== 'roundIntro') {
      // Pausen mitt i en runda: musiken tystnar när spelet fortsätter (inför en ny runda får den spela under introt).
      const sp = spotifyFor(code);
      playlistOn.delete(code);
      if (sp) void sp.pause().then(() => restoreVolume(code, sp)).catch(e => notifyHost(code, 'error', errText(e)));
    }
    if (action?.type === 'judgeBuzz' && !action.correct) {
      spotifyFor(code)?.resume(deviceFor(code)).catch(e => notifyHost(code, 'error', errText(e)));
    }
    if (action?.type === 'next') {
      clearTimeout(clipTimers.get(code));
      if (state.phase === 'playing' || state.phase === 'answering') void onPlay(code, state); // nästa låt i rundan startar direkt
    }
    if (state.quiz.rounds[state.roundIndex]?.type === 'questions' && !state.intermission && action && action.type !== 'play' && action.type !== 'next') {
      // Play och next sänker själva efter att låten startat (onPlay).
      const sp = spotifyFor(code);
      if (sp && questionOpen(state)) void duck(code, sp);
      else if (sp && (state.phase === 'playing' || state.phase === 'revealed') && rooms.get(code).musicVolume !== undefined) void restoreVolume(code, sp);
    }
    if (action && opts.onAction) opts.onAction(code, state, action, io);
  });

  if (opts.clientDist && existsSync(opts.clientDist)) {
    await app.register(fastifyStatic, { root: opts.clientDist });
    app.setNotFoundHandler((_req, reply) => reply.sendFile('index.html'));
  }
  app.get('/health', async () => ({ ok: true }));
  // Datorns adress i hemnätverket, så att QR-koden fungerar för mobilerna i dev-läge.
  app.get('/api/lan', async () => {
    const addr = Object.values(networkInterfaces()).flat()
      .find(i => i && i.family === 'IPv4' && !i.internal && !i.address.startsWith('169.254.'));
    return { address: addr?.address ?? null };
  });

  await app.listen({ port: opts.port, host: opts.host ?? '127.0.0.1' });
  io = new Server(app.server, { cors: { origin: true } });

  const requireHost = (s: Sock, code: string) => {
    const c = String(code ?? '').toUpperCase();
    if (!s.data.hostCodes.has(c)) throw new Error('Inte inloggad som quizmaster');
    return c;
  };
  const sendLater = (s: Sock, fn: () => object) => setImmediate(() => s.emit('view', stamp(fn())));

  io.on('connection', (s: Sock) => {
    s.data.hostCodes = new Set();

    s.on('host:create', safe(({ quiz, pin }) => {
      // Startsidan kräver ingen inloggning, så den får inte spara filer på servern.
      if (/"data:image\//.test(JSON.stringify(quiz ?? null))) throw new Error('Quiz med bilder startas från editorn – importera quizet där först');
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
      const a = (['openAnswers', 'undo', 'nextQuestion', 'play', 'next', 'presentTeams'].includes(action.type) ? { type: action.type, now: Date.now() } : action) as Action;
      rooms.dispatch(c, a);
      return {};
    }));

    s.on('host:spotify', safe(({ code, tokens }) => {
      const c = requireHost(s, code);
      const t = tokensFrom(tokens);
      rooms.update(c, r => { r.spotify = t; });
      spotifyClients.delete(c);
      return {};
    }));

    s.on('host:devices', safe(async ({ code }) => {
      const c = requireHost(s, code);
      const sp = spotifyFor(c);
      if (!sp) throw new Error('Koppla Spotify först');
      return { devices: await sp.devices(), deviceId: deviceFor(c) };
    }));

    s.on('host:setDevice', safe(({ code, deviceId }) => {
      const c = requireHost(s, code);
      rooms.update(c, r => { r.deviceId = String(deviceId); });
      return {};
    }));

    s.on('host:pause', safe(async ({ code }) => {
      const c = requireHost(s, code);
      clearTimeout(clipTimers.get(c));
      clearTimeout(musicTimers.get(c));
      playlistOn.delete(c);
      await spotifyFor(c)?.pause();
      return {};
    }));

    // Bakgrundsmusiken: på (spellistan, sänkt volym) eller av (paus och volymen tillbaka).
    s.on('host:music', safe(async ({ code, on }) => {
      const c = requireHost(s, code);
      if (!rooms.get(c).state.quiz.backgroundMusic) throw new Error('Quizet har ingen bakgrundsmusik – lägg till en spellista i editorn');
      const sp = spotifyFor(c);
      if (!sp) throw new Error('Koppla Spotify först');
      if (on) await startMusic(c);
      else {
        clearTimeout(musicTimers.get(c));
        await sp.pause();
        await restoreVolume(c, sp);
      }
      return {};
    }));

    s.on('screen:watch', safe(({ code }) => {
      const c = rooms.get(code).state.code;
      s.join(`screen:${c}`);
      sendLater(s, () => publicView(rooms.get(c).state));
      return {};
    }));

    s.on('screen:videoEnded', safe(({ code, videoId, error }) => {
      const c = rooms.get(code).state.code;
      const id = Number(videoId);
      if (!Number.isInteger(id) || rooms.get(c).state.video?.id !== id) return {};
      if (error !== undefined) {
        const item = currentItem(rooms.get(c).state);
        notifyHost(c, 'error', `${item ? `${item.artist} – ${item.title}: ` : ''}${youtubeErrorText(Number(error) || undefined)}`);
      }
      rooms.dispatch(c, { type: 'closeVideo', videoId: id });
      return {};
    }));

    // Gå med-sidan: quizets namn och lagen som redan är med, så att tagna färger kan visas innan man går med.
    s.on('room:peek', safe(({ code }) => {
      const st = rooms.get(code).state;
      return { title: st.quiz.title, teams: st.teams.map(t => ({ name: t.name, color: t.color, ...(t.mascot ? { mascot: t.mascot } : {}) })), full: st.teams.length >= MAX_TEAMS };
    }));

    s.on('team:join', safe(({ code, name, color, token, mascot, motto }) => {
      const c = rooms.get(code).state.code;
      const res = rooms.joinTeam(c, name, color, token, mascot, motto);
      if (s.data.team) s.leave(`team:${s.data.team.code}:${s.data.team.teamId}`);
      s.data.team = { code: c, teamId: res.teamId };
      s.join(`team:${c}:${res.teamId}`);
      return res;
    }));

    s.on('team:action', safe(({ code, token, action }) => {
      const c = rooms.get(code).state.code;
      const teamId = rooms.teamForToken(c, token);
      if (!teamId) throw new Error('Okänt lag – gå med igen');
      if (!action || !TEAM_ACTIONS.includes(action.type as any)) throw new Error('Okänd action');
      const now = Date.now();
      const a = action as any;
      const full: Action =
        a.type === 'buzz' ? { type: 'buzz', teamId, now }
        : a.type === 'submitYear' ? { type: 'submitYear', teamId, year: Number(a.year), now }
        : a.type === 'submitTexts' ? { type: 'submitTexts', teamId, texts: Object(a.texts), now, ...(a.done === true ? { done: true } : {}) }
        : a.type === 'place' ? { type: 'place', teamId, slot: Number(a.slot), now }
        : a.type === 'usePowerup' ? powerupAction(teamId, a)
        : a.type === 'placeWager' ? { type: 'placeWager', teamId, amount: Number(a.amount) }
        : a.type === 'grinchSteal' ? { type: 'grinchSteal', teamId, targetId: String(a.targetId ?? '') }
        : a.type === 'sackChoice' ? { type: 'sackChoice', teamId, stay: a.stay === true }
        : { type: 'guessClue', teamId, text: String(a.text ?? '') };
      rooms.dispatch(c, full);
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
      clipTimers.forEach(t => clearTimeout(t));
      playChecks.forEach(t => clearTimeout(t));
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
  startServer({
    port, dataDir, clientDist, host: process.env.HOST ?? '0.0.0.0',
    trustProxy: process.env.FLY_APP_NAME ? 1 : undefined, editorPassword: process.env.EDITOR_PASSWORD || undefined,
  }).then(s =>
    console.log(`Julquiz-servern kör på http://localhost:${s.port}`));
}
