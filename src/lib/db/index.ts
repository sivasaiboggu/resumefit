import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import fs from "node:fs";
import path from "node:path";
import * as schema from "./schema";

/**
 * Database client. Local dev uses a SQLite file at data/resumefit.db
 * (libsql driver), so the app runs today with no hosted database.
 * The Postgres schema is kept separately and has no runtime client.
 */

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });

const client = createClient({ url: `file:${path.join(dataDir, "resumefit.db")}` });
export const db = drizzle(client, { schema });

let migration: Promise<void> | undefined;

/** Create the dev tables if they do not exist yet. Safe to call often. */
export function ensureDb(): Promise<void> {
  migration ??= client.execute(`
    CREATE TABLE IF NOT EXISTS tailor_jobs (
      id TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'created',
      file_name TEXT,
      score INTEGER,
      engine TEXT
    )
  `).then(() => undefined, (error) => {
    migration = undefined;
    throw error;
  });
  return migration;
}
