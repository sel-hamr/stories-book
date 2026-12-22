import { twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

// Signing in with 2FA on answers `twoFactorRedirect`: the sign-in page then asks for the code.
export const authClient = createAuthClient({ plugins: [twoFactorClient()] });
