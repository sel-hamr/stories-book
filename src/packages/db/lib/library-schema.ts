// The library package's tables, re-exported by schema.ts (which drizzle-kit reads).
import { sql } from "drizzle-orm";
import { boolean, index, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { authUser } from "./auth-schema";
import { storySeries } from "./story-schema";

/**
 * How one starring child appears in a Public Story: by real first name or a Pseudonym, which
 * replaces the name (and the other spellings the Parent listed) throughout the text.
 */
export interface PublicName {
  /** The first name the Story was written with. */
  name: string;
  shownAs: "pseudonym" | "real";
  pseudonym: string;
  /** Other spellings of the name the AI may have used (another script, a nickname). */
  spellings: string[];
}

/**
 * A Series its owner published, kept while unpublished so its Reports and moderation stay. What
 * the library filters on (title shown, language, Theme, Tone, reading level) is copied from the
 * first Chapter at publishing; the title is the one with Pseudonyms, so search never sees a name.
 */
export const publicSeries = pgTable(
  "public_series",
  {
    seriesId: text("series_id")
      .primaryKey()
      .references(() => storySeries.id, { onDelete: "cascade" }),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    published: boolean("published").notNull(),
    /** First published: "newest" sorts on it. */
    publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
    /** Last published (title or names may have changed): the sitemap's last-modified date. */
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    names: jsonb("names").$type<PublicName[]>().notNull(),
    title: text("title").notNull(),
    language: text("language", { enum: ["fr", "en", "ar"] }).notNull(),
    theme: text("theme"),
    tone: text("tone").notNull(),
    readingLevel: text("reading_level", { enum: ["3-5", "6-8", "9-12"] }).notNull(),
    /** Null while it waits in the Admin's To review queue. Publishing again puts it back. */
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    hiddenAt: timestamp("hidden_at", { withTimezone: true }),
    /** Who hid it: Reports (automatically) or an Admin (with a reason). */
    hiddenBy: text("hidden_by", { enum: ["reports", "admin"] }),
    hiddenReason: text("hidden_reason"),
  },
  (table) => [index("public_series_published_at_idx").on(table.publishedAt)],
);

/**
 * A reader's Report. `reporter` is an opaque key (the Account, or a hash of the visitor), used to
 * count distinct reporters and to rate-limit. Resolved when an Admin hides or restores the Story.
 */
export const publicReport = pgTable(
  "public_report",
  {
    id: serial("id").primaryKey(),
    seriesId: text("series_id")
      .notNull()
      .references(() => publicSeries.seriesId, { onDelete: "cascade" }),
    reason: text("reason", { enum: ["inappropriate", "no-consent", "other"] }).notNull(),
    note: text("note").notNull().default(""),
    reporter: text("reporter").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("public_report_series_id_idx").on(table.seriesId),
    index("public_report_reporter_idx").on(table.reporter, table.createdAt),
    index("public_report_open_idx").on(table.seriesId).where(sql`${table.resolvedAt} is null`),
  ],
);
