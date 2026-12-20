# Testing decisions

## One seam

The whole domain is tested at **one seam**: the entry points of the domain modules under `src/packages/`, running against a **real Postgres** (Neon branch or local Postgres) with every outside system replaced by a fake adapter.

Web routes, server actions and UI components are thin callers of these entry points. They hold no logic, so they get no logic tests.

## Adapters

| Adapter      | Production                                                       | Test fake                                                                                                                         |
| ------------ | ---------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **AI**       | OpenRouter (text model + image model constants)                  | Returns fixed pages and images. Can be told to fail at a given step. Records the requests (to assert references, style, language) |
| **Payments** | Payzone, YouCan Pay                                              | Emits success, failure and renewal webhooks on demand                                                                             |
| **Email**    | The chosen email provider                                        | Collects sent emails for assertions                                                                                               |
| **Storage**  | Object storage for photos, Avatars, pages, audio, PDFs, receipts | In-memory store; asserts deletions                                                                                                |
| **Clock**    | Real time                                                        | Fixed and advanceable                                                                                                             |

The Clock makes the time rules testable: monthly Credit reset, 7-day grace and retries, 7-day prepaid reminder, 90-day receipt purge, 30-day price notice, end-of-period downgrade.

## What makes a good test

- It drives an **entry point** and asserts **observable behaviour**: return values, what another entry point now reports (balance, entitlements, Story status, queue contents), emails sent, files present or deleted.
- It never reaches into a module's internals or asserts on table rows directly.
- It reads like a user story: "a Pro Parent whose card fails three times is downgraded after 7 days and keeps Pack Credits".
- It survives refactoring inside a module.

## What gets tested

- **billing**: entitlement resolution (Plan Version + Overrides + Subscription), Credit spending order, monthly reset, forfeits on downgrade, gifts, Plan Version migration with the 30-day rule.
- **payments**: webhook handling (idempotent, verified), bank transfer validate/reject, nothing granted before validation, receipt purge.
- **stories + generation**: creation inputs and caps, photo deleted after Avatar, progressive pages, failure refund, Chapter inheritance and restrictions, deletion rules.
- **library**: publish consent, Pseudonym substitution, Report thresholds, hide/restore, Remix attribution chain, unpublish keeps Remixes.
- **printing**: order statuses, required tracking, COD deposit and Cash collected, pricing with Plan discount.
- **admin**: 2FA required, grant/revoke rules (never self), audit log with reasons, metadata-only access to private Stories, dashboard numbers.
- **identity**: Account deletion removes everything owned, ban effects and reversal, consent records.

## Prior art

The repo uses **Vitest** (`npm test`) and enforces package boundaries with dependency-cruiser: tests live in `<pkg>/tests/` and can import only entry points. That rule matches this seam. No domain tests exist yet. These will be the first.
