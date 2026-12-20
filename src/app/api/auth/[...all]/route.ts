import { getIdentity } from "../../../../packages/identity/server";

// Built on first request, so the app builds without auth env vars.
const handle = (request: Request) => getIdentity().handler(request);

export { handle as GET, handle as POST };
