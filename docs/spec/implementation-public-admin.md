# Implementation decisions: public library, admin, notifications

## Publishing

- The unit published is the **whole Series** (or a lone Story). A Chapter added later to a published Series goes public with it.
- **Avatars are always visible** on a Public Story, because they appear in every illustration. There's no "hide Avatar" option.
- For each starring child the Parent picks **Pseudonym** (default) or real first name. The Pseudonym replaces the name throughout the text by plain substitution, with no AI.
- **Publishing consent** on every publish: a checkbox ("I am the guardian of these children and agree to them being public") listing the children's names, stored with a timestamp.
- Every Plan can publish, Free included.
- The owner can **unpublish** at any time.

## Moderation

- **Post-moderation**: a Story is public as soon as it's published. There's **no automatic AI check** on publish. Safety relies on the generation system prompt (open question).
- Every new Public Story enters the Admin **To review** queue, which blocks nothing. The Admin can **hide** it with a reason (the owner is emailed) or mark it reviewed. A hidden Story can be **restored**.
- **Reports**: anyone can report, signed in or not, with a reason: _inappropriate content_, _my child's picture without consent_, _other_.
  - **3 Reports** hide the Story automatically until an Admin reviews it.
  - A single _my child without consent_ Report hides it **immediately**.
  - Reports need basic abuse protection (rate limiting per visitor).

## Public library

- **Open without an Account**, read-only.
- Filters: Language, Theme, Tone, reading level. Title search. Sort: newest or most remixed.
- Only published, not-hidden Series from non-banned Accounts appear.
- SEO and share previews: see [ADR 0005](../adr/0005-public-stories-seo-and-privacy.md). Pages are indexable, illustrations never; the share card is generated, with no Avatar.

## Remix

- A signed-in Parent remixes a Public Story by picking their own Child Profiles and uploading photos, as for any Story.
- The Public Story's text enters in **own text** mode, with the original children's names (or Pseudonyms) recast to the remixer's children, and the AI re-illustrates everything.
- The remixer may change Illustration Style and Language. Costs Credits like a new Story. The result is final.
- Remixing a Series creates a **new Series from its first Chapter**. The remixer continues it with their own Chapters.
- **Remixes of Remixes** are allowed. Attribution stores and shows both the **first original** and the **direct parent**.
- If an original is unpublished or deleted, Remixes stay with their owners and attribution reads "original no longer available".
- A Remix is private until its owner publishes it under the same rules.
- "Most remixed" counts direct Remixes.

## Admin panel

### Access

- One role, **Admin**: a normal Account with an admin flag and every admin power. No sub-roles.
- **TOTP 2FA is mandatory** for Admins.
- The first Admin is seeded from code or the DB. After that, any Admin can grant or revoke admin on any Account except their own, so at least one Admin always remains.

### Audit log

- Every admin action is logged (who, when, what, before/after) and never deleted.
- A written **reason** is required for: ban, Credits gift, Override, hiding or restoring a Public Story, rejecting a payment, cancelling a Printed Book order.

### Areas

1. **Pending payments**: bank transfer receipts. Validate, or reject with a reason.
2. **To review + Reports**: hide or restore Public Stories with a reason.
3. **Printed Book orders**: move through statuses, tracking and carrier, Cash collected.
4. **Plans**: Plans, Plan Versions (draft, publish, migrate with preview), Credit Packs, Credit costs per action, per-Account Overrides.
5. **Catalogues**: Themes, Illustration Styles, Tones (create, edit, retire, translated into FR/EN/AR).
6. **Accounts**: lookup, Credits gift, ban/unban, deletion, grant/revoke admin.
7. **Generations**: failed jobs, with refund.
8. **Dashboard**: sign-ups, active Pro Accounts, revenue (MAD) by payment method, AI cost (USD) and margin, Stories generated, generation failure rate, Printed Books by status, queue sizes (payments, reviews, reports). Periods 7 days, 30 days, 12 months. Numbers plus a small trend line.

### Privacy

- Admins see only **metadata** of private Stories (title, status, date, Credits). Content is visible only for Public Stories or when the Parent shares a Story with support.

## Notifications

Emails go through the Email adapter. They're sent in the Account's UI language:

- email verification, password reset, email change
- Story ready; generation failed and refunded
- bank transfer validated, or rejected with the reason
- prepaid period expiring in 7 days
- card renewal failed (each retry), downgraded to Free
- Plan Version price increase, 30 days ahead
- Printed Book status change (with tracking on Shipped)
- Public Story hidden by an Admin, with the reason

In-app notification on Story ready as well.
