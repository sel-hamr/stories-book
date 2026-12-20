import { headers } from "next/headers";
import { getDatabase } from "../../db/index";
import { emailFromEnv } from "../../email/index";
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
}

/** The Account signed in on the current request, or null. */
export async function currentAccount(): Promise<SignedInAccount | null> {
  // Read the request first: it marks the page as dynamic, so the build never builds the identity.
  const requestHeaders = await headers();
  const session = await getIdentity().api.getSession({ headers: requestHeaders });
  return session
    ? { id: session.user.id, name: session.user.name, email: session.user.email }
    : null;
}
