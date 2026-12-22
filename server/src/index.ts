import Fastify from 'fastify';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server, type Socket } from 'socket.io';
import {
  HOST_ACTIONS, PRESENT_SKIP_MS, SERVER_CLOCK, MAX_TEAMS, POWERUP_KINDS, TEAM_ACTIONS, hostView, publicView, teamView, type PowerupKind,
  type Action, type Ack, type ClientToServer, type GameState, type HostMusic, type ServerToClient, type SoundCheck,
} from '@julquiz/shared';
import { Store } from './store';
import { RoomManager } from './rooms';
import { PinGuard } from './pinGuard';
import { SpotifyClient } from './spotify';
import { TrackDeck } from './trackDeck';
import { registerEditor, tokensFrom } from './editor';
import { currentItem, playbackFor, playlistUri, youtubeErrorText, type Item } from '@julquiz/shared';
import { join } from 'node:path';

export interface ServerOptions {
  port: number; dataDir: string; clientDist?: string; host?: string; fetchFn?: typeof fetch;
  /** Bakom Flys proxy: antal proxysteg att lita på i X-Forwarded-For (1 på Fly, så att klienten inte kan hitta på sin adress). */
  trustProxy?: number;
  editorPassword?: string;
  /** Så länge servern väntar efter Spela innan den kollar att låten verkligen startade (standard 2500 ms). */
  playCheckMs?: number;
  /** Ljudkollen: väntan mellan TV:ns effekt och låten på högtalaren, så att de hörs var för sig (standard 2500 ms). */
  soundcheckGapMs?: number;
  /** Väntan innan bakgrundsmusiken startar när quizet är slut, efter fanfar och applåd (standard 7000 ms). */
  musicDelayMs?: number;
  /** Rader till serverns fönster om vad väntemusiken gör (standard tyst). */
  log?: (line: string) => void;
  /** vinnarlåtens längd (tester kortar den) */
  winnerSongMs?: number;
  /** introlåtens längd (tester kortar den) */
  introSongMs?: number;
  /** Så ofta servern frågar Spotify var i introlåten den är (för tester). */
  introSyncMs?: number;
  /** Så länge en volymorder får hänga, och så länge en låt väntar på volymen (standard 3000 ms). */
  volumeTimeoutMs?: number;
  /** Backa Spela/Nästa låt en gång när musiken inte startar (standard på; tester av spelflödet utan Spotify stänger av det). */
  backOnSilence?: boolean;
  /** Så länge en mobil får vara borta innan laget räknas som frånkopplat (standard 10 000 ms). */
  disconnectGraceMs?: number;
}
export interface RunningServer { port: number; close(): Promise<void>; rooms: RoomManager; io: Server }

interface SocketData { hostCodes: Set<string>; team?: { code: string; teamId: string } }
type IO = Server<ClientToServer, ServerToClient, {}, SocketData>;
type Sock = Socket<ClientToServer, ServerToClient, {}, SocketData>;

/** Serverns klocka följer med varje vy så att mobilerna kan räkna ner rätt. */
const stamp = <T extends object>(v: T) => ({ ...v, serverNow: Date.now() });

const errText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Ljudkollen: så länge TV:n får på sig att svara, hur länge låten väntar efter TV:ns effekt och hur länge den spelar. */
const SOUNDCHECK_TV_MS = 2000;
const SOUNDCHECK_GAP_MS = 2500;
const SOUNDCHECK_PLAY_MS = 5000;
/** Låten när vinnaren visas. Speltiden är 2:59; strax före slutet tar bakgrundsmusiken över. */
const WINNER_SONG = { uri: 'spotify:track:7ccI9cStQbQdystvc6TvxD', artist: 'Queen', title: 'We Are the Champions', label: 'Queen – We Are the Champions', ms: 178_000 };
/**
 * Låten under lagpresentationen. Den börjar om tills runda 1 startar. drop: då smäller hela bandet på och quizmastern
 * kör in. Avlyssnad: Spotify visar 0:29 när det smäller. TV:n laddar upp från låtens början dit (buildUp i shared).
 */
const INTRO_SONG = { uri: 'spotify:track:7cElPn4sE6NmVvkA4R67TP', artist: 'The Alan Parsons Project', title: 'Sirius', label: 'The Alan Parsons Project – Sirius', ms: 106_945, drop: 29_400 };
/** Utan musik blir uppladdningen kortare: TV:n slår trumvirveln och räknar ned. */
const SILENT_ENTRANCE_MS = 10_000;

/** Quizets första låt (även ett resmåls steg), för ljudkollen. */
function firstSong(quiz: GameState['quiz']): { uri: string; startMs: number; label: string } | undefined {
  for (const r of quiz.rounds) {
    for (const it of r.items) {
      if (it.spotifyUri) return { uri: it.spotifyUri, startMs: it.startMs ?? 0, label: it.artist ? `${it.artist} – ${it.title}` : it.title };
      const st = it.steps?.find(x => x.spotifyUri);
      if (st?.spotifyUri) return { uri: st.spotifyUri, startMs: st.startMs ?? 0, label: st.song ?? it.title };
    }
  }
  return undefined;
}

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
    sendMusic(code, state);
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
  /** Det som servern senast startade. `held`: quizmastern pausade själv, så nästa ledtråd startar det inte igen. */
  interface Sound { what: 'song' | 'playlist'; state: 'playing' | 'paused' | 'ended'; label?: string; held?: boolean }
  const sounds = new Map<string, Sound>();
  /** Musikläget går bara till quizmastern: låtens titel är facit. */
  const musicStatus = (code: string, state: GameState): HostMusic => {
    const s = sounds.get(code);
    return {
      spotify: !!spotifyFor(code), playlist: !!state.quiz.backgroundMusic,
      // Efter facit får ett klipp som tagit slut spela vidare; före facit hade det avslöjat svaret.
      state: !s ? 'off' : s.state === 'ended' && state.phase === 'revealed' ? 'paused' : s.state,
      ...(s ? { what: s.what } : {}), ...(s?.label ? { label: s.label } : {}),
    };
  };
  const sendMusic = (code: string, state: GameState) => { io.to(`host:${code}`).emit('music', musicStatus(code, state)); };
  const setSound = (code: string, sound: Sound | undefined) => {
    if (sound?.state === 'playing') takeOver(code);
    if (sound) sounds.set(code, sound); else sounds.delete(code);
    sendMusic(code, rooms.get(code).state);
  };
  /** Räknas upp vid varje ny musikorder, så att ett långsamt svar från Spotify inte skriver över en senare order. */
  const orders = new Map<string, number>();
  const newOrder = (code: string) => { const n = (orders.get(code) ?? 0) + 1; orders.set(code, n); return () => orders.get(code) === n; };

  const clipTimers = new Map<string, NodeJS.Timeout>();
  /** Klippet som spelas: när det ska stoppas, och hur mycket som är kvar när det är pausat (eller inte har hunnit starta). */
  const clips = new Map<string, { stop: () => void; endsAt: number; left?: number }>();
  const startClip = (code: string, ms: number, stop: () => void) => {
    clearTimeout(clipTimers.get(code));
    const clip: { stop: () => void; endsAt: number; left?: number } = { stop, endsAt: Date.now() + ms };
    clips.set(code, clip);
    clipTimers.set(code, setTimeout(() => {
      clip.left = 0;
      const s = sounds.get(code);
      if (s) setSound(code, { ...s, state: 'ended' });
      stop();
    }, ms));
  };
  const disconnectTimers = new Map<string, NodeJS.Timeout>();
  // Spotify svarar OK även på låtar som inte finns och spelar då ingenting, så servern kollar efteråt.
  const playChecks = new Map<string, NodeJS.Timeout>();
  /** Rum vars senaste kontroll fortfarande gäller (ingen ny låt har startats sedan). */
  const playChecksOk = new Set<string>();
  const checkPlaying = (code: string, sp: SpotifyClient, item: Pick<Item, 'spotifyUri' | 'artist' | 'title'>, hint = 'Kontrollera låten i editorn, eller tryck Spela igen.') => {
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
        notifyHost(code, 'error', `Låten startade inte på Spotify: ${item.artist} – ${item.title}. ${hint}`);
      } catch (e) {
        notifyHost(code, 'error', errText(e));
      }
    }, opts.playCheckMs ?? 2500));
  };
  // Bakgrundsmusik (quizets spellista) i lobbyn, pausen och efter slutet, på sänkt volym.
  const MUSIC_LEVEL = 0.65;
  const musicTimers = new Map<string, NodeJS.Timeout>();
  // Listans låtar per rum, så att väntemusiken inte börjar med samma låt varje gång. Läses en gång per lista.
  const decks = new Map<string, { uri: string; deck: Promise<TrackDeck> }>();
  const nextTrack = async (code: string, sp: SpotifyClient, uri: string): Promise<string | undefined> => {
    let known = decks.get(code);
    if (known?.uri !== uri) {
      const id = uri.split(':').pop()!;
      known = { uri, deck: sp.playlistTracks(id).then(t => new TrackDeck(t.map(x => x.spotifyUri)), e => { opts.log?.(`Väntemusiken: listan går inte att läsa (${errText(e)}), börjar på en slumpad plats`); decks.delete(code); return new TrackDeck([]); }) };
      decks.set(code, known);
    }
    // En lista som är seg att läsa får inte hålla tyst i rummet: då används den nästa gång.
    const { deck } = known;
    return (await within(() => deck).catch(() => undefined))?.next();
  };
  /**
   * Listor som inte går att läsa (Spotifys egna, eller någon annans): servern vet inte vilka låtar som finns, men kan
   * börja på en ny plats varje gång. Delas av alla rum, så att nästa spelomgång inte börjar om. Spotifys egna listor
   * har minst 50 låtar; är listan kortare provas en plats bland de första.
   */
  const BLIND_PLACES = 50;
  const BLIND_FIRST = 10;
  const places = new Map<string, TrackDeck>();
  const playBlind = async (code: string, sp: SpotifyClient, uri: string, current: () => boolean): Promise<void> => {
    if (!places.has(uri)) places.set(uri, new TrackDeck(Array.from({ length: BLIND_PLACES }, (_, i) => String(i))));
    for (const place of [Number(places.get(uri)!.next()), Math.floor(Math.random() * BLIND_FIRST)]) {
      try {
        await sp.playContext(uri, deviceFor(code), place);
      } catch (e) {
        opts.log?.(`Väntemusiken: plats ${place + 1} gick inte att spela (${errText(e)})`);
        if (!current()) return;
        continue;
      }
      if (!current()) return;
      // Spotify kan svara OK och ändå vara tyst. Då startas listan som den är.
      playChecks.set(code, setTimeout(async () => {
        playChecks.delete(code);
        const st = await sp.playerState().catch(() => undefined);
        if (!current() || closing || st === undefined) return;
        opts.log?.(`Väntemusiken: plats ${place + 1}, ${st?.isPlaying ? `spelar ${st.uri}` : 'men det är tyst, startar listan från början'}`);
        if (!st?.isPlaying) await sp.playContext(uri, deviceFor(code)).catch(e => notifyHost(code, 'error', errText(e)));
      }, opts.playCheckMs ?? 2500));
      return;
    }
    await sp.playContext(uri, deviceFor(code));
  };
  /** Startar bakgrundsmusiken. Returnerar false om quizet inte har någon (eller Spotify saknas). */
  const startMusic = async (code: string): Promise<boolean> => {
    const uri = rooms.get(code).state.quiz.backgroundMusic;
    const sp = spotifyFor(code);
    if (!uri || !sp) return false;
    const current = newOrder(code);
    clearSound(code);
    setSound(code, { what: 'playlist', state: 'playing' });
    try {
      const track = await nextTrack(code, sp, uri);
      if (!current()) return true;
      // Går just den låten inte att spela (borttagen eller spärrad) startas listan som den är.
      if (track) await sp.playContext(uri, deviceFor(code), track).catch(() => (current() ? sp.playContext(uri, deviceFor(code)) : undefined));
      else await playBlind(code, sp, uri, current);
      if (!current()) return true;
      await lower(code, sp, MUSIC_LEVEL, current);
    } catch (e) {
      if (current()) setSound(code, undefined);
      notifyHost(code, 'error', errText(e));
    }
    return true;
  };
  /** Glömmer klippet, väntande starter och låtkontrollen från det som spelade förut. */
  const clearSound = (code: string) => {
    clearTimeout(musicTimers.get(code));
    clearTimeout(clipTimers.get(code));
    clips.delete(code);
    clearTimeout(playChecks.get(code));
    playChecksOk.delete(code);
  };
  /**
   * Rummet börjar spela. Rum från editorn delar på en Spotify, så det som andra rum hade i gång där är slut:
   * annars börjar ett gammalt rums introlåt om mitt i det här rummets runda, eller så pausar dess klipp musiken.
   */
  const takeOver = (code: string) => {
    const sp = spotifyFor(code);
    if (!sp) return;
    for (const other of new Set([...sounds.keys(), ...musicTimers.keys()])) {
      if (other === code || spotifyFor(other) !== sp) continue;
      newOrder(other);
      clearSound(other);
      if (sounds.has(other)) setSound(other, undefined);
      // Den valda volymen följer med, annars tas den sänkta för den valda och sänks en gång till.
      const chosen = rooms.get(other).musicVolume;
      if (chosen === undefined) continue;
      rooms.update(other, r => { delete r.musicVolume; });
      rooms.update(code, r => { r.musicVolume ??= chosen; });
    }
  };
  /** Något rum spelar på den här kopplingen, så den får inte pausas av en gammal order. */
  const inUse = (sp: SpotifyClient): boolean => [...sounds].some(([c, s]) => s.state === 'playing' && spotifyFor(c) === sp);
  /** Ger upp ett anrop till Spotify som inte svarar i tid, så att något som fastnar inte stoppar nästa låt. */
  const within = <T>(run: (signal: AbortSignal) => Promise<T>): Promise<T> => {
    const signal = AbortSignal.timeout(opts.volumeTimeoutMs ?? 3000);
    const late = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
    return Promise.race([run(signal), late]);
  };
  /**
   * Volymen ett rum ska ha: `level` av den valda, där 1 är den valda själv. Den valda ligger i `musicVolume` från det
   * att den sänks tills en order tillbaka har lyckats. Den läses från Spotify bara när den inte finns där, så en sänkt
   * volym kan aldrig sparas som den valda. `sent`: sänkningen är skickad och görs inte om, utom vid nästa steg om den
   * misslyckades (`failed`).
   */
  interface VolumeWant { sp: SpotifyClient; level: number; current: () => boolean; sent?: boolean; failed?: boolean }
  const volumeWants = new Map<string, VolumeWant>();
  const volumeWorkers = new Map<string, Promise<void>>();
  /** Skickar en order i taget tills Spotify har fått det som önskades sist; önskemål däremellan hoppas över. */
  const followVolume = async (code: string): Promise<void> => {
    const send = (sp: SpotifyClient, percent: number) => within(signal => sp.setVolume(percent, deviceFor(code), signal)).then(() => true, () => false);
    try {
      let done: VolumeWant | undefined;
      for (let want = volumeWants.get(code)!; want !== done && !closing; want = volumeWants.get(code)!) {
        const chosen = rooms.get(code).musicVolume;
        if (want.level === 1) {
          done = want;
          const back = chosen !== undefined && await send(want.sp, chosen);
          if (back && !closing && volumeWants.get(code)!.level === 1) rooms.update(code, r => { delete r.musicVolume; });
          continue;
        }
        const v = chosen ?? await within(() => want.sp.volume()).catch(() => undefined);
        if (closing || volumeWants.get(code) !== want) continue;
        if (v === undefined || v <= 0 || !want.current()) {
          volumeWants.set(code, { ...want, level: 1 });
          continue;
        }
        done = want;
        want.sent = true;
        if (chosen === undefined) rooms.update(code, r => { r.musicVolume = v; });
        want.failed = !await send(want.sp, v * want.level);
      }
    } finally {
      volumeWorkers.delete(code);
    }
  };
  const wantVolume = (code: string, want: VolumeWant): Promise<void> => {
    volumeWants.set(code, want);
    let worker = volumeWorkers.get(code);
    if (!worker) {
      worker = Promise.resolve().then(() => followVolume(code));
      volumeWorkers.set(code, worker);
    }
    return worker;
  };
  /** Sänker volymen. Är den redan sänkt händer inget. `retry`: ett nytt steg, som gör om en sänkning som misslyckades. */
  const lower = async (code: string, sp: SpotifyClient, level: number, current: () => boolean = () => true, retry = true) => {
    const want = volumeWants.get(code);
    // Utan önskemål har servern startat om: finns den valda volymen sparad är musiken redan sänkt.
    if (want ? want.sent : rooms.get(code).musicVolume !== undefined) {
      if (!want || !retry) return;
      // Är sänkningen på väg syns det först efteråt om den kom fram.
      await volumeWorkers.get(code);
      if (!want.failed || volumeWants.get(code) !== want || closing || !current()) return;
    }
    await wantVolume(code, { sp, level, current });
  };
  /** Pausar så att musiken kan fortsätta där den stannade. Ett klipp kommer ihåg hur mycket som är kvar. */
  const pauseSound = async (code: string, held = false) => {
    newOrder(code);
    clearTimeout(clipTimers.get(code));
    clearTimeout(musicTimers.get(code));
    const clip = clips.get(code);
    if (clip) clip.left ??= Math.max(0, clip.endsAt - Date.now());
    const s = sounds.get(code);
    if (s && s.state !== 'ended') setSound(code, { ...s, state: clip?.left === 0 ? 'ended' : 'paused', held: held || s.held });
    await spotifyFor(code)?.pause();
  };
  /** Fortsätter där musiken pausades. Ett klipp med stopptid spelar bara det som är kvar. */
  const resumeSound = async (code: string) => {
    const s = sounds.get(code);
    const sp = spotifyFor(code);
    if (!sp) throw new Error('Koppla Spotify först');
    if (!s) throw new Error('Det finns ingen pausad musik att fortsätta');
    if (s.state === 'playing') return;
    const clip = clips.get(code);
    if (clip?.left === 0) {
      if (rooms.get(code).state.phase !== 'revealed') throw new Error('Klippet är slut – tryck Spela igen för att höra det en gång till');
      clips.delete(code);
    }
    const current = newOrder(code);
    setSound(code, { ...s, state: 'playing', held: false });
    try {
      await sp.resume(deviceFor(code));
    } catch (e) {
      if (current()) setSound(code, s);
      throw e;
    }
    if (!current()) return;
    if (clip?.left) startClip(code, clip.left, clip.stop);
    if (s.what === 'playlist') await lower(code, sp, MUSIC_LEVEL, current);
    // Steget kan ha bytts medan introlåten var pausad.
    if (introOn(code)) await introLevel(code, current);
    else if (s.what === 'song' && questionOpen(rooms.get(code).state)) await duck(code, sp);
  };
  /** Tystnad: inget finns kvar att fortsätta, och volymen är tillbaka. */
  const stopSound = async (code: string) => {
    newOrder(code);
    clearSound(code);
    setSound(code, undefined);
    const sp = spotifyFor(code);
    if (!sp) return;
    try {
      await sp.pause();
    } finally {
      // Hann väntemusiken starta under tiden ska den ligga kvar på sin låga volym.
      if (sounds.get(code)?.what !== 'playlist') await restoreVolume(code, sp);
    }
  };
  /** Återställer volymen som bakgrundsmusiken sänkte. Misslyckas det görs det om vid nästa försök. */
  const restoreVolume = async (code: string, sp: SpotifyClient) => {
    const want: VolumeWant = { sp, level: 1, current: () => true };
    // Inget är sänkt, men en sänkning som just läser av volymen ska inte bli av.
    if (rooms.get(code).musicVolume === undefined) { volumeWants.set(code, want); return; }
    // Nästa låt väntar på volymen, men bara en stund.
    await within(() => wantVolume(code, want)).catch(() => {});
  };

  // Låt + följdfrågor: musiken sänks medan en fråga är öppen, så att lagen kan läsa och prata.
  const DUCK_LEVEL = 0.6;
  const duck = (code: string, sp: SpotifyClient, retry = true) => lower(code, sp, DUCK_LEVEL, undefined, retry);
  const questionOpen = (state: GameState) => state.quiz.rounds[state.roundIndex]?.type === 'questions' && state.phase === 'answering' && !state.intermission;

  const LYRICS_LEAD_MS = 3000;
  /** Låtar (rum, runda, låt, steg) som redan har backats en gång för att musiken inte startade. */
  const silentRetries = new Set<string>();
  /** Rummets fas före senaste ändringen (för att skilja Spela första låten från Spela igen). */
  const phaseBefore = new Map<string, GameState['phase']>();
  const phaseNow = new Map<string, GameState['phase']>();
  /** Lagpresentationens steg efter senaste ändringen, så att ett dubbeltryck inte startar om introlåten. */
  const shownNow = new Map<string, string | undefined>();
  /**
   * Musiken startade inte på ett steg som startar en låt: backa steget, så att lagen inte svarar i tystnad.
   * Bara om inget annat har hänt sedan, och bara en gång per låt: trycker quizmastern igen körs den utan musik.
   */
  const playFailed = (code: string, state: GameState, action: Action | undefined, reason: string, perRoom = false) => {
    // Okopplad Spotify är ett inställningsfel: en varning per rum räcker, sedan körs quizet utan musik.
    const key = perRoom ? code : `${code}:${state.roundIndex}:${state.itemIndex}:${state.clueStep}`;
    if (opts.backOnSilence === false) return notifyHost(code, 'error', reason);
    // "Spela igen" mitt i en låt är inget steg att backa, bara Spela första låten (från rundintrot), Nästa låt och Nästa ledtråd.
    const fromIntro = action?.type !== 'play' || phaseBefore.get(code) === 'roundIntro';
    const stepped = action && (action.type === 'play' || action.type === 'next' || action.type === 'nextClue') && state.undoOf === action.type && fromIntro;
    if (!stepped || rooms.get(code).state !== state || silentRetries.has(key)) {
      return notifyHost(code, 'error', reason);
    }
    silentRetries.add(key);
    try {
      rooms.dispatch(code, { type: 'undo', now: Date.now() });
      notifyHost(code, 'error', `${reason} – spelet backade, inget har hänt. Rätta och tryck igen (trycker du igen utan att rätta körs låten utan musik).`);
    } catch {
      notifyHost(code, 'error', reason);
    }
  };
  /**
   * Vinnarens låt, från början och på den riktiga volymen. Bakgrundsmusiken tar vid när låten är slut,
   * eller efter en stund om låten inte gick att spela. Avslutningen fortsätter som vanligt i båda fallen.
   */
  const playWinnerSong = async (code: string) => {
    const fail = (e: unknown) => notifyHost(code, 'error', errText(e));
    const musicLater = () => {
      clearTimeout(musicTimers.get(code));
      musicTimers.set(code, setTimeout(() => { void startMusic(code); }, opts.musicDelayMs ?? 7000));
    };
    const sp = spotifyFor(code);
    if (!sp) return notifyHost(code, 'error', 'Spotify är inte kopplat, så vinnarlåten spelas inte. Allt annat fungerar.');
    const current = newOrder(code);
    clearSound(code);
    const ms = opts.winnerSongMs ?? WINNER_SONG.ms;
    const stop = () => { (async () => { if (!await startMusic(code)) await stopSound(code); })().catch(fail); };
    clips.set(code, { stop, endsAt: 0, left: ms });
    setSound(code, { what: 'song', state: 'playing', label: WINNER_SONG.label });
    try {
      await restoreVolume(code, sp);
      if (!current()) return;
      await sp.play(WINNER_SONG.uri, 0, deviceFor(code));
    } catch (e) {
      if (!current()) return;
      clips.delete(code);
      setSound(code, undefined);
      notifyHost(code, 'error', `Vinnarlåten startade inte: ${errText(e)}`);
      return musicLater();
    }
    if (!current()) { if (!inUse(sp)) sp.pause().catch(fail); return; }
    checkPlaying(code, sp, { spotifyUri: WINNER_SONG.uri, artist: WINNER_SONG.artist, title: WINNER_SONG.title }, 'Starta den i Spotify, eller kör vidare utan.');
    startClip(code, ms, stop);
  };

  // Introlåten: vald volym vid entrén och uppställningen, sänkt medan quizmastern presenterar ett lag.
  const INTRO_LEVEL = 0.5;
  const introOn = (code: string): boolean => sounds.get(code)?.label === INTRO_SONG.label;
  const introPlaying = (code: string): boolean => introOn(code) && sounds.get(code)?.state === 'playing';
  /** Ger introlåten volymen som hör till steget som visas nu. */
  const introLevel = async (code: string, current: () => boolean = () => true): Promise<void> => {
    const sp = spotifyFor(code);
    if (!sp) return;
    const teamShown = () => {
      const show = rooms.get(code).state.present?.show;
      return introPlaying(code) && show !== undefined && show !== 'host' && show !== 'lineup';
    };
    // Steget kan bytas medan Spotify läser av volymen, så det kollas en gång till innan den sänks.
    if (teamShown()) await lower(code, sp, INTRO_LEVEL, () => current() && teamShown());
    else await restoreVolume(code, sp);
  };
  /** Säger till TV:n när quizmastern ska köra in. */
  const setDrop = (code: string, dropAt: number, drums = false) => {
    if (!closing && rooms.get(code).state.present) rooms.dispatch(code, { type: 'presentDrop', dropAt: Math.round(dropAt), now: Date.now(), drums });
  };
  /** Rättar droppet efter var låten verkligen är: Spotify kan ta någon sekund på sig att komma igång. En andra avläsning tar det sista felet. */
  const syncDrop = async (code: string, sp: SpotifyClient, current: () => boolean): Promise<void> => {
    const every = opts.introSyncMs ?? 1200;
    for (let tries = 0, synced = 0; tries < 6 && synced < 2; tries++) {
      await new Promise(r => setTimeout(r, synced ? every * 7 : every));
      if (closing || !current()) return;
      const asked = Date.now();
      const st = await sp.playerState();
      if (closing || !current()) return;
      if (!st?.isPlaying || (st.uri !== INTRO_SONG.uri && st.linkedUri !== INTRO_SONG.uri)) continue;
      const left = INTRO_SONG.drop - st.progressMs;
      if (left > 0) setDrop(code, (asked + Date.now()) / 2 + left);
      synced++;
    }
  };
  /** Introlåten börjar om från början när den tar slut, på den volym den har. */
  const introAgain = (code: string) => () => {
    if (!closing && introOn(code) && rooms.get(code).state.present) playIntroSong(code, true).catch(e => notifyHost(code, 'error', errText(e)));
  };
  /** Quizmastern hoppade till smällen: låten hoppar med, om den spelar. */
  const skipIntroSong = async (code: string): Promise<void> => {
    const sp = spotifyFor(code);
    if (!sp || !introPlaying(code)) return;
    const current = newOrder(code);
    const from = INTRO_SONG.drop - PRESENT_SKIP_MS;
    await sp.play(INTRO_SONG.uri, from, deviceFor(code));
    if (!current()) { if (!inUse(sp)) await sp.pause(); return; }
    startClip(code, opts.introSongMs ?? INTRO_SONG.ms - from, introAgain(code));
    setDrop(code, Date.now() + PRESENT_SKIP_MS);
  };
  /** Introlåten. `again`: den tog slut och börjar om, utan ny entré. */
  const playIntroSong = async (code: string, again = false): Promise<void> => {
    const fail = (e: unknown) => notifyHost(code, 'error', errText(e));
    const sp = spotifyFor(code);
    if (!sp) {
      setDrop(code, Date.now() + SILENT_ENTRANCE_MS, true);
      notifyHost(code, 'error', 'Spotify är inte kopplat, så introlåten spelas inte. Allt annat fungerar.');
      return;
    }
    const current = newOrder(code);
    clearSound(code);
    const ms = opts.introSongMs ?? INTRO_SONG.ms;
    const stop = introAgain(code);
    clips.set(code, { stop, endsAt: 0, left: ms });
    setSound(code, { what: 'song', state: 'playing', label: INTRO_SONG.label });
    try {
      if (!again) await restoreVolume(code, sp);
      if (!current()) return;
      await sp.play(INTRO_SONG.uri, 0, deviceFor(code));
    } catch (e) {
      if (!current()) return;
      setDrop(code, Date.now() + SILENT_ENTRANCE_MS, true);
      clips.delete(code);
      setSound(code, undefined);
      notifyHost(code, 'error', `Introlåten startade inte: ${errText(e)}`);
      return restoreVolume(code, sp);
    }
    if (!current()) { if (!inUse(sp)) sp.pause().catch(fail); return; }
    checkPlaying(code, sp, { spotifyUri: INTRO_SONG.uri, artist: INTRO_SONG.artist, title: INTRO_SONG.title }, 'Starta den i Spotify, eller kör vidare utan.');
    startClip(code, ms, stop);
    if (!again) {
      setDrop(code, Date.now() + INTRO_SONG.drop);
      syncDrop(code, sp, current).catch(() => { /* den första tiden gäller */ });
    }
    // Steget kan ha bytts medan låten startade.
    await introLevel(code, current);
  };
  const onPlay = async (code: string, state: GameState, action?: Action) => {
    const fail = (e: unknown) => notifyHost(code, 'error', errText(e));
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
    // Tomtesäcken: musiken spelar genom hela rundan, medan lagen svarar och väljer.
    const sackMusic = round?.type === 'sack';
    if (!uri) {
      // Väntemusiken spelar vidare från steg till steg utan att börja om, och förblir tyst om quizmastern har pausat den.
      const now = sounds.get(code);
      if (now?.what === 'playlist' && (now.state === 'playing' || now.held)) return;
      if ((filmMusic || travelMusic || finalMusic || sackMusic) && await startMusic(code)) return;
      // Annars tystnad, och låten från förra facit ska tystna.
      stopSound(code).catch(fail);
      return;
    }
    if (!sp) return playFailed(code, state, action, 'Koppla Spotify först för att spela låtar', true);
    const current = newOrder(code);
    clearSound(code);
    // Efter facit spelas låten vidare så att alla får höra fortsättningen.
    // Steg-intro: varje steg spelar ett allt längre klipp från samma ställe.
    // Fortsätt texten pausar vid pauseMs; annars ev. klipplängd.
    const stopAfter = state.phase === 'revealed' ? undefined
      : round?.type === 'snippet' ? round.settings.snippetSteps[state.clueStep]
      : item.pauseMs !== undefined ? item.pauseMs - item.startMs : item.clipMs;
    const stop = () => {
      sp.pause().catch(fail);
      // Fortsätt texten: svaren öppnas i samma stund som musiken tystnar (första gången).
      const now = rooms.get(code).state;
      if (round?.type === 'lyrics' && now.phase === 'playing' && !now.answersOpened && now.roundIndex === state.roundIndex && now.itemIndex === state.itemIndex) {
        try { rooms.dispatch(code, { type: 'openAnswers', now: Date.now() }); } catch (e) { fail(e); }
      }
    };
    // Klippet finns redan innan Spotify har svarat: pausar quizmastern under tiden är hela klippet kvar.
    if (stopAfter) clips.set(code, { stop, endsAt: 0, left: stopAfter });
    const label = round?.type === 'journey' ? item.steps?.[state.clueStep]?.song : [item.artist, item.title].filter(Boolean).join(' – ');
    setSound(code, { what: 'song', state: 'playing', ...(label ? { label } : {}) });
    try {
      await restoreVolume(code, sp);
      if (!current()) return;
      try {
        await sp.play(uri, startMs, deviceFor(code));
      } catch (e) {
        if (current()) { clips.delete(code); setSound(code, undefined); }
        return playFailed(code, state, action, `Musiken startade inte: ${errText(e)}`);
      }
      // Pausad eller stoppad medan Spotify startade låten: se till att det blev tyst.
      if (!current()) { if (!inUse(sp)) sp.pause().catch(fail); return; }
      checkPlaying(code, sp, { ...item, spotifyUri: uri });
      if (stopAfter) startClip(code, stopAfter, stop);
      // Första frågan öppnades när låten startade.
      if (questionOpen(state) || filmMusic) await duck(code, sp);
    } catch (e) {
      fail(e);
    }
  };
  const rooms = new RoomManager(store, (code, state, action) => {
    broadcast(code, state);
    const was = phaseNow.get(code);
    if (was !== undefined) phaseBefore.set(code, was); else phaseBefore.delete(code);
    phaseNow.set(code, state.phase);
    const shownBefore = shownNow.get(code);
    shownNow.set(code, state.present?.show);
    if (action?.type === 'play') void onPlay(code, state, action);
    // Vart är vi på väg: nästa ledtråd byter till stegets låt.
    if (action?.type === 'nextClue') void onPlay(code, state, action);
    // Fortsätt texten: facit spelar fortsättningen direkt.
    if (action?.type === 'reveal' && state.quiz.rounds[state.roundIndex]?.type === 'lyrics') void onPlay(code, state);
    // Steg-intro: vid facit spelas låten från början, utan stopp.
    if (state.quiz.rounds[state.roundIndex]?.type === 'snippet' && state.phase === 'revealed' && action?.type === 'reveal') void onPlay(code, state);
    const fail = (e: unknown) => notifyHost(code, 'error', errText(e));
    // Lagpresentationen: entrén startar introlåten och de andra stegen ändrar bara volymen.
    if (action?.type === 'present' && state.present && state.present.show !== shownBefore) {
      if (state.present.show !== 'host') { if (introPlaying(code)) introLevel(code).catch(fail); }
      else if (!introOn(code) || shownBefore === 'lineup') playIntroSong(code).catch(fail);
      // Bakåt till entrén: låten är redan förbi droppet (eller pausad av quizmastern), så det finns inget att vänta på.
      else { setDrop(code, Date.now()); if (introPlaying(code)) introLevel(code).catch(fail); }
    }
    // Sattes smällen av trycket hoppar låten dit också (annars är den redan på väg eller förbi).
    if (action?.type === 'presentHit' && state.present?.dropAt === action.now + PRESENT_SKIP_MS) skipIntroSong(code).catch(fail);
    if (action?.type === 'startRound' && introOn(code)) stopSound(code).catch(fail);
    const playlistOn = sounds.get(code)?.what === 'playlist';
    // Finalen: väntemusiken tystnar när svaren stängs (av tiden eller quizmastern), så att trumvirveln får ta plats.
    // Bara just då: startar quizmastern den igen under rättningen får den spela.
    if (state.quiz.rounds[state.roundIndex]?.type === 'final' && was === 'answering' && state.phase !== 'answering' && playlistOn) stopSound(code).catch(fail);
    // Gissa filmen: musiken tystnar vid facit.
    if (action?.type === 'reveal' && state.quiz.rounds[state.roundIndex]?.type === 'film') stopSound(code).catch(fail);
    // Pausen börjar av quizmastern eller av körschemat (Nästa runda med paus före).
    let stopped: Promise<unknown> = Promise.resolve();
    const pauseStarted = action?.type === 'startIntermission' || (action?.type === 'next' && !!state.intermission);
    if (pauseStarted && state.quiz.backgroundMusic) {
      // Pausen får bakgrundsmusik i stället för tystnad.
      void startMusic(code);
    } else if (action?.type === 'next' && (state.phase === 'roundIntro' || state.phase === 'finished')) {
      // Ny runda eller slut: låten från förra rundan ska inte följa med.
      if (sounds.get(code)?.state === 'playing') stopped = stopSound(code).catch(fail);
      else { clearSound(code); setSound(code, undefined); }
    } else if (action?.type === 'buzz' || pauseStarted || action?.type === 'showVideo') {
      pauseSound(code).catch(fail);
    }
    // Avslutningen: trycket som visar vinnaren startar också låten. Den spelar vidare över prispallen.
    const winnerStage = state.ending?.stage === 'winner' || state.ending?.stage === 'podium';
    if (state.phase === 'finished' && state.ending?.stage === 'winner' && (action?.type === 'nextEnding' || action?.type === 'next')) {
      // Finalens låt ska hinna tystna först, annars kan pausen träffa vinnarlåten.
      void stopped.then(() => { if (rooms.get(code).state.ending?.stage === 'winner') return playWinnerSong(code); }).catch(fail);
    }
    if (action?.type === 'undo') {
      clearTimeout(musicTimers.get(code));
      // Vinnaren togs tillbaka: då ska låten också tystna.
      if (!winnerStage && sounds.get(code)?.label === WINNER_SONG.label) stopSound(code).catch(fail);
    }
    // Pausen mitt i en runda: musiken tystnar när spelet fortsätter (inför en ny runda får den spela under introt).
    if (action?.type === 'endIntermission' && playlistOn && state.phase !== 'roundIntro') stopSound(code).catch(fail);
    // Klippet spelar bara det som var kvar vid buzzen. Hade det redan tagit slut förblir det tyst.
    if (action?.type === 'judgeBuzz' && !action.correct && sounds.has(code) && clips.get(code)?.left !== 0) resumeSound(code).catch(fail);
    if (action?.type === 'next' && !state.threadStep && (state.phase === 'playing' || state.phase === 'answering')) void onPlay(code, state, action); // nästa låt i rundan startar direkt
    if (state.quiz.rounds[state.roundIndex]?.type === 'questions' && !state.intermission && action && action.type !== 'play' && action.type !== 'next') {
      // Play och next sänker själva efter att låten startat (onPlay).
      const sp = spotifyFor(code);
      // Lagens svar är inget nytt steg: de gör inte om en sänkning som misslyckades.
      if (sp && questionOpen(state)) void duck(code, sp, action.type === 'nextQuestion');
      else if (sp && (state.phase === 'playing' || state.phase === 'revealed') && sounds.get(code)?.what !== 'playlist' && rooms.get(code).musicVolume !== undefined) void restoreVolume(code, sp);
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

  let closing = false;
  const pinGuard = new PinGuard();
  io.on('connection', (s: Sock) => {
    s.data.hostCodes = new Set();

    s.on('host:create', safe(({ quiz, pin }) => {
      // Startsidan kräver ingen inloggning, så den får inte spara filer på servern.
      if (/"data:image\//.test(JSON.stringify(quiz ?? null))) throw new Error('Quiz med bilder startas från editorn – importera quizet där först');
      const code = rooms.create(quiz, String(pin ?? ''));
      return { code };
    }));

    s.on('host:auth', safe(({ code, pin, token }) => {
      const c = rooms.get(code).state.code;
      const hostToken = pinGuard.check(c, pin, token, p => rooms.checkPin(c, p));
      s.data.hostCodes.add(c);
      s.join(`host:${c}`);
      sendLater(s, () => hostView(rooms.get(c).state));
      return { token: hostToken };
    }));

    s.on('host:action', safe(({ code, action }) => {
      const c = requireHost(s, code);
      if (!action || !HOST_ACTIONS.includes(action.type as any)) throw new Error('Okänd action');
      const stepped = action.type === 'present' || action.type === 'prizes';
      if (stepped && typeof action.show !== 'string') throw new Error('Okänt steg');
      const a = (stepped ? { type: action.type, show: action.show, now: Date.now() }
        : SERVER_CLOCK.includes(action.type) ? { type: action.type, now: Date.now() } : action) as Action;
      // TV:n skriver vinnarlåtens namn bara om den går att spela.
      rooms.dispatch(c, a.type === 'nextEnding' || a.type === 'next' ? { ...a, song: !!spotifyFor(c) } : a);
      return {};
    }));

    s.on('host:spotify', safe(({ code, tokens }) => {
      const c = requireHost(s, code);
      const t = tokensFrom(tokens);
      rooms.update(c, r => { r.spotify = t; });
      spotifyClients.delete(c);
      sendMusic(c, rooms.get(c).state);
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
      await pauseSound(c, true);
      return {};
    }));

    s.on('host:musicStatus', safe(({ code }) => {
      const c = requireHost(s, code);
      return { music: musicStatus(c, rooms.get(c).state) };
    }));

    s.on('host:resume', safe(async ({ code }) => {
      await resumeSound(requireHost(s, code));
      return {};
    }));

    // Väntemusik mitt i kvällen: quizet saknade spellista, eller så vill quizmastern byta. Gäller bara det här spelet.
    s.on('host:playlist', safe(({ code, playlist }) => {
      const c = requireHost(s, code);
      const uri = playlistUri(String(playlist ?? ''));
      if (!uri) throw new Error('Det där är ingen spellista från Spotify. Öppna spellistan i Spotify, välj Dela och kopiera länken');
      rooms.update(c, r => { r.state = { ...r.state, quiz: { ...r.state.quiz, backgroundMusic: uri } }; });
      broadcast(c, rooms.get(c).state);
      return {};
    }));

    // Ljudkollen i lobbyn: först TV:ns facit-ljud, sedan några sekunder av quizets första låt på den valda högtalaren.
    // Var för sig, så att quizmastern hör vilken källa som är för stark eller för svag.
    s.on('host:soundcheck', safe(async ({ code }) => {
      const c = requireHost(s, code);
      const state = rooms.get(c).state;
      if (state.phase !== 'lobby') throw new Error('Ljudkollen görs i lobbyn, innan quizet börjar');
      const tv = new Promise<SoundCheck['tv']>(done => {
        (io.to(`screen:${c}`).timeout(SOUNDCHECK_TV_MS) as any).emit('soundcheck', (_err: unknown, replies: { started?: boolean }[] = []) => {
          if (!replies.length) done({ ok: false, text: 'TV-vyn är inte öppen (eller har tappat kontakten) – öppna den via länken längst upp' });
          else if (!replies.some(r => r?.started)) done({ ok: false, text: 'Tryck Starta TV-vyn på TV:n, annars hörs inga effekter' });
          else done({ ok: true, text: 'TV:n spelade facit-ljudet (cymbal och ta-da) – hördes det tydligt?' });
        });
      });
      const spotify = (async (): Promise<SoundCheck['spotify']> => {
        const song = firstSong(state.quiz);
        if (!song) return { ok: true, text: 'Quizet har inga låtar att spela' };
        const sp = spotifyFor(c);
        if (!sp) return { ok: false, text: 'Spotify är inte kopplat – koppla det ovan' };
        await new Promise(r => setTimeout(r, opts.soundcheckGapMs ?? SOUNDCHECK_GAP_MS));
        try {
          const current = newOrder(c);
          clearSound(c);
          setSound(c, { what: 'song', state: 'playing', label: song.label });
          await restoreVolume(c, sp);
          await sp.play(song.uri, song.startMs, deviceFor(c));
          if (current()) clipTimers.set(c, setTimeout(() => { setSound(c, undefined); sp.pause().catch(() => {}); }, SOUNDCHECK_PLAY_MS));
          await new Promise(r => setTimeout(r, opts.playCheckMs ?? 2500));
          const st = await sp.playerState();
          if (st?.uri !== song.uri && st?.linkedUri !== song.uri) return { ok: false, text: `Spotify svarade, men ${song.label} spelar inte – kontrollera enheten och låten` };
          return { ok: true, text: `${song.label} spelar på högtalaren – hördes den?` };
        } catch (e) {
          setSound(c, undefined);
          return { ok: false, text: errText(e) };
        }
      })();
      const [t, sp] = await Promise.all([tv, spotify]);
      return { tv: t, spotify: sp };
    }));

    // Bakgrundsmusiken: på (spellistan, sänkt volym) eller av (paus och volymen tillbaka).
    s.on('host:music', safe(async ({ code, on }) => {
      const c = requireHost(s, code);
      if (!rooms.get(c).state.quiz.backgroundMusic) throw new Error('Quizet har ingen bakgrundsmusik – lägg till en spellista i editorn');
      const sp = spotifyFor(c);
      if (!sp) throw new Error('Koppla Spotify först');
      const now = sounds.get(c);
      if (on && now?.what === 'playlist' && now.state === 'paused') await resumeSound(c);
      else if (on) await startMusic(c);
      else if (now?.what === 'playlist') {
        await pauseSound(c, true);
        await restoreVolume(c, sp);
      } else await stopSound(c);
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
        : a.type === 'guessThread' ? { type: 'guessThread', teamId, text: String(a.text ?? ''), now, ...(a.done === true ? { done: true } : {}) }
        : a.type === 'sackChoice' ? { type: 'sackChoice', teamId, stay: a.stay === true }
        : { type: 'guessClue', teamId, text: String(a.text ?? '') };
      rooms.dispatch(c, full);
      return {};
    }));

    // En mobil som bara tappar nätet en stund ska inte räknas bort: då stängs frågan för laget när de andra har svarat.
    s.on('disconnect', () => {
      const t = s.data.team;
      if (!t || closing) return;
      const room = `team:${t.code}:${t.teamId}`;
      clearTimeout(disconnectTimers.get(room));
      disconnectTimers.set(room, setTimeout(async () => {
        disconnectTimers.delete(room);
        try {
          const left = await io.in(room).fetchSockets();
          if (left.length === 0) rooms.dispatch(t.code, { type: 'setConnected', teamId: t.teamId, connected: false });
        } catch { /* servern stängs */ }
      }, opts.disconnectGraceMs ?? 10_000));
    });
  });

  const port = (app.server.address() as { port: number }).port;
  return {
    port, rooms, io: io as unknown as Server,
    async close() {
      closing = true;
      rooms.close();
      disconnectTimers.forEach(t => clearTimeout(t));
      clipTimers.forEach(t => clearTimeout(t));
      musicTimers.forEach(t => clearTimeout(t));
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
    log: line => console.log(`${new Date().toLocaleTimeString('sv')} ${line}`),
  }).then(s =>
    console.log(`Julquiz-servern kör på http://localhost:${s.port}`));
}
