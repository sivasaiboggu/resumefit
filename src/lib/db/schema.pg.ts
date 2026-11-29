import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Production database schema (Postgres). Same table and column names
 * as the SQLite dev schema in schema.ts, so the app code does not
 * branch on the database. Used with DATABASE_URL in production;
 * local dev uses the SQLite file instead (see db/index.ts).
 */

export const tailorJobs = pgTable("tailor_jobs", {
  id: text("id").primaryKey(),
  createdAt: timestamp("created_at").notNull(),
  updatedAt: timestamp("updated_at").notNull(),
  status: text("status").notNull().default("created"),
  fileName: text("file_name"),
  score: integer("score"),
  engine: text("engine"),
});
