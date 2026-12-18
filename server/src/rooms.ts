import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { applyAction, stampSackChoice, createGame, isMascot, MASCOTS, MOTTO_MAX, normalizeState, validateQuiz, type Action, type GameState } from '@julquiz/shared';
import type { RoomRecord, Store } from './store';

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // utan I och O

export const hashPin = (code: string, pin: string) => createHash('sha256').update(`${code}:${pin}`).digest('hex');

export type ChangeListener = (code: string, state: GameState, action?: Action) => void;

/** Håller rum i minnet, sparar varje ändring i SQLite och meddelar lyssnaren (asynkront, efter ack). */
export class RoomManager {
  private rooms = new Map<string, RoomRecord>();
  private timers = new Map<string, NodeJS.Timeout>();

  constructor(private store: Store, private onChange: ChangeListener) {}

  create(quizJson: unknown, pin: string, opts: { sharedSpotify?: boolean } = {}): string {
    const quiz = validateQuiz(quizJson);
    if (!/^\d{4,8}$/.test(pin)) throw new Error('PIN ska vara 4–8 siffror');
    let code: string;
    do {
      code = Array.from({ length: 4 }, () => CODE_LETTERS[randomBytes(1)[0] % CODE_LETTERS.length]).join('');
    } while (this.rooms.has(code) || this.store.exists(code));
    const rec: RoomRecord = { state: createGame(code, quiz), pinHash: hashPin(code, pin), tokens: {}, ...(opts.sharedSpotify ? { sharedSpotify: true } : {}) };
    this.persist(code, rec);
    return code;
  }

  get(code: string): RoomRecord {
    const key = String(code ?? '').toUpperCase();
    let rec = this.rooms.get(key);
    if (!rec) {
      rec = this.store.load(key);
      if (!rec) throw new Error('Hittar inget quiz med den koden');
      try {
        rec.state = normalizeState(rec.state);
      } catch {
        // Quizet byggdes med en äldre version och innehåller rundtyper som har tagits bort.
        throw new Error('Det här quizet använder rundtyper som inte finns längre');
      }
      this.rooms.set(key, rec);
      this.scheduleClose(key, rec.state);
    }
    return rec;
  }

  checkPin(code: string, pin: string): boolean {
    const rec = this.get(code);
    return rec.pinHash === hashPin(rec.state.code, String(pin));
  }

  teamForToken(code: string, token: string | undefined): string | undefined {
    if (!token) return undefined;
    return this.get(code).tokens[token];
  }

  dispatch(code: string, action: Action): GameState {
    const rec = this.get(code);
    rec.state = applyAction(rec.state, action);
    // Tomtesäcken: valet stanna eller fortsätta får en tidsgräns från serverns klocka.
    stampSackChoice(rec.state, Date.now());
    this.persist(rec.state.code, rec, action);
    this.scheduleClose(rec.state.code, rec.state);
    return rec.state;
  }

  joinTeam(code: string, name: string, color: string, token?: string, mascot?: unknown, motto?: unknown): { token: string; teamId: string } {
    const rec = this.get(code);
    const cleanName = String(name ?? '').trim().slice(0, 24);
    if (!cleanName) throw new Error('Lagnamn saknas');
    const known = token ? rec.tokens[token] : undefined;
    // Samma lagnamn utan token = samma lag (dubbeltryck, eller en mobil som tappat sin token).
    const sameName = known ? undefined : rec.state.teams.find(t => t.name.toLowerCase() === cleanName.toLowerCase())?.id;
    const teamId = known ?? sameName ?? randomUUID();
    // Två lag med samma färg går inte att skilja åt på TV:n.
    const clash = rec.state.teams.find(t => t.id !== teamId && t.color === String(color ?? ''));
    if (clash) throw new Error(`${clash.name} har redan den färgen – välj en annan`);
    // Maskoten är valfri (äldre mobiler skickar ingen) men måste finnas i listan och vara ledig.
    const pet = isMascot(mascot) ? mascot : undefined;
    const petClash = pet && rec.state.teams.find(t => t.id !== teamId && t.mascot === pet);
    if (petClash) throw new Error(`${petClash.name} har redan ${MASCOTS.find(m => m.id === pet)!.name.toLowerCase()} – välj en annan maskot`);
    const cleanMotto = String(motto ?? '').replace(/\s+/g, ' ').trim().slice(0, MOTTO_MAX);
    const newToken = known ? token! : randomBytes(18).toString('base64url');
    const action = { type: 'join' as const, teamId, name: cleanName, color: String(color ?? ''), ...(pet ? { mascot: pet } : {}), ...(cleanMotto ? { motto: cleanMotto } : {}) };
    rec.state = applyAction(rec.state, action);
    rec.tokens[newToken] = teamId;
    this.persist(rec.state.code, rec, action);
    return { token: newToken, teamId };
  }

  /** Sparar ändringar som inte är spel-actions (t.ex. Spotify-token). */
  update(code: string, fn: (rec: RoomRecord) => void): void {
    const rec = this.get(code);
    fn(rec);
    this.store.save(rec.state.code, rec);
  }

  close(): void {
    this.timers.forEach(t => clearTimeout(t));
    this.timers.clear();
  }

  private persist(code: string, rec: RoomRecord, action?: Action) {
    this.rooms.set(code, rec);
    this.store.save(code, rec);
    const state = rec.state;
    setImmediate(() => {
      // Ett fel i en utsändning får aldrig ta ner servern mitt i quizet.
      try { this.onChange(code, state, action); } catch (e) { console.error('Utsändning misslyckades', code, e); }
    });
  }

  private scheduleClose(code: string, state: GameState) {
    clearTimeout(this.timers.get(code));
    this.timers.delete(code);
    if (state.phase !== 'answering' || state.answersClosesAt === undefined) return;
    const closesAt = state.answersClosesAt;
    const t = setTimeout(() => {
      this.timers.delete(code);
      const cur = this.rooms.get(code)?.state;
      if (cur?.phase === 'answering' && cur.answersClosesAt === closesAt) {
        try { this.dispatch(code, { type: 'closeAnswers', auto: true, now: Date.now() }); } catch { /* rummet kan ha stängts */ }
      }
    }, Math.max(0, closesAt - Date.now()) + 50);
    this.timers.set(code, t);
  }
}
