# Implementation decisions: core

## Stack and architecture

- **Next.js** app in this repo (the current Vite landing page moves into it), on **Neon Postgres** with **Drizzle**.
- **Better Auth, self-run** with Drizzle on Neon: email+password (with verification, reset, email change), Google sign-in, admin flag via its admin add-on, TOTP 2FA. Neon Auth was rejected (no email change or MFA, admin add-on not customisable). Auth.js is avoided (maintenance mode).
- All AI calls go through **OpenRouter**. The models are **code constants**, one for text, one for images and one for narration (start: `anthropic/claude-sonnet-5.5`, `openai/gpt-image-2` and `elevenlabs/eleven-multilingual-v2`). Switching means editing the constant and deploying, never an admin setting. No ZDR routing.
- **Deep modules** under `src/packages/` (see `src/packages/README.md`). The domain core never calls a vendor directly. It talks to five adapters: **AI**, **Payments**, **Email**, **Storage**, **Clock** (see [testing.md](./testing.md)).
- Long work (generation, renewals, expiry sweeps, receipt purge) runs as **background jobs**. The runner is an open question.

## Modules

| Module            | Owns                                                                             |
| ----------------- | -------------------------------------------------------------------------------- |
| **identity**      | Accounts, sessions, admin flag, 2FA, consents record, Account deletion and ban   |
| **children**      | Child Profiles and the Plan's Child Profile cap                                  |
| **stories**       | Story creation inputs, Series and Chapters, library, deletion, Avatars lifecycle |
| **catalogue**     | Themes, Illustration Styles, Tones: admin-managed, FR/EN/AR, retired not deleted |
| **generation**    | Generation jobs, AI adapter calls, progressive pages, failure refund             |
| **rendering**     | Reader data, PDF (watermarked or clean), narration audio                         |
| **billing**       | Plans, Plan Versions, Overrides, Credits ledger, Credit Packs, Subscriptions     |
| **payments**      | Payzone, YouCan Pay, bank transfers, Pending payments, webhooks                  |
| **printing**      | Printed Book orders and statuses                                                 |
| **library**       | Publishing, Pseudonyms, public browsing, Reports, review queue, Remix            |
| **admin**         | Admin actions, audit log, dashboard                                              |
| **notifications** | Every email the system sends                                                     |

Each module exposes a small entry point. Web routes and server actions are thin callers of these entry points.

## Accounts and consents

- Only the **Parent** signs in. Children never have an Account.
- On sign-up the Account goes on the current Free Plan Version and receives the Free welcome Credits.
- **Consents** are stored as separate records with type, timestamp, and the details shown: _personalisation_, _transfer abroad to a named provider_ (per photo upload), _publishing_ (per publish, listing the children's names). These are CNDP evidence and are never edited.
- **Deleting an Account** deletes everything it owns (Child Profiles, Stories, Avatars, Public Stories, files). Accounting records (payment references, amounts) are kept. Backups purge within 30 days.
- **Ban** (admin only): sign-in blocked, Subscription suspended without renewal, Public Stories hidden, nothing deleted, reversible, nothing refunded.

## Child Profiles

- Fields: first name, birth date, preferences (free text or tags).
- The number of Child Profiles that can star in new Stories is capped by the Plan (Free 1, Pro 4 to start). After a downgrade, profiles above the cap become read-only: kept, viewable, but unable to star in new Stories.

## Story creation

- Three **starting modes** on every Plan: **Theme**, **prompt**, **own text** (the AI paginates and illustrates the Parent's text).
- Inputs:
  - starring **Child Profiles** (1..cap),
  - up to **3 Secondary Characters** (text description, no Avatar),
  - **length**: short 8, medium 12, long 16 pages (allowed lengths are a Plan feature),
  - **reading level** 3–5, 6–8 or 9–12, defaulting from the youngest starring child's age and changeable,
  - **Illustration Style** and **Tone** from admin-managed lists,
  - **Language** FR/EN/AR, defaulting to the UI language,
  - one **photo per starring child**, uploaded for this Story.
- Before confirming, the Parent sees the **Credit cost** (by length) and must hold enough Credits. Narration is added later, from the reader ([ADR 0006](../adr/0006-pdf-and-narration.md)).
- On confirm: Credits are debited, the transfer-abroad consent is recorded, and a generation job is queued.

## Generation

- **One shot**: no review step. The job:
  1. derives one **Avatar** per photo with the image model, then **deletes the photo** immediately,
  2. generates the text and pagination with the text model under the **generation system prompt** (child-appropriate content, Tone, reading level, Language, Secondary Characters),
  3. generates one illustration per page, passing the Avatars as references and the Illustration Style, HD if the Plan allows it,
  4. narration is not part of generation: a Pro Parent adds it to a finished Story from the reader, as its own background job ([ADR 0006](../adr/0006-pdf-and-narration.md)).
- **Story text is never drawn in illustrations.** It goes in the page layout.
- Pages are stored and shown as they finish. The Story's status moves `queued → generating → ready` or `failed`.
- The Parent is notified (email and in-app) when the Story is ready.
- On **failure**, the job retries within limits. If it still fails, the Story is `failed`, the Credits are **refunded automatically**, and the job appears in the admin's failed Generations list.
- Each generation records its AI cost in USD for the dashboard.

## After generation

- A finished Story is **final**: no text edits, no illustration regeneration, no reordering or deleting pages.
- Reading online, PDF download (watermarked on Free, clean when the Plan has the feature), narration playback when present.
- Deleting a Story never refunds Credits.

## Series and Chapters

- Every Story belongs to a **Series**. A lone Story is a Series with one Chapter.
- **Continuing** creates a new Story as the next Chapter. It inherits the Child Profiles, their **Avatars**, Illustration Style, Tone and Language. The Parent writes the prompt for what happens next. Length can be chosen again.
- The Parent may **add** Child Profiles (uploading a photo only for the new child) or Secondary Characters. They **may not change** Illustration Style or Language.
- A Chapter costs Credits like any Story and has its own pages and PDF.
- Deleting a Chapter keeps the others, which stay ordered.
- The library groups Stories by Series.

## Retention

| Data                            | Kept until                                             |
| ------------------------------- | ------------------------------------------------------ |
| Child photo                     | Deleted right after Avatar derivation                  |
| Avatar                          | The last Chapter of its Series is deleted              |
| Bank transfer receipt           | 90 days after the decision (reference and amount kept) |
| Consent records, audit log      | Forever                                                |
| Everything of a deleted Account | Deleted at once, purged from backups within 30 days    |
