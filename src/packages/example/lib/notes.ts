/**
 * Internal implementation. Not reachable from outside the package:
 * callers go through the entry point at `../index.ts`.
 */
import { asc } from "drizzle-orm";
import type { Clock } from "../../clock/index";
import type { Database } from "../../db/index";
import { exampleNote } from "../../db/schema";

export interface Note {
  body: string;
  createdAt: Date;
}

export interface NotesDependencies {
  db: Database;
  clock: Clock;
}

export interface Notes {
  add(body: string): Promise<Note>;
  list(): Promise<Note[]>;
}

function normalizeBody(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export function createNotes({ db, clock }: NotesDependencies): Notes {
  return {
    async add(raw) {
      const body = normalizeBody(raw);
      if (body.length === 0) throw new Error("A note needs some text");
      const [row] = await db
        .insert(exampleNote)
        .values({ body, createdAt: clock.now() })
        .returning({ body: exampleNote.body, createdAt: exampleNote.createdAt });
      if (!row) throw new Error("The note was not saved");
      return row;
    },
    list() {
      return db
        .select({ body: exampleNote.body, createdAt: exampleNote.createdAt })
        .from(exampleNote)
        .orderBy(asc(exampleNote.createdAt), asc(exampleNote.id));
    },
  };
}
