# Stories Book: production spec

AI-generated personalised children's stories starring a **Parent**'s own children. This spec covers the full product, not an MVP. It covers **logic only**: visual UI design is a separate effort later.

It assembles the decisions charted on the [Wayfinder map (#1)](https://github.com/sel-hamr/stories-book/issues/1) and its tickets #2–#12. Vocabulary follows [`GLOSSARY.md`](../../GLOSSARY.md).

## Files

1. [README.md](./README.md): problem, solution, out of scope, open questions, further notes (this file)
2. [user-stories.md](./user-stories.md): the numbered user stories
3. [implementation-core.md](./implementation-core.md): stack, modules, Accounts, Child Profiles, Story creation, generation, Series, privacy
4. [implementation-commerce.md](./implementation-commerce.md): Plans, Credits, Subscriptions, payments, Printed Books
5. [implementation-public-admin.md](./implementation-public-admin.md): Public Stories, Reports, Remix, admin panel, notifications
6. [testing.md](./testing.md): test seam, adapters and fakes, what gets tested

## Problem Statement

Parents want bedtime and learning stories in which _their own_ children are the heroes, drawn the way they look, in the language the family speaks (French, English or Arabic). Existing products are either expensive printed personalised books ($40–60 each, fixed templates) or foreign AI story apps that can't be paid for from Morocco, rarely handle Arabic well, and are vague about what happens to a child's photo. A Moroccan parent has no local product they can pay for in MAD and trust with their child's picture.

## Solution

A web app where a Parent creates an **Account**, adds **Child Profiles**, and generates a **Story**: a book of 8, 12 or 16 illustrated pages starring their children through **Avatars** derived from a photo uploaded for that Story (the photo is deleted right after). A Story starts from a **Theme**, a prompt or the Parent's own text, in a chosen **Illustration Style**, **Tone**, reading level and Language. Generation is one shot in the background, and the result is final. Stories continue as **Chapters** of a **Series**.

Parents can read online, download a PDF, listen to narration (Pro), order a **Printed Book** printed and shipped by the business, and publish a Series as a **Public Story** that others can read and **Remix** with their own children.

Usage is metered in **Credits** under admin-editable, versioned **Plans** (Free and Pro to start), paid in MAD by card (Payzone), YouCan Pay as fallback, bank transfer with admin validation, or cash on delivery with a deposit for Printed Books. One **Admin** role runs payments, moderation, Printed Book orders, Plans, catalogues, Accounts, failed generations and a dashboard from an admin panel.

## Out of Scope

- **Darija** as a story or UI language.
- **Print-on-demand partners**: the business prints and ships Printed Books itself.
- **Visual UI design** of every screen. A throwaway, unjudged mockup lives on the `prototype/story-ui` branch (#8). It's a primary source, never merged.
- **Editing a finished Story**: no text edits, image regeneration, page reordering or deletion.
- **Automatic AI moderation on publish**: safety relies on the generation system prompt plus post-moderation.
- **Sub-roles for admins** (moderator, fulfilment, support).
- **Zero-data-retention routing** for AI calls.
- **Admin-selectable AI models**: models are code constants.
- **Voice cloning** or the Parent's own voice for narration.
- **Child sign-in**: children never have an Account.
- **Complex analytics charts**: the dashboard shows numbers with a small trend line.

## Open Questions

These were left unresolved on the map. Each becomes its own research or decision ticket when this spec is split, and it blocks only the implementation tickets that depend on it.

1. **Model evaluation**: test image and text models through the OpenRouter API (child consistency across pages, EN/FR/AR text quality, latency, cost per Story) before launch, and confirm the starting constants (`openai/gpt-image-2`, `anthropic/claude-sonnet-5.5`). The result feeds the Pro Credit allowance.
2. **TTS provider** for narration: which provider, how narration is generated (with the Story or on demand), its Credit cost, and how audio is stored. Resolved: ElevenLabs Multilingual v2 through OpenRouter, on demand from the reader, the admin-set narration Credits, one MP3 per page ([ADR 0006](../adr/0006-pdf-and-narration.md)).
3. **PDF generation**: screen PDF vs print-ready PDF, the physical format of a Printed Book, and the unit printing cost (checks the 249 MAD price). Also how several Chapters combine into one Printed Book. Partly resolved: the screen PDF is A4 landscape printed by headless Chrome ([ADR 0006](../adr/0006-pdf-and-narration.md)); Printed Book orders, pricing and multi-Chapter books are decided in [ADR 0007](../adr/0007-printed-books.md); the print-ready PDF, physical format and unit cost are still open.
4. **SEO and sharing** for Public Stories (indexable pages, share previews, child-name handling in metadata). Resolved: pages indexable, illustrations never; a generated share card with no Avatar; children by Pseudonym or chosen name in metadata ([ADR 0005](../adr/0005-public-stories-seo-and-privacy.md)).
5. **Hosting and deployment** (Vercel or other), object storage for images, audio, PDFs and receipts, and the background job runner for long generations.
6. **Observability and AI cost control** per Account (abuse limits, per-generation cost recording, alerting).
7. **Generation system prompt and content safety**: the rules that keep text and illustrations child-appropriate, since publishing has no automatic check.
8. **Email templates** (generation done, payments, order status, renewal reminders, moderation notices). The provider is resolved: Resend behind the Email adapter ([ADR 0001](../adr/0001-email-provider-resend.md)); verification, reset and email-change templates exist, the rest are still evolving.
9. **Build phases**: the order in which the implementation tickets ship.

## Further Notes

- **Market:** Morocco. Prices in MAD. AI costs are in USD and the dashboard shows both.
- **Language:** UI and Stories in French, English and Arabic. Arabic is right-to-left in the UI, the reader and the PDF. Story text is laid out by the app and never drawn inside illustrations, because image models render Arabic poorly.
- **Legal:** a prior declaration to the CNDP (law 09-08) is required before launch. Sending a child's photo to providers abroad needs the Parent's express consent. GDPR applies only if the EU is targeted, and COPPA likely doesn't apply, but its practices (written retention policy, security program) are adopted.
- **Gemini risk accepted:** Google's terms bar services likely used by under-18s. No model is ruled out, but the starting image model is OpenAI's, whose terms allow minors with parental consent.
- **Provisional numbers:** all prices, Credit allowances and Credit costs are starting values that an Admin edits without a deploy. Pro's margin is thin until model evaluation fixes the real cost per Story (about $0.66–1.17 with the models researched).
- **Research sources:** findings live on throwaway `research/*` branches linked from tickets #2–#6.
