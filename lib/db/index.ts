import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

import { LOCAL_SCHEMA } from "@/lib/db/schema";
import { seedLocalDatabase } from "@/lib/db/seed";

export type DB = Database.Database;

const globalForDb = globalThis as unknown as { __preparenaDb?: DB };

export function localDbPath() {
  return process.env.PREPARENA_DB_PATH ?? path.join(process.cwd(), "data", "preparena.db");
}

export function getDb(): DB {
  if (globalForDb.__preparenaDb) return globalForDb.__preparenaDb;

  const dbPath = localDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(LOCAL_SCHEMA);

  const { count } = db.prepare("SELECT COUNT(*) AS count FROM profiles").get() as {
    count: number;
  };

  if (count === 0 && process.env.PREPARENA_AUTO_SEED !== "false") {
    seedLocalDatabase(db);
  }

  globalForDb.__preparenaDb = db;
  return db;
}

export function closeDb() {
  if (globalForDb.__preparenaDb) {
    globalForDb.__preparenaDb.close();
    globalForDb.__preparenaDb = undefined;
  }
}
