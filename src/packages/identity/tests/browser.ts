import type { FakeEmail } from "../../email/testing";
import type { Identity } from "../index";

export const BASE_URL = "http://localhost:3000";

export interface Browser {
  /** POST a JSON body to an auth endpoint, e.g. `/sign-up/email`. */
  post(path: string, body: unknown): Promise<Response>;
  /** GET an auth endpoint path or a full link (as clicked from an email). Redirects are not followed. */
  get(pathOrUrl: string): Promise<Response>;
  /** The signed-in Account's email, or null when signed out. */
  signedInEmail(): Promise<string | null>;
  /** The signed-in Account's id, or null when signed out. */
  signedInId(): Promise<string | null>;
  /** The request headers a page would get from this browser (its cookies). */
  headers(): Headers;
}

/**
 * A tiny browser against the identity handler: keeps cookies between requests like a real one.
 * `languages` is its Accept-Language header; `cookies` are set before the first request.
 */
export function createBrowser(
  identity: Identity,
  options: { languages?: string; cookies?: Record<string, string> } = {},
): Browser {
  const cookies = new Map<string, string>(Object.entries(options.cookies ?? {}));
  const send = async (url: string, init: RequestInit) => {
    const headers = new Headers(init.headers);
    headers.set("origin", BASE_URL);
    if (options.languages) headers.set("accept-language", options.languages);
    if (cookies.size > 0) {
      headers.set("cookie", [...cookies].map(([name, value]) => `${name}=${value}`).join("; "));
    }
    const response = await identity.handler(new Request(url, { ...init, headers }));
    for (const line of response.headers.getSetCookie()) {
      const [pair = ""] = line.split(";");
      const separator = pair.indexOf("=");
      const name = pair.slice(0, separator);
      const value = pair.slice(separator + 1);
      if (value === "" || /max-age=0/i.test(line)) cookies.delete(name);
      else cookies.set(name, value);
    }
    return response;
  };
  const toUrl = (pathOrUrl: string) =>
    pathOrUrl.startsWith("http") ? pathOrUrl : `${BASE_URL}/api/auth${pathOrUrl}`;
  const signedInUser = async () => {
    const response = await send(toUrl("/get-session"), { method: "GET" });
    const session = (await response.json()) as { user: { id: string; email: string } } | null;
    return session?.user ?? null;
  };
  return {
    post: (path, body) =>
      send(toUrl(path), {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      }),
    get: (pathOrUrl) => send(toUrl(pathOrUrl), { method: "GET" }),
    async signedInEmail() {
      return (await signedInUser())?.email ?? null;
    },
    async signedInId() {
      return (await signedInUser())?.id ?? null;
    },
    headers() {
      const headers = new Headers({ origin: BASE_URL });
      headers.set("cookie", [...cookies].map(([name, value]) => `${name}=${value}`).join("; "));
      return headers;
    },
  };
}

/** The link in the latest email sent to an address whose subject matches. */
export function latestLink(email: FakeEmail, to: string, subject: RegExp): string {
  const message = email
    .sentTo(to)
    .filter((sent) => subject.test(sent.subject))
    .at(-1);
  if (!message) throw new Error(`No email to ${to} matching ${subject}`);
  const link = message.text?.match(/https?:\/\/\S+/)?.[0];
  if (!link) throw new Error(`The email "${message.subject}" has no link`);
  return link;
}
