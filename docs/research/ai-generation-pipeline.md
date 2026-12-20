# Research: AI generation pipeline on OpenRouter

## Answer

- **Default image model:** `google/gemini-nano-banana-3`, released on OpenRouter on 2026-12-08. Google now recommends it for new projects.
  - It costs $0.0336 per image at 1K, $0.0504 at 2K and $0.113 at 4K (Google list price, which OpenRouter charges with no markup).
  - It accepts up to 14 reference images per request, of which up to 4 can be characters, and offers `seed`, `aspect_ratio` and 1K–8K resolution.
  - Use it both to turn the child's photo into the Avatar and to draw each page, sending the approved Avatar plus a style reference with every page.
- **Premium image model:** `google/gemini-3-pro-image` ("Nano Banana Pro", now generally available). It costs $0.134 per image at 1K–2K and $0.24 at 4K. It supports 5 character references and 3 style references, and has the best text rendering and instruction following.
- **Models the brief recommended that should not be used:**
  - `google/gemini-2.5-flash-image` is deprecated and shuts down on 2027-03-15.
  - The `-preview` versions of the Pro and 3.1 Flash image models are superseded by their non-preview releases.
  - `gemini-3.1-flash-lite-image` only does 1K and is "not optimized for multiple reference inputs", so it's a poor fit for keeping the child consistent.
- **Story text:** a current Gemini Flash model with structured JSON output, for example `google/gemini-3.7-flash` at $0.75/M input and $3.75/M output tokens. Keep `anthropic/claude-sonnet-5.5` ($2/M in, $10/M out) in reserve if the Arabic isn't good enough. Put the story text in the page layout rather than inside the illustrations.
- **Blockers to resolve before building:**
  1. **Under-18 restriction.** Google's Gemini API Additional Terms and its Cloud Service Specific Terms for Generative AI both say you may not use the services in an app "directed towards or is likely to be accessed by individuals under the age of 18". OpenRouter's terms make us responsible for following each model's terms. A personalised children's book probably counts as "likely to be accessed" by children, which could rule out every Gemini model, text included, and not just the images. This needs a legal or product decision.
  2. **No strict zero data retention (ZDR) for Google image models.** Every Google image endpoint on OpenRouter is marked "Safety Retention": Google may keep prompts its classifiers flag for up to 90 days. Choosing "ZDR only" makes most Google models unavailable.
- **Cost per story (Nano Banana 3 at 2K, list price, assuming 20% of images are regenerated and adding OpenRouter's 5.5% card fee):** about **$0.66 for 8 pages** and **$1.17 for 16 pages**. Arithmetic is below.

## Details (with citations)

### 1. Image models on OpenRouter

Source: `https://openrouter.ai/api/v1/models`, `/api/v1/images/models`, and `/api/v1/images/models/{id}/endpoints`, all fetched 2026-12-20.

| Model ID | Created | Resolutions | References allowed | Output price (per token) | Providers | Status |
|---|---|---|---|---|---|---|
| `google/gemini-nano-banana-3` | 2026-12-08 | 1K/2K/4K/8K; transparent background | 0–14 | $30/M | Vertex, AI Studio | VERIFIED |
| `google/gemini-nano-banana-2.1` | 2026-10-06 | 1K/2K/4K | 0–14 | $30/M | Vertex (status −5, degraded), AI Studio | VERIFIED |
| `google/gemini-3.1-flash-image` (Nano Banana 2) | 2026-06-18 | 512/1K/2K/4K | 0–14 | $60/M | Vertex, AI Studio | VERIFIED |
| `google/gemini-3.1-flash-lite-image` | 2026-06-30 | 1K only | 0–14 | $30/M | Vertex, AI Studio | VERIFIED |
| `google/gemini-3-pro-image` (Nano Banana Pro) | 2026-06-18 | 1K/2K/4K | 0–14 | $120/M; input image $2/M | Vertex, AI Studio | VERIFIED |
| `google/gemini-2.5-flash-image` | 2025-10-07 | aspect ratio only | 0–3 | $30/M | Vertex | VERIFIED |
| `openai/gpt-image-2` | — | `size` in pixels, quality setting | 0–16 | $30/M output, $8/M input image | OpenAI | VERIFIED |

All the Gemini image endpoints are limited to one image per request (`n` max 1) and none of them stream.

**Google per-image list prices** (VERIFIED, from `https://ai.google.dev/gemini-api/docs/pricing.md.txt`):

| Model | 0.5K | 1K | 2K | 4K | 8K |
|---|---|---|---|---|---|
| Nano Banana 3 | — | 1,120 tokens = $0.0336 | 1,680 tokens = $0.0504 | 3,780 tokens = $0.113 | 11,340 tokens = $0.3402 |
| Nano Banana 2.1 | — | $0.0336 | $0.0504 | $0.113 | — |
| 3.1 Flash Image | 747 tokens = $0.045 | $0.067 | $0.101 | 2,520 tokens = $0.151 | — |
| 3.1 Flash Lite Image | — | $0.0336 | — | — | — |
| 3 Pro Image | — | 1,120 tokens = $0.134 (same up to 2K) | $0.134 | 2,000 tokens = $0.24 | — |
| 2.5 Flash Image | — | 1,290 tokens = $0.039 (up to 1024px) | — | — | — |

- Nano Banana 3 Batch pricing is half: $0.0168 per image at 1K and $0.0567 at 4K.
- For 3 Pro Image, each input image costs 560 tokens, or $0.0011.

**Deprecation** (VERIFIED, same pricing page): "Gemini 2.5 Flash Image … is deprecated and will be shut down on March 15, 2027; migrate to Gemini 3.1 Flash Lite Image."

**Price check against the brief:**
- 2.5 Flash Image at $0.039 per image: VERIFIED, but the model is deprecated.
- 3 Pro Image at $0.134 (1K/2K) and $0.24 (4K): VERIFIED.
- The brief's guess of `gemini-3.1-flash-image`: it exists, but it's now the previous generation.

### 2. Keeping the child consistent across pages

Source: `https://ai.google.dev/gemini-api/docs/image-generation.md.txt`, reference images section and Limitations.

- **Reference image limits (VERIFIED):**
  - Nano Banana 3, Nano Banana 2.1 and 3.1 Flash Image: up to 14 references, of which up to 10 objects and up to 4 characters.
  - 3 Pro Image: up to 6 objects, up to 5 characters and up to 3 style references.
  - 2.5 Flash Image works best with up to 3 input images.
- **Flash Lite (VERIFIED):** "Not optimized for multiple reference inputs or multi-turn sequential editing."
- **Text in images (VERIFIED):** "When generating text for an image, Gemini works best if you first generate the text and then ask for an image with the text."
- **Watermark (VERIFIED):** every generated image carries a SynthID watermark.
- **OpenRouter request shape (VERIFIED, `https://openrouter.ai/docs/guides/overview/multimodal/image-generation.md`):**
  - Endpoint: `POST /api/v1/images`.
  - References go in `input_references: [{type:"image_url", image_url:{url}}]`, either as HTTP(S) links or base64 `data:` URLs, with a global maximum of 16.
  - `seed` is supported where the model allows it.
- **How well consistency actually holds for a child's face across 8–16 pages:** UNVERIFIED. This needs a spike test.

### 3. Languages (French, English, Arabic)

- **Image models (VERIFIED, image-generation docs, Limitations):** best performance is listed for "EN, ar-EG, … fr-FR, …". Arabic is listed only as Egyptian Arabic (`ar-EG`).
- **Text model quality in each language:** UNVERIFIED. No benchmark was fetched, so this needs our own evaluation.
- **Text models on OpenRouter (VERIFIED prices, `/api/v1/models`):** all support structured output.

  | Model | Input per M tokens | Output per M tokens |
  |---|---|---|
  | `google/gemini-3.7-flash` | $0.75 | $3.75 |
  | `google/gemini-3.8-flash` | $0.825 | $4.125 |
  | `google/gemini-helium` | $1.5 | $7.5 |
  | `anthropic/claude-sonnet-5.5` | $2 | $10 |
  | `anthropic/claude-haiku-5.5` | $0.10 | $0.50 |

### 4. Latency

- **Estimates of 1–2 minutes (standard) and 2–4 minutes (HD):** UNVERIFIED. OpenRouter's endpoint data showed no latency figures (`latency_last_30m: null`).
- **Long outputs (VERIFIED, Google image docs):** "4K and 8K outputs at the high thinking level can take several minutes. Configure a client timeout of 300 seconds or higher."
- **Example timing (VERIFIED, OpenRouter image docs):** one `gpt-image-2` high-quality 16:9 image took 94 seconds and cost $0.13.
- **Async jobs (VERIFIED, OpenRouter image docs):** `POST /api/v1/images/jobs` returns `202` and is then polled. Jobs have a 15-minute limit and always return signed URLs. They fail with `400` under any ZDR setting, and with large inline base64 inputs. Since the photo and Avatar are inline references, under ZDR we must use the synchronous `POST /api/v1/images` and run pages in parallel ourselves.

### 5. Cost per story

All prices below are VERIFIED list prices. The page and image counts are assumptions.

- **Images per story:** N pages + 1 cover + 1 Avatar, so 10 for 8 pages and 18 for 16 pages.
- **Nano Banana 3 at 1K:** 10 × $0.0336 = $0.336; 18 × $0.0336 = $0.605.
- **Nano Banana 3 at 2K:** 10 × $0.0504 = $0.504; 18 × $0.0504 = $0.907.
- **3 Pro Image at 1K–2K:** 10 × $0.134 = $1.34; 18 × $0.134 = $2.41.
- **3 Pro Image at 4K:** 10 × $0.24 = $2.40; 18 × $0.24 = $4.32.
- **Reference inputs:** 2 per page.
  - On Pro: 560 tokens × $2/M = $0.0011 each, so 18 × 2 × $0.0011 ≈ $0.04.
  - On Nano Banana 3: the per-image input token count is UNVERIFIED. At the prompt price of $1.5/M it is likely under $0.06 per story.
- **Story text:** about 3k input and 4k output tokens on Gemini 3.7 Flash.
  - 3,000 × $0.75/M = $0.00225, and 4,000 × $3.75/M = $0.015, so about $0.02.
  - The token counts are an assumption.
- **OpenRouter fee (VERIFIED, `https://openrouter.ai/docs/faq.md`):** no markup on inference; 5.5% (minimum $0.80) on card credit purchases, 5% on crypto.
- **Totals for Nano Banana 3 at 2K with 20% regenerated images:**
  - 8 pages: ($0.504 × 1.2 + $0.02) × 1.055 ≈ **$0.66**
  - 16 pages: ($0.907 × 1.2 + $0.02) × 1.055 ≈ **$1.17**
- **Pro at 2K, same assumptions:** 8 pages ≈ (1.608 + 0.02) × 1.055 ≈ **$1.72**; 16 pages ≈ (2.89 + 0.02) × 1.055 ≈ **$3.07**.
- **Billing (VERIFIED):** image generation is all-or-nothing, so failed generations are not billed.

### 6. Rate limits

Source: `https://openrouter.ai/docs/api_reference/limits.md` (VERIFIED).

- OpenRouter publishes no fixed requests-per-minute limit for paid models. Instead:
  - **In-flight spending budget:** an estimated cost is held for each running request, including Image API requests. If the total doesn't fit, the request fails with `402` and `limit_source: openrouter_in_flight_budget`; the fix is to honour `Retry-After`.
  - **New accounts:** a temporary per-model RPM limit on some paid models for a few days after first adding credits.
  - **Free models (`:free`):** 20 requests per minute, and 50 or 1,000 per day.
  - **DDoS protection** via Cloudflare.
- "Making additional accounts or API keys will not affect your rate limits."

### 7. Content safety

- **Google (VERIFIED, `https://aistudio.google.com/docs/safety-settings.md`):**
  - Adjustable safety filters default to Off for Gemini 2.5 and later.
  - "built-in protections against core harms, such as content that endangers child safety … always blocked and cannot be adjusted."
- **Google abuse monitoring (VERIFIED, `https://aistudio.google.com/docs/usage-policies.md`):** prompts, context and outputs are retained for 55 days for abuse detection, with possible human review of flagged content.
- **OpenRouter (VERIFIED, `https://openrouter.ai/terms` and the ZDR doc):**
  - All inputs are screened for CSAM, including ZDR traffic, from the planned update of 2026-10-27.
  - Content flagged as potential CSAM may be retained and reported to NCMEC.
  - All Gemini image endpoints show `is_moderated: false`, meaning no OpenRouter-side moderation layer. `gpt-5.4-image-2` shows `is_moderated: true`.
- **Our own checks** (photo checks, prompt allowlists, output review): design recommendation, not sourced.

### 8. Data retention and ZDR

- **ZDR list (VERIFIED, `https://openrouter.ai/api/v1/endpoints/zdr`):** every Google image endpoint on the list is Vertex only and carries `safety_retention: true`. That covers Nano Banana 3, Nano Banana 2.1, 3.1 Flash Image, 3.1 Flash Lite Image, 3 Pro Image and 2.5 Flash Image.
- **Google Safety Retention (VERIFIED, `https://openrouter.ai/docs/guides/features/zdr.md`):**
  - From 2026-10-18 Google requires Safety Retention on Vertex.
  - Google may retain flagged prompts for up to 90 days for abuse monitoring, and does not train on them. These endpoints "don't meet a strict Zero Data Retention requirement".
  - "ZDR only" therefore makes most Google models unavailable.
  - Self-serve accounts allow Safety Retention by default.
  - With ZDR on, AI Studio endpoints are removed.
- **Bring-your-own-key option (VERIFIED, same doc):** with our own Google Cloud agreement that includes ZDR, we can declare ZDR on a BYOK key.
- **Output handling under ZDR (VERIFIED):** images come back inline as base64 (`b64_json`) rather than signed URLs. Signed URLs otherwise last 24 hours and the stored copy is deleted within the following day.
- **Google paid tier (VERIFIED, `https://aistudio.google.com/docs/terms.md`):** prompts and responses are not used to improve Google's products, and are logged "for a limited period of time" for misuse detection.
- **EEA, Switzerland and UK (VERIFIED, same terms):** "You may use only Paid Services when making API Clients available to users in the European Economic Area, Switzerland, or the United Kingdom."

### 9. Google terms on minors and images of children

- **Gemini API Additional Terms, effective 2026-03-23 (VERIFIED, `https://aistudio.google.com/docs/terms.md`, fetched via `ai.google.dev/gemini-api/terms`):** "You must be 18 years of age or older to use the APIs. You also will not use the Services as part of a website, application, or other service … that is directed towards or is likely to be accessed by individuals under the age of 18."
- **Google Cloud Service Specific Terms, Generative AI "Age Restrictions" (VERIFIED, `https://cloud.google.com/terms/service-terms`):** the same wording applies to Vertex: "Customer will not, and will not allow End Users to, use a Generative AI Service as part of a website, Customer Application, or other online service that is directed towards or is likely to be accessed by individuals under the age of 18."
  - The same document bans any image or data "depicting or derived from any individual(s) under the age of 18" for the **Custom Voice and Avatar Functionality**. That is a separate Vertex feature, not Nano Banana, but it shows Google's stance.
- **Generative AI Prohibited Use Policy (VERIFIED, `https://policies.google.com/terms/generative-ai/use-policy`):** prohibits "using personal data or biometrics without legally-required consent", along with child sexual abuse and exploitation content.
- **OpenRouter terms (VERIFIED, `https://openrouter.ai/terms`):** users must be 18 or older, and customers must "comply with the applicable terms for each Model (Model Terms)".
- **The brief's claim that "uploading images of children isn't supported in the EEA, UK and Switzerland":** UNVERIFIED and not found. The current image-generation docs, safety settings and available-regions pages contain no such statement. France and Morocco are both listed as available regions.

## Verification status

| Claim | Status | Source fetched |
|---|---|---|
| Model IDs, prices and reference limits in section 1 | VERIFIED | openrouter.ai `/api/v1/models`, `/api/v1/images/models`, `.../endpoints` |
| Per-image Google prices (Nano Banana 3, 2.1, 3.1 Flash, Flash Lite, Pro, 2.5 Flash) | VERIFIED | ai.google.dev/gemini-api/docs/pricing.md.txt |
| 2.5 Flash Image deprecated, shutdown 2027-03-15 | VERIFIED | same |
| Character and object reference limits, best-performing languages, SynthID | VERIFIED | ai.google.dev/gemini-api/docs/image-generation.md.txt |
| OpenRouter image API shape, response format, async jobs, all-or-nothing billing | VERIFIED | openrouter.ai/docs/guides/overview/multimodal/image-generation.md |
| ZDR, Safety Retention, Google endpoints all `safety_retention: true` | VERIFIED | openrouter.ai/docs/guides/features/zdr.md, /api/v1/endpoints/zdr |
| Rate limits and in-flight budget | VERIFIED | openrouter.ai/docs/api_reference/limits.md |
| 5.5% card fee, no inference markup | VERIFIED | openrouter.ai/docs/faq.md |
| Google under-18 bar (Gemini API and Vertex) | VERIFIED | aistudio.google.com/docs/terms.md; cloud.google.com/terms/service-terms |
| Google 55-day abuse-monitoring retention | VERIFIED | aistudio.google.com/docs/usage-policies.md |
| OpenRouter 18+ requirement, model-terms flow-down, CSAM screening | VERIFIED | openrouter.ai/terms |
| EEA, Switzerland, UK restriction on uploading child photos (brief) | UNVERIFIED / not found | — |
| Latency estimates | UNVERIFIED | — |
| French/English/Arabic text quality ranking | UNVERIFIED | — |
| Nano Banana 3 input-image token count | UNVERIFIED | — |
| How well the child's identity holds across pages | UNVERIFIED (needs a spike) | — |
| OpenAI image model terms on minors | UNVERIFIED (not fetched) | — |

## Open questions for the grilling

1. **Age restriction.** Is our app "directed towards or likely to be accessed by" under-18s? If a parent buys and receives a book meant for a child, Google's restriction plausibly applies to *all* Gemini models, text and image. Do we need legal sign-off, a direct Google agreement, or a non-Google model?
2. **Fallback if Google is ruled out.** Which non-Google image model is the fallback? Options include `openai/gpt-image-2` (up to 16 references, moderated) and others such as Seedream, FLUX or MAI. Their terms on minors still need checking.
3. **Retention.** Is Safety Retention acceptable for a child's photo (flagged prompts kept up to 90 days by Google, plus 55-day abuse logging on the Gemini API)? Or do we need strict ZDR through a BYOK Vertex key with our own ZDR agreement?
4. **The child's photo.** Should it be sent only once, to create the Avatar, with only the Avatar used as the reference after that? That would limit how often the biometric photo is exposed.
5. **Resolution.** Is 2K print resolution enough ($0.0504 per image on Nano Banana 3), or do we need 4K ($0.113)?
6. **Tiers.** Do we offer a premium tier on 3 Pro Image ($0.134–$0.24 per image) or keep a single model?
7. **Arabic.** The image model is optimised for `ar-EG` only. Do we commit to keeping all text in the layout and never in the illustration?
8. **Background jobs.** Under ZDR, OpenRouter's async image jobs are unavailable. Is our own job queue with parallel synchronous calls (300 s+ timeouts) acceptable?
9. **Budgets and spikes.** What spending cap per key and in-flight budget do we need to survive bursts of parallel page generation without `402`s?
