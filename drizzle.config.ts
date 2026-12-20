import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

// drizzle-kit does not load Next.js env files itself.
if (existsSync(".env.local")) process.loadEnvFile(".env.local");

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/packages/db/lib/schema.ts",
  out: "./src/packages/db/migrations",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
