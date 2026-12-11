import { createHash, randomBytes } from 'node:crypto';

import pg from 'pg';

import type { PublishedState, RoomSnapshot } from '../../src/game/protocol.js';

/**
 * Persistence for the multiplayer server.
 *
 * With `DATABASE_URL` set (the Neon connection string) guest accounts,
 * rooms and the latest host-published state survive restarts. Without it
 * the server runs fully in-memory — handy for local dev and for the
 * two-client integration check.
 *
 * Schema (created idempotently on boot):
 *   accounts(id, token_hash, display_name, created_at, last_seen_at)
 *   rooms(code, status, mode, host_account_id, players_json, version,
 *         state_json, created_at, updated_at, expires_at)
 */

export interface Account {
  id: string;
  token: string;
  name: string;
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS accounts (
  id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS rooms (
  code TEXT PRIMARY KEY,
  status TEXT NOT NULL,
  mode TEXT NOT NULL,
  host_account_id TEXT NOT NULL,
  players_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  version INTEGER NOT NULL DEFAULT 0,
  state_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '6 hours')
);
`;

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function newToken(): string {
  return randomBytes(24).toString('base64url');
}

function newAccountId(): string {
  return `acct_${randomBytes(9).toString('base64url')}`;
}

export interface RoomRecord {
  code: string;
  status: RoomSnapshot['status'];
  mode: RoomSnapshot['mode'];
  hostAccountId: string;
  players: RoomSnapshot['players'];
  version: number;
  state: PublishedState | null;
  createdAt: number;
  updatedAt: number;
}

export interface Store {
  readonly persistent: boolean;
  init(): Promise<void>;
  close(): Promise<void>;
  upsertAccount(account: Account): Promise<void>;
  accountByToken(token: string): Promise<Account | null>;
  createRoom(record: RoomRecord): Promise<void>;
  getRoom(code: string): Promise<RoomRecord | null>;
  findRoomByAccount(accountId: string): Promise<RoomRecord | null>;
  saveRoom(record: RoomRecord): Promise<void>;
  deleteRoom(code: string): Promise<void>;
}

class PgStore implements Store {
  readonly persistent = true;
  private readonly pool: pg.Pool;

  constructor(connectionString: string) {
    this.pool = new pg.Pool({ connectionString, ssl: { rejectUnauthorized: false }, max: 10 });
  }

  async init(): Promise<void> {
    await this.pool.query(SCHEMA);
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  async upsertAccount(account: Account): Promise<void> {
    await this.pool.query(
      `INSERT INTO accounts (id, token_hash, display_name) VALUES ($1,$2,$3)
       ON CONFLICT (id) DO UPDATE SET display_name = EXCLUDED.display_name, last_seen_at = now()`,
      [account.id, hashToken(account.token), account.name],
    );
  }

  async accountByToken(token: string): Promise<Account | null> {
    const res = await this.pool.query<{ id: string; display_name: string }>(
      'SELECT id, display_name FROM accounts WHERE token_hash = $1',
      [hashToken(token)],
    );
    const row = res.rows[0];
    if (!row) return null;
    await this.pool.query('UPDATE accounts SET last_seen_at = now() WHERE id = $1', [row.id]).catch(() => {});
    return { id: row.id, token, name: row.display_name };
  }

  async createRoom(record: RoomRecord): Promise<void> {
    await this.pool.query(
      `INSERT INTO rooms (code, status, mode, host_account_id, players_json, version, state_json, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7::jsonb,to_timestamp($8/1000.0),to_timestamp($9/1000.0))`,
      [
        record.code,
        record.status,
        record.mode,
        record.hostAccountId,
        JSON.stringify(record.players),
        record.version,
        record.state ? JSON.stringify(record.state) : null,
        record.createdAt,
        record.updatedAt,
      ],
    );
  }

  async getRoom(code: string): Promise<RoomRecord | null> {
    const res = await this.pool.query(
      `SELECT code, status, mode, host_account_id, players_json, version, state_json,
              EXTRACT(EPOCH FROM created_at)*1000 AS created_ms,
              EXTRACT(EPOCH FROM updated_at)*1000 AS updated_ms
       FROM rooms WHERE code = $1 AND expires_at > now()`,
      [code],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      code: String(row.code),
      status: row.status as RoomRecord['status'],
      mode: row.mode as RoomRecord['mode'],
      hostAccountId: String(row.host_account_id),
      players: (row.players_json as RoomSnapshot['players']) ?? [],
      version: Number(row.version),
      state: (row.state_json as PublishedState | null) ?? null,
      createdAt: Number(row.created_ms),
      updatedAt: Number(row.updated_ms),
    };
  }

  async findRoomByAccount(accountId: string): Promise<RoomRecord | null> {
    const res = await this.pool.query(
      `SELECT code, status, mode, host_account_id, players_json, version, state_json,
              EXTRACT(EPOCH FROM created_at)*1000 AS created_ms,
              EXTRACT(EPOCH FROM updated_at)*1000 AS updated_ms
       FROM rooms WHERE expires_at > now() AND EXISTS (
         SELECT 1 FROM jsonb_array_elements(players_json) AS elem
         WHERE elem->>'accountId' = $1
       ) ORDER BY updated_at DESC LIMIT 1`,
      [accountId],
    );
    const row = res.rows[0] as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      code: String(row.code),
      status: row.status as RoomRecord['status'],
      mode: row.mode as RoomRecord['mode'],
      hostAccountId: String(row.host_account_id),
      players: (row.players_json as RoomSnapshot['players']) ?? [],
      version: Number(row.version),
      state: (row.state_json as PublishedState | null) ?? null,
      createdAt: Number(row.created_ms),
      updatedAt: Number(row.updated_ms),
    };
  }

  async saveRoom(record: RoomRecord): Promise<void> {
    await this.pool.query(
      `UPDATE rooms SET status=$2, mode=$3, players_json=$4::jsonb, version=$5, state_json=$6::jsonb,
              updated_at=to_timestamp($7/1000.0), expires_at = now() + interval '6 hours'
       WHERE code=$1`,
      [
        record.code,
        record.status,
        record.mode,
        JSON.stringify(record.players),
        record.version,
        record.state ? JSON.stringify(record.state) : null,
        record.updatedAt,
      ],
    );
  }

  async deleteRoom(code: string): Promise<void> {
    await this.pool.query('DELETE FROM rooms WHERE code = $1', [code]);
  }
}

class MemoryStore implements Store {
  readonly persistent = false;
  private accounts = new Map<string, Account>();
  private byToken = new Map<string, string>();
  private rooms = new Map<string, RoomRecord>();

  async init(): Promise<void> {}
  async close(): Promise<void> {}

  async upsertAccount(account: Account): Promise<void> {
    this.accounts.set(account.id, account);
    this.byToken.set(hashToken(account.token), account.id);
  }

  async accountByToken(token: string): Promise<Account | null> {
    const id = this.byToken.get(hashToken(token));
    return id ? this.accounts.get(id) ?? null : null;
  }

  async createRoom(record: RoomRecord): Promise<void> {
    this.rooms.set(record.code, structuredClone(record));
  }

  async getRoom(code: string): Promise<RoomRecord | null> {
    const room = this.rooms.get(code);
    return room ? structuredClone(room) : null;
  }

  async findRoomByAccount(accountId: string): Promise<RoomRecord | null> {
    for (const room of this.rooms.values()) {
      if (room.players.some((player) => player.accountId === accountId)) return structuredClone(room);
    }
    return null;
  }

  async saveRoom(record: RoomRecord): Promise<void> {
    this.rooms.set(record.code, structuredClone(record));
  }

  async deleteRoom(code: string): Promise<void> {
    this.rooms.delete(code);
  }
}

export function createStore(databaseUrl: string | undefined): Store {
  return databaseUrl ? new PgStore(databaseUrl) : new MemoryStore();
}

export { newAccountId, newToken };
