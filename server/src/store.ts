import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import type { GameState, SpotifyTokens } from '@julquiz/shared';

export interface RoomRecord {
  state: GameState;
  pinHash: string;
  tokens: Record<string, string>; // token -> teamId
  spotify?: SpotifyTokens;
  deviceId?: string;
}

/** SQLite-lagring av hela rummet som JSON, en rad per rumskod. */
export class Store {
  private db: DatabaseSync;

  constructor(dataDir: string) {
    mkdirSync(dataDir, { recursive: true });
    this.db = new DatabaseSync(join(dataDir, 'julquiz.db'));
    this.db.exec('PRAGMA journal_mode = WAL');
    this.db.exec('CREATE TABLE IF NOT EXISTS rooms (code TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL)');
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
