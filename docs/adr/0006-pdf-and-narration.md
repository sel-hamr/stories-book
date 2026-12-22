# 6. PDF printed by headless Chrome; narration through OpenRouter's speech endpoint, on demand, per page

Status: accepted (2026-12-22, ticket #18, spec open questions 2 and 3)

## Context

A Parent downloads a Story as a PDF (watermarked on Free, clean when the Plan has the clean PDF feature) and Pro Parents listen to narration. Arabic must be shaped and laid out right-to-left in the PDF like in the reader. The owner asked for the choices a company of this kind would usually make, without a round of questions, so they are made here and can be revisited.

## Decision

**PDF**

- The PDF is the **screen PDF**: A4 landscape (297 × 210 mm), one sheet per Story page with the square illustration on the reading-start side and the text on the other, a cover (first illustration, title, cast, Chapter number) and an end page. This is the layout of the personalised-book market (Wonderbly, Hooray Heroes) and reads well on a phone, a laptop and a home printer.
- It is printed by **headless Chrome** (`puppeteer-core`, the `pdf` adapter) from an HTML document with every image and font inline, its scripts off and every network request blocked, at most two Chromes at once per server. Chrome shapes Arabic and lays out `dir="rtl"` text exactly as the reader does; PDF libraries (pdf-lib, PDFKit, react-pdf) don't shape Arabic reliably. Fonts are the app's own (Fraunces, IBM Plex Sans Arabic), embedded from `@fontsource`.
- **Watermark** on Free: a slim "Made with Stories Book" band at the foot of every sheet and a faint diagonal "Stories Book" mark across it (8% opacity), visible but not in the way of reading. Pro: none. The variant follows the Plan **at download time**, so going Pro gives a clean PDF of older Stories.
- A Story is final once ready, so each variant is printed once and **kept in storage** (`stories/<id>/pdf/<variant>`), deleted with the Story or the Account.
- **Not decided here** (Printed Book ticket): the print-ready PDF (bleed, CMYK, 300 dpi), the physical format, the unit printing cost against 249 MAD, and how several Chapters combine into one book. The screen layout is square-art-plus-text on purpose so a print layout can reuse it with bleed added.
- On Cloudflare Workers (ADR 0002) Chrome can't run in-process: the adapter moves to Cloudflare Browser Rendering (`@cloudflare/puppeteer`), same HTML, same interface.

**Narration**

- Provider: **ElevenLabs Multilingual v2 through OpenRouter** (`elevenlabs/eleven-multilingual-v2`, voice `matilda`), on OpenRouter's speech endpoint (`/api/v1/audio/speech`). Every AI call goes through OpenRouter (implementation-core.md), so speech is one more method on the AI adapter, `generateSpeech`, with the model and voice as code constants beside the text and image models. One key, one bill, one adapter to fake.
  - Why this model: ElevenLabs is the reference for audiobook-style narration, Multilingual v2 is its model built for long-form reading, and it reads French, English and Arabic from one voice, picking the language from the text. Checked live: clean MP3 in all three.
  - Cost: about $0.08 per 1000 characters (OpenRouter billed $0.00472 for 59), so a 16-page Story costs about $0.20 against 1 Credit. OpenRouter's speech endpoint streams audio and reports no cost, so the adapter estimates it from the characters read.
  - Alternatives behind the same constant: Gemini 3.8 Flash TTS (about ten times cheaper, follows style instructions, WAV only) or Eleven v3 (more expressive, same price). OpenAI's `gpt-4o-mini-tts` is not offered on OpenRouter's speech endpoint. The choice is revisited with the model evaluation (open question 1).
- **On demand**, from the reader of a finished Story, not chosen at creation: the Parent hears the Story first and pays only for one worth narrating, nothing has to be refunded when a Story fails, and old Stories can be narrated too. Creation stays one form with one cost.
- **Cost**: the admin-set `narration` Credit price (1 to start), debited when it is added; Pro only (the Plan's `narration` feature, Overrides apply). A Story is narrated once; a failed narration is refunded and may be tried again.
- It runs in the background like a generation (lease renewed before every speech call, 3 tries per page, the cron sweep resumes it), **one MP3 per page** (`stories/<id>/audio/<page>`), so pages play as soon as they are recorded and the reader can play the whole Story page by page, scrolling along. A failed narration deletes its pages before it is refunded. The audio route answers byte ranges (Safari needs them) and is revalidated on each play, since a retry records new audio at the same address.
- The speech cost in USD is recorded on the narration.

## Consequences

- Development needs Chrome on the machine (or `CHROME_PATH`) to download a PDF. Narration uses the same `OPENROUTER_API_KEY` as generation, and `AI_MODE=mock` gives a short tone per page. Story text goes to ElevenLabs (through OpenRouter, both in the United States); it is Story text, never a photo, so no new transfer consent is asked, but the privacy notice must name them for narration.
- The dashboard's AI cost doesn't include narration yet; it is stored per narration for when it does.
