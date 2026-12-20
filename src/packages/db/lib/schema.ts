// The whole Drizzle schema. drizzle-kit reads this file to generate migrations (see drizzle.config.ts).
import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Rows of the `example` package: the copy-me sample of a module backed by Postgres. */
export const exampleNote = pgTable("example_note", {
  id: serial("id").primaryKey(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
});
