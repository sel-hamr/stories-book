# Research: Competitors and dynamic plans

> **Verification pass, 2026-12-20.** I re-checked the earlier unverified brief (`outputs/.../task-4.md`) against live pages using `curl`, the `r.jina.ai` text proxy and Mintlify `.md`/`llms.txt` endpoints.
> - **VERIFIED** means I fetched that URL in this pass and the claim appears on it.
> - **UNVERIFIED** means I couldn't fetch it or it isn't on the page I fetched.
> - Prices are USD list prices as the pages showed them today. Pages may vary by region or A/B test.

## Answer

- **The market splits into two groups (VERIFIED).**
  - **Printed personalised books** charge per item. Wonderbly is "From $39.99 USD". Hooray Heroes sells avatar-based books with a full-page preview; one edition was $59.99 on sale.
  - **AI story apps** charge a monthly subscription with quotas. StoryBee is $7, $15 or $29 a month. Bedtimestory.ai is $4.99, $9.99 or $19.99 a month. Childbook.ai is $19, $29 or $99 a month. Oscar sells Premium in-app at $4.99 a month or $39.99 a year, plus coin packs.
  - Several apps add **credit top-ups** (Bedtimestory, Oscar coins, StoryBee referral credits) or **print** (Childbook print credit, StoryJumper) on top of the subscription.
- **The earlier brief got several facts wrong:**
  - Storybird is **$4.99/month**, not ~$8.99, and has a free Basic plan.
  - StoryJumper hardcover is **$27.99** and the PDF ebook **$2.99**, not ~$25 and ~$5.
  - Bedtimestory.ai offers **unlimited text stories** on every paid tier. Its limits are on "pop-up books".
  - On the Childbook.ai homepage I found **no free tier**: the word "free" appears 0 times.
  - StoryBee **printing is "coming soon"**, not live.
  - Lago **does now have native entitlements**, which the brief had left as an open question.
  - Stripe Entitlements does **not** simply grandfather feature changes. Its docs say product feature changes reach existing subscriptions at the start of the next billing period.
- **Features rivals actually compete on (VERIFIED):**
  - A character that stays consistent across pages, built from a photo (Childbook, Bedtimestory, Gemini).
  - Narration, including voice cloning (StoryBee, 39 languages) and recording your own voice (StoryJumper).
  - Multiple languages.
  - Editing and regenerating single pages or images (Childbook).
  - A public library or "publish" option (StoryBee, Bedtimestory, Storybird, StoryJumper).
  - Bedtimestory.ai advertises "Private mode — your stories stay yours".
- **Plan modelling (VERIFIED in the docs).** Autumn, Schematic, Orb and Lago all treat **features/entitlements** as data that is separate from price. They support **plan versions** (draft, then publish, then a migration you choose). Existing customers stay on the old version unless you migrate them. They also offer **per-customer overrides**, and **credit systems** where one balance pays for several features at different rates.
- **Recommendation (my inference):** build the small entitlement core ourselves (tables below) and use Stripe only for payment. Adopt **one credit balance with rates admins can edit**. Show customers simple numbers ("N stories / N narrations a month"), the way StoryBee does. Plan versions should not change once published, and migration is an explicit admin action.

## Competitor table

| Product | Personalisation | Themes / editing / continuation | Audio & languages | Free vs paid & price | Print | Community / public | Safety messaging | Status |
|---|---|---|---|---|---|---|---|---|
| **Wonderbly** (wonderbly.com) | Personalised for babies, kids, siblings, parents and others. Gift-led catalogue | Fixed catalogue: Christmas, search-and-find and similar. Not generative | — | Products "From $39.99 USD"; one item from $114.99. "$5 off first order" newsletter offer. Part of Penguin Random House; "13M readers", "since 2013" | Core product | None seen | None seen on homepage | Prices and catalogue VERIFIED. Free preview, avatar builder and languages UNVERIFIED |
| **Hooray Heroes** (hoorayheroes.com) | "Design your avatars". Any names entered | Fixed catalogue (family, pets, love books). "Preview all the pages" | — | Example: special edition $59.99 sale price / $79.99 regular. Shipping from $7.99 | Core product, "Printed in the USA" | None seen | None seen | VERIFIED (product page). Language coverage UNVERIFIED |
| **Oscar Stories** (oscarstories.com plus iOS app id1663618939) | Child is the hero; picks characters and professions; family members can be included | Morals (honesty, kindness and others), classic-tale worlds (Alice, Jungle Book), illustrations | Audiobook generation; "Available in multiple languages" (the App Store listing shows EN) | "Generate your first … for free". In-app: Monthly Premium $4.99, Annual $39.99, coin packs (30 coins $9.99, 70 $19.99) | Not seen | Not seen | Not seen (the company is Austrian, per press links) | VERIFIED (site and App Store page) |
| **Childbook.ai** | Characters from a description **or a photo**, consistent on every page; ready-made "templates" with your child as the hero | Rewrite text, regenerate single illustrations, edit layout and cover; "Illustrator" mode for your own text | Not seen on homepage | Hobby **$19/mo**: 20 books, 100 illustration credits, 32 pages, 50% credit rollover. Premium **$29**: 50 books, 250 credits, 40 pages, plus a $20 monthly print credit. Business **$99**: 200 books, 1,000 credits, commercial licence. No free tier mentioned | PDF export and printed copies; shipping extra | A "marketplace" path seen in image URLs (UNVERIFIED as a feature) | Not seen | VERIFIED (homepage pricing; /pricing returns 404) |
| **Bedtimestory.ai** | Child as hero from a prompt; "consistent character art across every adventure" | Prompt-based; "publish" option | "Read aloud". Languages not seen | "No credit card required" to start. **$4.99**: unlimited stories, 1 pop-up book/month. **$9.99**: 3. **$19.99**: 10. Credit-pack top-ups. "5 illustrations in every story". Claims 80k+ members | Not seen | Publish/share option; **Private mode** | "Private mode — your stories stay yours" | VERIFIED (/ and /pricing) |
| **StoryBee** (storybee.app, StoryBee Inc.) | Child's name; turns a photo of a child's drawing into a story; ages 2–13 adaptive | Genres, "exclusive themes", up to 6–16 chapters, storybook creation | **39 story languages**; AI narration; **voice cloning** (3, 10 or 25 voices); Yoto and Toniebox playback | Lite **$7**: 40 stories, 15 narrations. Hive **$15**: 50 and 30. Buzz **$29**: 90 and 60. Supreme yearly from $20.83/mo: 1,200 stories/yr, 800 audio. Archive caps 20, 80, 80 or unlimited. "Every story needs a plan". Referrals give 3 credits | "Printing is coming soon" | Public story library you can read without an account; community guidelines | Has a "What safety measures…" FAQ (answer not captured) | VERIFIED (/ and /pricing). The name is used by other products too |
| **Storybird** | Child writes; "unlimited artwork" from a library | Picture books, longform, comics, poetry; challenges | Not seen | **Free Basic** (reading and community; moderation tickets for sale). **Individual $4.99/mo** (yearly option). School plan from 10 students, billed annually. Family discount | PDF download (paid) | Publish publicly, library, community, featured on homepage | "Is my students' work safe?" FAQ; moderation; testimonial says "no ads" | VERIFIED (/pricing). COPPA wording UNVERIFIED |
| **StoryJumper** | Child writes; upload images; custom characters; voice narration by family | Full editor; multiple authors collaborate | Your own recorded narration | **Free** to create and share online. Hardcover **$27.99** (16 pages, +$0.70 per extra page). Paperback **$14.99** (+$0.40). Video book **$7.99**. PDF **$2.99**. Bulk discounts | Core way it makes money; digital proof before printing | "Massive library of public books" | Not on pages fetched | VERIFIED (/ and /main/prices). COPPA UNVERIFIED |
| **Gemini Storybook** (Google) | Describe a story; "draw inspiration from your own photos and files" | 10-page illustrated book, any art style | Read-aloud narration; "all languages Gemini is available" | Inside the Gemini app (pricing not on page) | No | Shareable (UNVERIFIED) | Not on page | VERIFIED (blog.google, 2025-08-05). "45+ languages" in the old brief is UNVERIFIED |
| Others (Readmio, Moshi, Storyberries, StoryWizard.ai, DIY GPTs) | — | — | — | — | — | — | — | UNVERIFIED, not checked |

**Patterns (my inference from the verified rows):**
1. AI apps limit **expensive outputs** (illustrations, narration, books, voice clones), not text. Bedtimestory gives unlimited stories, and StoryBee's narration caps are lower than its story caps.
2. Subscription plus top-up credits plus an optional print add-on is the main model (Bedtimestory, Childbook, Oscar).
3. Plans differ by **numeric limits** (prompt length, chapters, words, archive size, pages) as well as on/off features. Our model needs config values and quotas, not only flags.
4. Child-safety and privacy messaging is still thin. Only Bedtimestory's "Private mode" and StoryBee's safety FAQ are visible, so there is room to stand out.

## Recommended plan/entitlement data model

**What the vendor docs say:**

| Source | Verified finding |
|---|---|
| Stripe Entitlements (docs.stripe.com/billing/entitlements) | Features have unique lookup keys and are attached to Products. Stripe keeps Active Entitlements per customer. "Existing subscriptions will create active entitlements for any product feature changes at the start of the next billing period." Archived features still create entitlements on existing products. The page shows no quota or limit fields (that Stripe Entitlements are boolean-only is inferred). |
| Stripe Billing Credits | Credit grants are prepaid or promotional credits with `effective_at` and `expires_at`, voidable, and applied to **invoices** of matching currency. They are a billing-money construct, not an in-app quota. |
| Autumn (docs.useautumn.com) | Updating a product creates a **new version only if customers are on the current one**. Existing customers are grandfathered, and an admin clicks "Migrate Customers". On migration, usage carries over and fixed price changes apply from the next cycle. **Credit systems** are one balance with per-feature credit costs, and the code checks and tracks the *underlying feature*. Also offers rate changes, rollovers, top-ups and rewards. |
| Schematic | Every plan edit becomes a **draft version**. At publish you choose to migrate everyone, some companies, or none. Company overrides can be time-limited (trials). Use a custom plan for deals that differ throughout. Per-company plan audit trail. |
| Orb (llms.txt) | Plan version drafts, a default version, plan migrations (scheduled, started, completed, `action_needed`), credit systems, a prepurchase credit ledger, scoped credit blocks. |
| Lago | Native **Entitlements**: feature gates, privileges, allowances and quotas, per-subscription overrides, and `GET /subscriptions/{id}/entitlements`. Wallets and prepaid credits with expiry and top-ups. |

**Sketch (my inference, in line with the docs above):**

```text
feature           (key PK, kind: boolean|metered|config, unit, archived_at)
                  e.g. story.generate, story.illustration, story.audio, voice.clone,
                       avatar.photo, story.continue, book.print, library.publish,
                       config: max_pages, max_chapters, max_prompt_chars, archive_limit, profiles.max
plan              (id, key, name, is_public, sort_order, archived_at)
plan_version      (id, plan_id, version, status draft|published|retired, published_at, notes)
                  -- published versions never change; edits create a new draft (Schematic/Autumn pattern)
plan_price        (plan_version_id, interval month|year|one_time, currency, amount_minor, stripe_price_id)
plan_entitlement  (plan_version_id, feature_key, enabled, limit, reset_interval, config jsonb)
credit_rate       (feature_key, credits_per_unit, effective_from)   -- Autumn "changing credit rates"
credit_grant_rule (plan_version_id, credits, interval, rollover_pct, expires_after)  -- cf. Childbook 50% rollover
subscription      (account_id, plan_version_id, status, stripe_subscription_id, period_start/end)
plan_migration    (id, from_version, to_version, scope all|selected, effective now|renewal, status, created_by)
entitlement_override (account_id, feature_key, enabled, limit, config, reason, granted_by, expires_at)
credit_ledger     (account_id, delta, reason grant|topup|referral|spend|refund|expire|adjust,
                   feature_key, job_id, idempotency_key UNIQUE, expires_at)
admin_audit_log   (actor, entity, entity_id, before, after, created_at)
```

**Runtime:** one `entitlements` deep module (per AGENTS.md) exposing:
- `getEntitlements(accountId)`: merges the plan version with active overrides. Cache it, and clear the cache on publish or override.
- `check(accountId, featureKey, qty)`.
- `reserve` → `commit` / `release`, keyed by generation job, so a failed generation costs nothing.

Stripe handles checkout and invoices only. Webhooks update `subscription`, and our tables remain the single source of truth for what a customer can do. A new price means a new Stripe Price row on a new plan version.

## Verification status

**VERIFIED (fetched today):**
- **Competitor pages:**
  - wonderbly.com and a Wonderbly product page
  - hoorayheroes.com/collections/all and a product page
  - oscarstories.com and the iOS App Store listing id1663618939
  - childbook.ai (homepage pricing)
  - bedtimestory.ai and /pricing
  - storybee.app and /pricing
  - storybird.com/pricing
  - storyjumper.com and /main/prices
  - blog.google/products/gemini/storybooks/
- **Billing docs:**
  - docs.stripe.com/billing/entitlements
  - docs.stripe.com/billing/subscriptions/usage-based/billing-credits
  - docs.useautumn.com (welcome, versioning, credit-systems)
  - docs.schematichq.com (welcome, plan-versioning, overrides)
  - docs.withorb.com (overview, llms.txt index)
  - getlago.com/docs (llms.txt, entitlements, wallet overview)

**UNVERIFIED or failed:**
- childbook.ai/pricing returned **404**. Pricing came from the homepage.
- oscarstories.com/pricing returned **404**. Oscar's web prices weren't found; the App Store prices are US-store prices.
- **Wonderbly:** free preview, photo option, softcover vs hardcover and languages not seen.
- **Hooray Heroes:** language and market coverage not seen.
- **COPPA claims** for Storybird and StoryJumper weren't confirmed. I didn't fetch their privacy pages.
- **StoryBee:** the safety FAQ answer wasn't captured, and whether any free generation exists is unclear. The pricing FAQ says "Every story needs a plan".
- **Gemini Storybook:** price and limits, sharing behaviour, and the "45+ languages" claim are not confirmed.
- **Bedtimestory.ai:** languages not confirmed.
- Readmio, Moshi, Storyberries, StoryWizard.ai and Stigg weren't checked.
- **Orb:** its plan-versioning detail page path 404'd. The behaviour comes from webhook names in llms.txt.

**Corrections to the earlier brief:** Storybird price, StoryJumper prices, Bedtimestory's unlimited text, Childbook's missing free tier, StoryBee print status, Lago entitlements now native, and Stripe applying feature changes to existing subscriptions at the next period.

**Residual risks:**
- Prices may differ by region, currency or A/B test.
- Oscar's "5 coins $9.99" entry looks like a store data glitch.
- Proxy-rendered pages may hide content behind tabs, such as yearly prices.

## Open questions for the grilling

1. Business model: subscription only, subscription plus credit top-ups, or also print (per item, or a monthly print credit like Childbook)? Is print in v1?
2. What gets limited? Rivals limit illustrations, narration and books rather than text. Are text stories unlimited on paid plans, the way Bedtimestory does it?
3. Which unit do customers see: "stories/narrations per month" (StoryBee) or a single credit number? Internally, is it one credit balance with admin-set rates?
4. Is there a free tier at all? StoryBee requires a plan and Childbook shows none. If there is one, what does it cover (one story, no audio, no photo avatar), and how do we limit abuse (per account, per device, per child profile)?
5. Are photo-to-character and voice cloning in scope? What are the retention, consent and age-gating rules (links to issue #6)?
6. Public library or publishing: included, off by default, moderated? Do we market "private by default" as a selling point?
7. Do we limit numeric config per plan (pages, chapters, words, prompt length, archive size, child profiles)? Which ones should admins be able to edit?
8. Grandfathering policy: keep old versions forever, migrate at renewal with notice, or migrate immediately? Do usage balances carry over on migration (Autumn does carry them over)?
9. Do failed generations, regenerations and page edits cost credits? Do unused credits roll over (Childbook rolls over 50%), and do they expire?
10. Build or buy: our own tables plus Stripe, or Autumn, Schematic or Lago? Weigh lock-in, cost, self-hosting, and Stripe availability for a Morocco-based operator (issue on payments).
11. Admin workflow: who can publish a plan version? Is approval or audit required, and do we want scheduled publishing or A/B pricing?
