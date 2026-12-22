// `npm run admin:first -- <email>`: makes an existing Account the first Admin. Refused once any
// Admin exists: after that, Admins grant admin from the panel (and are audited doing so).
import { existsSync } from "node:fs";
import { getDatabase } from "../src/packages/db/index";
import { createAccounts } from "../src/packages/identity/accounts";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const email = process.argv[2]?.trim();
if (!email) {
  console.error("Usage: npm run admin:first -- <email of an existing Account>");
  process.exit(1);
}
const granted = await createAccounts({ db: getDatabase() }).grantFirstAdmin(email);
console.log(
  granted
    ? `${email} is now the first Admin. Sign in, then set up 2FA at /admin.`
    : "Refused: an Admin already exists, or no Account has this email.",
);
process.exit(granted ? 0 : 1);
