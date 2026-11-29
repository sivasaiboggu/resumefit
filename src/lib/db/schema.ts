import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * Dev database schema (SQLite via libsql). One table: a record per
 * tailor session, so runs are auditable without ever storing resume
 * text in logs. The resume payload itself lives in data/sessions as
 * JSON files; the row here holds metadata and the score.
 *
 * Production uses the Postgres schema in schema.pg.ts with the same
 * table and column names.
 */

export const tailorJobs = sqliteTable("tailor_jobs", {
  id: text("id").primaryKey(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  status: text("status").notNull().default("created"), // created | parsed | analysed | rewritten | exported
  fileName: text("file_name"),
  score: integer("score"),
  engine: text("engine"), // rule-based | llm
});
