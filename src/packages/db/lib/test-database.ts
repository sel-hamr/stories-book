import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleNodePg } from "drizzle-orm/node-postgres";
import { migrate as migrateNodePg } from "drizzle-orm/node-postgres/migrator";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { Client, Pool } from "pg";
import type { Database } from "./database";
import * as schema from "./schema";

const migrationsFolder = fileURLToPath(new URL("../migrations", import.meta.url));

export interface TestDatabase {
  db: Database;
  close(): Promise<void>;
}

/**
 * A fresh, fully migrated database for one test.
 * Default: an in-memory PGlite (real Postgres in WASM).
 * With TEST_DATABASE_URL set: a throwaway database on that Postgres server, dropped on close
 * (the URL's role needs CREATEDB).
 */
export function createTestDatabase(): Promise<TestDatabase> {
  const url = process.env.TEST_DATABASE_URL;
  return url ? createOnPostgres(url) : createOnPglite();
}

async function createOnPglite(): Promise<TestDatabase> {
  const client = new PGlite();
  const db = drizzlePglite(client, { schema });
  await migratePglite(db, { migrationsFolder });
  return { db, close: () => client.close() };
}

// A throwaway database (not a schema): drizzle-kit qualifies foreign keys with "public".
async function createOnPostgres(url: string): Promise<TestDatabase> {
  const databaseName = `test_${randomBytes(6).toString("hex")}`;
  const admin = new Client({ connectionString: url });
  await admin.connect();
  await admin.query(`CREATE DATABASE "${databaseName}"`);
  const testUrl = new URL(url);
  testUrl.pathname = `/${databaseName}`;
  const pool = new Pool({ connectionString: testUrl.toString() });
  const close = async () => {
    await pool.end();
    await admin.query(`DROP DATABASE "${databaseName}" WITH (FORCE)`);
    await admin.end();
  };
  const db = drizzleNodePg(pool, { schema });
  try {
    await migrateNodePg(db, { migrationsFolder });
  } catch (error) {
    // Leave no throwaway database or open connection behind when a migration fails.
    await close().catch(() => {});
    throw error;
  }
  return { db, close };
}
