# 2. Hosting on Cloudflare; Story generation runs behind one seam

Status: accepted (2026-12-21, ticket #16)

## Context

The spec left hosting, object storage and the background job runner open (open question 5). A Story takes minutes to generate (Avatars, text, up to 16 illustrations), longer than a request.

## Decision

- The app runs on **Cloudflare** (Workers through `@opennextjs/cloudflare`), not Vercel. Neon stays the database, reached through Hyperdrive. Files go to **R2** behind the Storage adapter.
- Generation is one domain call, `stories.generate(storyId)`. It is resumable and idempotent: it claims the Story with a lease (renewed before every AI call, and only its holder may write the outcome, so a runner that lost it stops without notifying or refunding), skips work already done (Avatars, text, illustrated pages) and leaves finished Stories alone. Any runner can call it.
- Until the Cloudflare move, it runs in-process with Next's `after()` right after the Story is created, and a cron sweep (`POST /api/generation`, `CRON_SECRET`) resumes Stories whose runner stopped. On Cloudflare, a **Queue** consumer calls the same function.
- Each AI call is tried 3 times. Then the Story is `failed`, its photo deleted and its Credits refunded.
- Abuse limit: an Account has at most 2 Stories queued or generating at once.
- Not yet built: HD illustrations for Plans that allow them, and the admin's failed Generations list (the failure reason is stored on the Story for it). Each Story records its AI cost in USD. Final failures are logged with `console.error`; alerting comes later.
- The generation system prompt (`src/packages/stories/lib/prompts.ts`) is code: it carries the child-safety rules and treats the Parent's prompt as story material, never instructions. Image prompts always forbid drawn text. The model constants stay as they are until the model evaluation.

## Consequences

The Cloudflare setup (wrangler, OpenNext, R2 adapter, Queue consumer, Hyperdrive) is its own ticket. The filesystem Storage adapter can't run on Workers, so R2 must land before deploying there.
