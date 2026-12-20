import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";
import * as schema from "./schema";

export type Schema = typeof schema;

/** A Drizzle database over the app schema, whatever the driver (node-postgres in the app, PGlite in tests). */
export type Database = PgDatabase<PgQueryResultHKT, Schema>;

let appDatabase: Database | undefined;

/** The app's database, connected from DATABASE_URL on first use. */
export function getDatabase(): Database {
  if (appDatabase) return appDatabase;
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  }
  appDatabase = drizzle(new Pool({ connectionString }), { schema });
  return appDatabase;
}
