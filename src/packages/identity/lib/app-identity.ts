import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDatabase } from "../../db/index";
import { authUser } from "../../db/schema";
import { emailFromEnv } from "../../email/index";
import { type AdminAccess, adminAccess } from "./admin-access";
import { createIdentity, type GoogleCredentials, type Identity } from "./identity";

let appIdentity: Identity | undefined;

function googleFromEnv(): GoogleCredentials | undefined {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && clientSecret ? { clientId, clientSecret } : undefined;
}

/** The app's identity, built on first use from DATABASE_URL, the email env, BETTER_AUTH_* and GOOGLE_*. */
export function getIdentity(): Identity {
  if (appIdentity) return appIdentity;
  const secret = process.env.BETTER_AUTH_SECRET;
  const baseURL = process.env.BETTER_AUTH_URL;
  if (!secret || !baseURL) {
    throw new Error("BETTER_AUTH_SECRET and BETTER_AUTH_URL must be set. See .env.example.");
  }
  appIdentity = createIdentity({
    db: getDatabase(),
    email: emailFromEnv(),
    baseURL,
    secret,
    google: googleFromEnv(),
  });
  return appIdentity;
}

/** Whether the sign-in pages offer "Continue with Google". */
export function googleSignInEnabled(): boolean {
  return googleFromEnv() !== undefined;
}

export interface SignedInAccount {
  id: string;
  name: string;
  email: string;
  /** An Admin (whether or not this session passed 2FA). */
  admin: boolean;
}

/** The Account signed in on the current request, or null. */
export async function currentAccount(): Promise<SignedInAccount | null> {
  // Read the request first: it marks the page as dynamic, so the build never builds the identity.
  const requestHeaders = await headers();
  const session = await getIdentity().api.getSession({ headers: requestHeaders });
  if (!session) return null;
  const [row] = await getDatabase()
    .select({ admin: authUser.admin })
    .from(authUser)
    .where(eq(authUser.id, session.user.id));
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    admin: row?.admin === true,
  };
}

/** Whether the current request may use the admin panel, or what stands in the way. */
export async function currentAdminAccess(): Promise<AdminAccess> {
  const requestHeaders = await headers();
  return adminAccess(getDatabase(), getIdentity(), requestHeaders);
}
