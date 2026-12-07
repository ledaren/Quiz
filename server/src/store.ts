import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { GameState, SpotifyTokens } from '@julquiz/shared';

export interface QuizRow { id: string; title: string; data: unknown; updated: number }

export interface RoomRecord {
  state: GameState;
  pinHash: string;
  tokens: Record<string, string>; // token -> teamId
  spotify?: SpotifyTokens;
  deviceId?: string;
  /** Startat från editorn: får använda den gemensamma Spotify-kopplingen. */
  sharedSpotify?: boolean;
  /** Högtalarens volym innan bakgrundsmusiken sänkte den; återställs före nästa quizlåt. */
  musicVolume?: number;
}

/** SQLite-lagring av hela rummet som JSON, en rad per rumskod. */
export class Store {
  private db: DatabaseSync;

  constructor(dataDir: string) {
    mkdirSync(dataDir, { recursive: true });
    this.db = new DatabaseSync(join(dataDir, 'julquiz.db'));
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER NOT NULL)');
    this.db.exec('CREATE TABLE IF NOT EXISTS quizzes (id TEXT PRIMARY KEY, title TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL)');
  }

  getSetting(key: string): string | undefined {
    const row = this.db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined;
    return row?.value;
  }

  setSetting(key: string, value: string): void {
    this.db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, value);
  }

  addSession(token: string, expires: number): void {
    this.db.prepare('DELETE FROM sessions WHERE expires < ?').run(Date.now());
    this.db.prepare('INSERT INTO sessions (token, expires) VALUES (?, ?)').run(token, expires);
  }

  sessionValid(token: string): boolean {
    const row = this.db.prepare('SELECT expires FROM sessions WHERE token = ?').get(token) as { expires: number } | undefined;
    return !!row && row.expires > Date.now();
  }

  listQuizzes(): QuizRow[] {
    const rows = this.db.prepare('SELECT id, title, data, updated FROM quizzes ORDER BY updated DESC').all() as { id: string; title: string; data: string; updated: number }[];
    return rows.map(r => ({ ...r, data: JSON.parse(r.data) }));
  }

  getQuiz(id: string): QuizRow | undefined {
    const r = this.db.prepare('SELECT id, title, data, updated FROM quizzes WHERE id = ?').get(id) as { id: string; title: string; data: string; updated: number } | undefined;
    return r ? { ...r, data: JSON.parse(r.data) } : undefined;
  }

  putQuiz(id: string, title: string, data: unknown, updated: number): void {
    this.db
      .prepare('INSERT INTO quizzes (id, title, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET title = excluded.title, data = excluded.data, updated = excluded.updated')
      .run(id, title, JSON.stringify(data), updated);
  }

  deleteQuiz(id: string): void {
    this.db.prepare('DELETE FROM quizzes WHERE id = ?').run(id);
  }

  save(code: string, rec: RoomRecord): void {
    this.db
      .prepare('INSERT INTO rooms (code, data, updated) VALUES (?, ?, ?) ON CONFLICT(code) DO UPDATE SET data = excluded.data, updated = excluded.updated')
      .run(code, JSON.stringify(rec), Date.now());
  }

  load(code: string): RoomRecord | undefined {
    const row = this.db.prepare('SELECT data FROM rooms WHERE code = ?').get(code) as { data: string } | undefined;
    return row ? (JSON.parse(row.data) as RoomRecord) : undefined;
  }

  exists(code: string): boolean {
    return this.db.prepare('SELECT 1 FROM rooms WHERE code = ?').get(code) !== undefined;
  }

  close(): void {
    this.db.close();
  }
}
