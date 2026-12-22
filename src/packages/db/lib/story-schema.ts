// The children and stories packages' tables, re-exported by schema.ts (which drizzle-kit reads).
import {
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

import { authUser } from "./auth-schema";

// Children package: a Child Profile belongs to one Account and goes with it.

export const childProfile = pgTable(
  "child_profile",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    birthDate: date("birth_date", { mode: "string" }).notNull(),
    preferences: text("preferences").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("child_profile_account_id_idx").on(table.accountId)],
);

// Stories package. Every Story belongs to a Series (a lone Story is a Series with one Chapter).
// A Story's starring children keep their first name, the uploaded photo (deleted right after the
// Avatar is derived) and the Avatar. Pages fill in as generation goes: text first, then images.

export const storySeries = pgTable("story_series", {
  id: text("id").primaryKey(),
  accountId: text("account_id")
    .notNull()
    .references(() => authUser.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  /**
   * A Remix's direct parent and first original Series. No foreign key: the attribution outlives
   * them, and reads "original no longer available" once they are gone or unpublished.
   */
  remixOf: text("remix_of"),
  remixOrigin: text("remix_origin"),
});

export const story = pgTable(
  "story",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id")
      .notNull()
      .references(() => authUser.id, { onDelete: "cascade" }),
    seriesId: text("series_id")
      .notNull()
      .references(() => storySeries.id, { onDelete: "cascade" }),
    chapter: integer("chapter").notNull(),
    /** How the Parent started it: from a Theme, their prompt, or their own text to paginate. */
    mode: text("mode", { enum: ["theme", "prompt", "own-text"] }).notNull(),
    /** The Theme's id in `theme` mode. */
    theme: text("theme"),
    /** The prompt, the Parent's own text, or what happens next in a Chapter. Empty for a Theme. */
    prompt: text("prompt").notNull(),
    /** Up to 3 characters described in text only, with no Avatar. */
    secondaryCharacters: text("secondary_characters").array().notNull().default([]),
    /** HD illustrations, when the Plan allowed it at creation. */
    hd: boolean("hd").notNull().default(false),
    length: text("length", { enum: ["short", "medium", "long"] }).notNull(),
    readingLevel: text("reading_level", { enum: ["3-5", "6-8", "9-12"] }).notNull(),
    illustrationStyle: text("illustration_style").notNull(),
    tone: text("tone").notNull(),
    language: text("language", { enum: ["fr", "en", "ar"] }).notNull(),
    status: text("status", { enum: ["queued", "generating", "ready", "failed"] }).notNull(),
    title: text("title"),
    credits: integer("credits").notNull(),
    spendId: text("spend_id").notNull(),
    /** AI cost of the generation in USD, summed over every call that reported one. */
    costUsd: doublePrecision("cost_usd").notNull().default(0),
    failure: text("failure"),
    /** While set and in the future, one runner owns the generation; others leave it alone. */
    leaseUntil: timestamp("lease_until", { withTimezone: true }),
    /** Which runner holds the lease: only it may write the generation's progress and outcome. */
    leaseToken: text("lease_token"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
  },
  (table) => [
    index("story_account_id_idx").on(table.accountId),
    uniqueIndex("story_series_chapter_idx").on(table.seriesId, table.chapter),
  ],
);

export const storyChild = pgTable(
  "story_child",
  {
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    /** Null once the Child Profile is deleted: the Story keeps the name it was written with. */
    childProfileId: text("child_profile_id").references(() => childProfile.id, {
      onDelete: "set null",
    }),
    firstName: text("first_name").notNull(),
    age: integer("age").notNull(),
    preferences: text("preferences").notNull(),
    photoKey: text("photo_key"),
    /** Shared by the Chapters that inherit it; its file goes with the last row naming it. */
    avatarKey: text("avatar_key"),
  },
  (table) => [primaryKey({ columns: [table.storyId, table.position] })],
);

export const storyPage = pgTable(
  "story_page",
  {
    storyId: text("story_id")
      .notNull()
      .references(() => story.id, { onDelete: "cascade" }),
    number: integer("number").notNull(),
    text: text("text").notNull(),
    illustration: text("illustration").notNull(),
    imageKey: text("image_key"),
  },
  (table) => [primaryKey({ columns: [table.storyId, table.number] })],
);

/**
 * A Story's narration (rendering package), added on demand by a Pro Parent and paid in Credits.
 * One per Story; it runs in the background like a generation (lease, retries), one audio file per
 * page, and refunds its Credits on final failure. Its audio files go with the Story.
 */
export const storyNarration = pgTable("story_narration", {
  storyId: text("story_id")
    .primaryKey()
    .references(() => story.id, { onDelete: "cascade" }),
  accountId: text("account_id")
    .notNull()
    .references(() => authUser.id, { onDelete: "cascade" }),
  status: text("status", { enum: ["queued", "generating", "ready", "failed"] }).notNull(),
  /** Pages read aloud so far, from page 1: a resumed run starts after them. */
  pagesDone: integer("pages_done").notNull().default(0),
  credits: integer("credits").notNull(),
  spendId: text("spend_id").notNull(),
  /** Speech cost in USD, summed over the pages read. */
  costUsd: doublePrecision("cost_usd").notNull().default(0),
  failure: text("failure"),
  leaseUntil: timestamp("lease_until", { withTimezone: true }),
  leaseToken: text("lease_token"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});
