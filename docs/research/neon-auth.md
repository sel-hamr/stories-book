# Research: Neon Auth with Next.js

## Answer

**Yes, Neon Auth fits a Next.js App Router app that needs email and password (with verification and reset) plus Google sign-in.** Neon now sells it as "Managed Better Auth", and it is generally available. It is a hosted Better Auth 1.7.12 server. The user tables live in the `neon_auth` schema of your own Neon database. You add it to Next.js with `@neon/auth/next/server`, using `createNeonAuth()`, `auth.handler()`, `auth.middleware()` and `auth.getSession()`. It is free up to 60k monthly active users per project on the Free plan and up to 1M on Launch and Scale. The admin add-on is supported.

There are production caveats you must act on:
- **Google keys:** the built-in Google keys are for development only. You need your own Google credentials for production.
- **Email sender:** the shared sender `auth@mail.myneon.app` is for development only. Use custom SMTP or webhooks in production.
- **Verification method:** verification *links* need custom SMTP. Verification codes work with the shared sender.
- **Defaults:** email verification is off by default.
- **Password reset:** the SDK reset methods are "not fully supported yet". Neon says to use the Better Auth UI components for reset.
- **Missing features:** users can't change their email address, there's no MFA yet, and the admin add-on can't be customised yet.

**Recommendation: build our own Better Auth setup with Drizzle on Neon Postgres (inside our app) by default.** That gives us:
- full control of the schema and migrations;
- every Better Auth add-on and hook, including custom admin roles and access control;
- our own email provider;
- no auth limit tied to Neon's monthly-active-user caps.

Choose Neon's managed version only if it matters more to have nothing to run or upgrade, and to get auth that copies with each database branch (per-PR preview environments with real users). Both use the same Better Auth APIs, so switching later is mainly a server-setup change.

**Don't use Auth.js for new work.** Its own README now tells new projects to start with Better Auth. Its docs also steer people away from password login and leave password storage, reset and rate limiting for you to build.

**This repo has no server today.** `package.json` is a Vite + React 19 single-page app with no server, database or ORM, so any of these options means moving to Next.js first.

## Details

### Neon Auth (Managed Better Auth)
- **GA status:** "Managed Better Auth is generally available." [neon.com/docs/auth/roadmap](https://neon.com/docs/auth/roadmap)
- **Engine and SDK:** Neon runs Better Auth **1.7.12**. Use `@neon/auth` 0.8.1 or later; the older `@neondatabase/auth` still works. [neon.com/docs/auth/about](https://neon.com/docs/auth/about)
- **Where the tables live:** the `neon_auth` schema in your own database (`neon_auth.user`, `.account`, `.session`, `.verification`). You can query it with SQL. Neon's upgrades never touch `public` or your other schemas. [overview](https://neon.com/docs/auth/overview), [authentication-flow](https://neon.com/docs/auth/authentication-flow)
- **Next.js integration:**
  - `createNeonAuth({ baseUrl, cookies: { secret } })` goes in `lib/auth/server.ts`, and `auth.handler()` in `app/api/auth/[...path]/route.ts`.
  - `auth.middleware()` goes in `proxy.ts` (Next 16) or `middleware.ts` (earlier versions).
  - `auth.getSession()` works in Server Components, Server Actions and route handlers. It must sit inside `<Suspense>`, or the build fails.
  - [nextjs-server reference](https://neon.com/docs/auth/reference/nextjs-server)
- **Sessions:**
  - Sessions use HTTP-only cookies.
  - Session data is cached in a signed cookie (`NEON_AUTH_COOKIE_SECRET`, at least 32 characters; `sessionDataTtl` defaults to 300 seconds).
  - Sign-in goes through a proxy to the hosted auth service in the database's region.
  - Separate frontend and backend deployments are "not yet supported".
  - Sources: [nextjs-server](https://neon.com/docs/auth/reference/nextjs-server), [roadmap](https://neon.com/docs/auth/roadmap)
- **Email and password:**
  - Supported. Verification is off by default.
  - Verification works by code or by link; links need custom SMTP.
  - Reset links expire after 1 hour, and you can choose to sign the user out of all sessions after a reset.
  - "SDK methods for password reset (`resetPasswordForEmail`) are not fully supported yet. Use the UI components." The user-management page, however, mentions `requestPasswordReset()` and `resetPassword()`, so the docs disagree with each other.
  - Passwords are capped at 128 characters.
  - Email address changes are "not currently supported".
  - Sources: [email-verification](https://neon.com/docs/auth/guides/email-verification), [password-reset](https://neon.com/docs/auth/guides/password-reset), [user-management](https://neon.com/docs/auth/guides/user-management), [production-checklist](https://neon.com/docs/auth/production-checklist)
- **Google:**
  - On by default with keys shared across all Neon customers. Google's consent screen then shows Neon's name and logo, and the docs say these keys are for development and pre-production testing only.
  - In production, register `{NEON_AUTH_BASE_URL}/callback/google` with Google.
  - Each branch has its own auth URL, so OAuth credentials are set per branch.
  - Sources: [setup-oauth](https://neon.com/docs/auth/guides/setup-oauth), [overview](https://neon.com/docs/auth/overview)
- **Email sending:**
  - By default Neon sends from its shared SMTP address.
  - Custom SMTP (for example Resend) uses your sender address but keeps Neon's email templates.
  - For full control over the emails, use webhooks (`send.otp`, `send.magic_link`) and send through your own provider. There are no dashboard templates yet.
  - Sources: [production-checklist](https://neon.com/docs/auth/production-checklist#email-provider), [customize-emails](https://neon.com/docs/auth/guides/customize-emails)
- **Admin roles:**
  - The admin add-on is built in: create users, set roles, ban, revoke sessions, impersonate.
  - You make the first admin from the Console (Auth → Users → "Make admin").
  - Customising the add-on is "coming soon". The Organization add-on is only partly supported, and MFA is "coming soon".
  - Sources: [plugins/admin](https://neon.com/docs/auth/guides/plugins/admin), [roadmap](https://neon.com/docs/auth/roadmap)
- **Pricing and limits:**
  - Included in every plan, measured in monthly active users per project: Free up to 60,000; Launch up to 1M; Scale up to 1M (you can ask for more).
  - Only on AWS regions. It doesn't work while IP Allow or Private Networking is on.
  - Sources: [about#pricing](https://neon.com/docs/auth/about), [introduction/plans](https://neon.com/docs/introduction/plans)
- **Branching:** each branch copies the `neon_auth` schema, "including … hashed passwords", and gets its own auth URL. [branching-authentication](https://neon.com/docs/auth/branching-authentication)
- **Lock-in and migration:**
  - Neon has guides for moving *to* it (from Stack Auth, Supabase, SDK v0.1). The Supabase guide says existing password users "cannot migrate due to different hashing algorithms".
  - I found **no guide for exporting or moving off** Neon Auth.
  - The hashes do sit in `neon_auth.account` in your own database, so you can read them with SQL.

### Self-hosted Better Auth + Drizzle on Neon
- **Neon's own comparison:** with self-hosting you run `betterAuth()` in your app, create the tables with the Better Auth command-line tool and apply your own migrations. You can use any add-on or hook. "You send every email through your own provider." Cost is just your app's compute plus your database usage. [neon.com/docs/auth/about](https://neon.com/docs/auth/about)
- **Drizzle:** `drizzleAdapter(db, …)` from `@better-auth/drizzle-adapter`. Create the schema with `npx auth@latest generate`. [better-auth.com/docs/adapters/drizzle](https://www.better-auth.com/docs/adapters/drizzle)
- **Next.js:** `toNextJsHandler(auth)` for the route handler and the `nextCookies()` add-on for Server Actions. The docs recommend that `proxy.ts` only checks whether a session cookie exists. [better-auth.com/docs/integrations/next](https://www.better-auth.com/docs/integrations/next)
- **Email and password:**
  - You write the `sendVerificationEmail` and `sendResetPassword` functions yourself (any provider).
  - `requireEmailVerification` is available.
  - Passwords are hashed with scrypt by default, and you can swap in your own hashing.
  - [email-password](https://www.better-auth.com/docs/authentication/email-password)
- **Sessions:**
  - Sessions are stored in the database, with a `session_token` cookie. They expire after 7 days by default and extend after `updateAge`.
  - An optional signed `cookieCache` cuts database reads. While it's on, a revoked session can stay active until the cache expires.
  - [session-management](https://www.better-auth.com/docs/concepts/session-management)
- **Admin:** `admin` role or `adminUserIds`. Create the first admin with `npx auth@latest create-admin --role admin`. Supports set role, ban and impersonate. [plugins/admin](https://www.better-auth.com/docs/plugins/admin)

### Auth.js
- **Status:** the README says "Auth js is now part of Better Auth. We recommend new projects to start with Better Auth unless there are some very specific feature gaps (most notably stateless session management without a database)." [github.com/nextauthjs/next-auth README](https://github.com/nextauthjs/next-auth)
- **Maintenance:** the announcement is dated Sep 22, 2025. It says the Better Auth team now maintains and oversees Auth.js and will "keep addressing security patches and urgent issues". [better-auth.com/blog/authjs-joins-better-auth](https://www.better-auth.com/blog/authjs-joins-better-auth)
- **Passwords:** the docs recommend OAuth, magic links or passkeys "if possible". The Credentials provider "does not persist data", so you build hashing, rate limiting and password reset yourself. [authjs.dev/getting-started/authentication/credentials](https://authjs.dev/getting-started/authentication/credentials)

### Comparison

| | Neon Managed Better Auth | Self-hosted Better Auth + Drizzle | Auth.js |
|-|-|-|-|
| Sessions | Hosted service plus a signed cookie cache (300 s) | Database sessions, optional cookie cache | JWT or database |
| Tables | `neon_auth` schema, managed by Neon | Your schema, your migrations | Your adapter tables |
| Admin roles | Built-in admin add-on, no customisation yet | Full admin add-on and access control | Build it yourself |
| Email | Shared sender (dev), custom SMTP, or webhooks | Your own provider in code | Build it yourself (passwords) |
| Cost | Included; 60k / 1M monthly active users per project | Compute plus database | Free |
| Status | GA (Better Auth 1.7.12) | Active | Maintained by Better Auth team |
| Lock-in | Medium: Neon SDK, config in the Console, no export guide | Low | Low |

## Verification status
All the URLs below were actually fetched on 2026-12-20. Curl needed `--ssl-no-revoke` because of a Windows certificate revocation error, and Neon pages came from their `.md` versions.

- **VERIFIED:**
  - GA status, Better Auth 1.7.12, `@neon/auth` package and API names, `neon_auth` schema
  - Monthly-active-user limits, AWS-only availability, IP Allow and Private Networking restriction
  - Shared Google keys are development-only; shared SMTP sender
  - Verification links need custom SMTP; verification off by default; 1-hour reset links
  - Gaps: reset SDK not fully supported, no email change, MFA and admin customisation pending
  - Admin add-on and "Make admin"
  - Hashes stored in `neon_auth.account` and copied with branches
  - Supabase password users can't be migrated
  - Better Auth details: Drizzle adapter, Next.js integration, scrypt, sessions, admin
  - Auth.js README recommendation, Sep 2025 announcement, Credentials provider caveats
  - Repo's `package.json` shows a Vite + React app
- **Corrected from the brief:**
  - Neon Auth is GA, not unknown.
  - The package is `@neon/auth`.
  - The admin add-on *is* supported, but can't be customised yet.
  - Pricing is confirmed.
  - The Auth.js change dates from Sep 2025, not "late 2025". The README says "part of Better Auth" rather than "maintenance mode", though the blog's "security patches and urgent issues" means much the same.
- **UNVERIFIED:**
  - Whether Neon's managed version uses Better Auth's default scrypt, and so whether hashes copied from `neon_auth.account` would work in a self-hosted Better Auth. This is likely given it's the same engine, but no doc confirms it.
  - Any official way to export from Neon Auth or leave it. None was found.
  - Rate limits on the shared SMTP sender (only "rate limits" is mentioned, with no numbers).
  - Whether `requireEmailVerification` also applies to Google sign-ins on Neon.

## Open questions for the grilling
1. Are we really moving from Vite to Next.js App Router? Auth depends on that decision. Note that Neon also supports Vite + React directly, but separate frontend and backend deployments aren't supported yet.
2. How much do auth-aware preview branches per PR matter to us? That's the main reason to pick the managed version.
3. What roles do we need: only "admin vs user", or custom roles and permissions? Admin customisation on Neon is still "coming soon".
4. Which email provider and branding? On Neon: custom SMTP (Neon's templates) or webhooks (our templates). Self-hosted: any provider, in code.
5. Is MFA or changing email address needed at launch? Neither is available on Neon yet.
6. Will we ever need to leave Neon? If so, should we test copying `neon_auth.account` hashes into a self-hosted Better Auth before we commit?
7. How many users do we expect? The cap is 60k monthly active users per project on the Free plan.
8. Must auth tables sit next to our Drizzle schema (foreign keys from `public` to `neon_auth.user`), or is a separate schema owned by Neon acceptable?
