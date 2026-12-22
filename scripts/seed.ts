// `npm run db:seed`: creates the test Accounts listed in the sign-in page's Test accounts box.
import { existsSync } from "node:fs";
import { getDatabase } from "../src/packages/db/index";
import { listTestAccounts, seedTestAccounts } from "../src/packages/identity/dev-login";
import { storageFromEnv } from "../src/packages/storage/index";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

if (process.env.NODE_ENV === "production") {
  console.error("Refusing to seed test Accounts in production.");
  process.exit(1);
}

const db = getDatabase();
await seedTestAccounts(db, storageFromEnv());
for (const account of await listTestAccounts(db)) {
  console.log(`${account.role}: ${account.name} <${account.email}>`);
}
process.exit(0);
