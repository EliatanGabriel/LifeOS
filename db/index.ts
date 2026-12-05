import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

let _db: BetterSQLite3Database<typeof schema> | null = null;
let _sqlite: Database.Database | null = null;

export function getDbPath(): string {
  const dataDir = path.join(process.cwd(), "data");
  return path.join(dataDir, "lifeos.db");
}

function getDb() {
  if (_db) return _db;

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const sqlitePath = getDbPath();
  const sqlite = new Database(sqlitePath);

  sqlite.pragma("journal_mode = WAL");
  sqlite.pragma("foreign_keys = ON");
  sqlite.pragma("busy_timeout = 5000");

  _db = drizzle(sqlite, { schema });
  _sqlite = sqlite;

  const migrationsFolder = path.join(process.cwd(), "db", "migrations");
  if (fs.existsSync(migrationsFolder)) {
    migrate(_db, { migrationsFolder });
  }

  return _db;
}

export const db = new Proxy({} as BetterSQLite3Database<typeof schema>, {
  get(_target, prop) {
    const real = getDb() as unknown as Record<string | symbol, unknown>;
    const value = real[prop];
    if (typeof value === "function") {
      return (value as (...args: unknown[]) => unknown).bind(real);
    }
    return value;
  },
});

/** acesso à instância SQLite bruta (backup/restauração) */
export function getRawDb(): Database.Database {
  getDb();
  return _sqlite as Database.Database;
}

/** checkpoint WAL para garantir arquivo consistente antes de copiar */
export function checkpointDb(): void {
  try { getRawDb().pragma("wal_checkpoint(TRUNCATE)"); } catch { /* noop */ }
}

/** fecha e reseta a conexão (usado após restauração de backup) */
export function closeDb(): void {
  try { _sqlite?.close(); } catch { /* noop */ }
  _db = null; _sqlite = null;
}

export { schema };
