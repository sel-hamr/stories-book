# Stories Book

AI-generated, personalised children's stories. A Next.js (App Router) app.

## Develop

```bash
npm install
cp .env.example .env.local   # or run the setup wizard below
npm run db:migrate           # create the tables on DATABASE_URL
npm run db:seed              # create the test Accounts for the dev login box
npm run dev                  # http://localhost:3000
```

| Command                           | What it does                                                                                               |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `npm run dev`                     | Next.js dev server on http://localhost:3000.                                                               |
| `npm run check`                   | Typecheck, oxlint, biome, boundaries, token check and tests, in parallel. Must be green before committing. |
| `npm run fix`                     | Auto-fixes lint and formatting.                                                                            |
| `npm test`                        | Tests only (Vitest).                                                                                       |
| `npm run db:generate`             | New Drizzle migration after editing `src/packages/db/lib/schema.ts`.                                       |
| `npm run db:migrate`              | Applies migrations to `DATABASE_URL` (read from `.env.local`).                                             |
| `npm run db:seed`                 | Creates the seeded test Accounts. Refused when `NODE_ENV=production`.                                      |
| `npm run admin:first -- <email>`  | Makes an existing Account the first Admin. Refused once any Admin exists.                                  |
| `npm run build` / `npm run start` | `npm run check`, then `next build`; serve the production build.                                            |
| `npm run setup`                   | Interactive setup of real credentials (see below).                                                         |

Tests run on PGlite (in-memory Postgres) by default. Set `TEST_DATABASE_URL` to run them on a real
Postgres instead: each test gets a throwaway database there (the role needs `CREATEDB`).

## Environment

All settings are env vars, documented in [.env.example](./.env.example) and kept in `.env.local`
(gitignored, never commit it). The setup wizard walks you through every real credential and writes
`.env.local` for you:

```bash
npm run setup
```

This runs `scripts/setup-wizard.sh` with Git Bash on Windows, because plain `bash` there can start
WSL instead, which fails with `execvpe /bin/bash failed`.

It covers, in order: a Neon project and `DATABASE_URL` (then runs migrations and the seed),
`BETTER_AUTH_URL` and a generated `BETTER_AUTH_SECRET`, the Google OAuth client (redirect URI
`<BETTER_AUTH_URL>/api/auth/callback/google`), a Resend domain with its SPF/DKIM/DMARC records plus
the API key and sender, and the OpenRouter key. Re-running it keeps saved values on Enter.

Without real credentials you can still develop:

- **Email**: leave `RESEND_API_KEY` empty and emails (with their links) print to the server console.
- **`DEV_LOGIN=true`**: the sign-in page shows a "Test accounts" box; one click signs in as a seeded
  test Account, no password. The Test Admin opens the admin panel (`/admin`) without a TOTP code. Run `npm run db:seed` first. Never active in production, whatever the
  variable says.
- **`PAYMENTS_MODE=mock`**: checkouts open the mock checkout page `/dev/checkout/<id>` (start one at
  `/dev/checkout` while signed in). Its buttons (Pay success, Pay fail, Trigger renewal, Renewal fail)
  post signed webhooks through the real handler at `/api/payments/webhook`. Refused in production.

## Layout

- `src/app/`: Next.js routes (`layout.tsx`, `page.tsx`, global CSS).
- `src/packages/`: deep modules. Read [src/packages/README.md](./src/packages/README.md) first.
- `GLOSSARY.md`, `docs/`: domain vocabulary, specs and ADRs.
