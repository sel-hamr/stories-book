# Research: Child privacy and content safety rules

> Not legal advice. This is an engineering research brief for GitHub issue sel-hamr/stories-book#6, checked against live primary sources on **2026-12-20**. Most pages were fetched through the `r.jina.ai` text proxy. **VERIFIED** means the cited URL was fetched and the claim matches its text. **UNVERIFIED** means memory or inference only.

---

## Answer

1. **Morocco: Law 09-08 and the CNDP (the Moroccan data-protection authority) is the regime that applies, and the one that can block launch.**
   - **Declaration (VERIFIED).** Every processing operation needs a **prior declaration** to the CNDP, and the receipt (*récépissé*) is issued within 24 h. Within 8 days the CNDP can move a declared operation to prior authorisation if it sees "dangers manifestes".
   - **Prior authorisation (VERIFIED).** It is mandatory only for:
     - sensitive data: race or ethnicity, political, religious or philosophical opinion, union membership, health or genetic data;
     - use of data for another purpose;
     - offences data;
     - national ID-card numbers;
     - interconnection of files.

     A child's photo, first name and age are **not** on that list. So the baseline is a declaration, not an authorisation (inference).
   - **Transfers to US providers (VERIFIED).** The US is **not** on the CNDP list of adequate countries (Deliberation 236-2015). Art. 44 allows the transfer anyway if:
     - the data subject **consented expressly**; or
     - it is necessary to perform a contract with the data subject; or
     - the CNDP **expressly authorises** it on the basis of contractual clauses or binding corporate rules.
   - **Practical point (VERIFIED).** The CNDP's own procedure page says it grants a transfer authorisation only once the underlying processing has an approved declaration or authorisation. It also asks for proof of consent "le cas échéant" (where applicable) on form F118.
   - **No child-specific rule (VERIFIED).** Law 09-08 has no child or age article; a search for "mineur", "enfant" and "représentant légal" returned nothing. That the parent consents on the child's behalf is an inference.
2. **GDPR (EU) applies only if the app targets EU users (VERIFIED).** Recital 23 says being reachable from the EU, or using the operator's own language, is not enough. Using an EU language or currency together with the ability to order is a targeting signal. Art. 8 (the 13–16 consent age) covers only information-society services "offered directly to a child" where consent is the legal basis. A parent-operated app is arguably outside it (inference).
3. **COPPA (US children's privacy rule): probably out of scope, but the risk is real (VERIFIED text, inference on applying it).**
   - The amended rule (16 CFR 312) treats a photo containing a child's image, a first and last name, and facial templates as personal information.
   - It requires a **written data retention policy** (no indefinite retention) and a **written information security program**.
   - Foreign sites are covered if they are directed to US children or knowingly collect from them.
   - Public storybook pages hit several of the "directed to children" factors: subject matter, animated characters, child-oriented content.
4. **The hard blocker is confirmed: Google's Gemini API terms.** The "Gemini API Additional Terms of Service", effective 23 Mar 2026 (VERIFIED), say: *"You also will not use the Services as part of a website, application, or other service … that is directed towards or is likely to be accessed by individuals under the age of 18."*
   - A children's storybook app with public story pages is very likely "likely to be accessed" by under-18s.
   - **Treat Gemini, Nano Banana or any other Google model reached through AI Studio or the Gemini API as unusable for this product** unless counsel or Google says otherwise.
   - Going through OpenRouter does not avoid this. OpenRouter's terms make the customer "solely responsible for any violation … of applicable Model Terms" (VERIFIED).
   - Whether Vertex AI or Google Cloud terms differ was **not checked**.
5. **The other providers allow the use, with conditions (VERIFIED).**
   - **OpenAI:** the Services Agreement §3.3(c) forbids letting "minors … use OpenAI Services without consent from their parent or guardian". So minors are allowed with parental consent. The usage policies ban sexualising anyone under 18 and exposing minors to age-inappropriate content.
   - **Black Forest Labs (FLUX):** the developer terms §9 require "informed, documented consent of such person (or their lawful representative)" both to submit a person's image and for the intended distribution of the output. They also ban uploading images of people without consent. The usage policy bans biometric-processing purposes and any harmful depiction of minors.
   - **OpenRouter:** users must be 18 or older. OpenRouter does not train on inputs. Images are not persisted beyond routing. A DPA with EU standard contractual clauses (SCCs) exists. ZDR routing is available.
6. **Recommended design** (unchanged from the brief, now backed by sources):
   - Delete the photo right after the avatar is generated.
   - Get separate parental consents, each recorded: personalisation; the photo sent abroad to a named US provider; publishing.
   - Keep stories private by default and allow a first name or pseudonym only.
   - Use OpenAI or FLUX, not Google, for any step that touches the child's data or the published output.
   - Moderate in layers, add a report-and-takedown flow, and publish a written retention policy and security program.

---

## Obligations checklist

Legend: **M** = Morocco 09-08/CNDP · **G** = GDPR (only if it targets the EU) · **C** = COPPA (if triggered; otherwise best practice) · **P** = provider terms. ✅ = verified against a fetched source.

### Registration and transfers (M)
- [ ] ✅ File a **prior declaration** for each purpose: accounts, story generation, avatar generation, publishing. Use the forms on cndp.ma under "Notifier une déclaration".
- [ ] ✅ After the declaration receipt, file a **transfer request on form F118** for the US providers. Attach the processor clauses or DPA and proof of consent. The CNDP answers within 2 months, extendable once.
- [ ] ✅ Collect **express parental consent to the transfer** abroad (Art. 44). This is a lawful basis in itself. Whether the CNDP still expects F118 filed alongside it is ⚠ an open question.
- [ ] ✅ Put the **CNDP receipt or authorisation number** in the notice at collection (Art. 5(1)(d); CNDP "mentions types" template).
- [ ] ⚠ Prior authorisation is not needed for photo, name and age, unless the CNDP reclassifies under its 8-day power or treats the photo-to-avatar step as biometric.

### Consent
- [ ] ✅ **M** Law 09-08 Art. 4 requires consent "indubitablement donné" (unambiguous), unless an exception applies (contract, legitimate interest and others).
- [ ] ✅ **P (FLUX)** Keep "informed, documented consent" of the child's lawful representative covering both the upload **and the intended distribution** of the output.
- [ ] ✅ **P (OpenAI)** Get parent or guardian consent if a minor uses the service in any way.
- [ ] ✅ **C** Give parents a separate choice on disclosure to third parties unless the disclosure is integral to the service (§312.5(a)(2)). Verifiable-consent methods include a government ID checked against a face photo.
- [ ] Use unbundled, timestamped, versioned consents. Make the publish consent withdrawable, and unpublish immediately on withdrawal.

### Retention and deletion
- [ ] ✅ **M** Art. 3(1)(e): keep data no longer than its purpose needs. ✅ **C** §312.10: a written retention policy with a deletion timeframe, published in the notice; no indefinite retention.
- [ ] Photo: delete straight after generation. Avatar: keep for the life of the child profile. Published pages: purge them from the CDN, sitemap and OG images.
- [ ] ✅ **P** OpenAI keeps abuse-monitoring logs for up to 30 days by default; ZDR or Modified Abuse Monitoring needs approval. ✅ OpenRouter deletes inputs and outputs promptly unless prompt logging is on (DPA §4). ✅ Under ZDR, Google AI Studio endpoints are excluded. Google Vertex "Safety Retention" may keep flagged prompts for up to 90 days (from 18 Oct 2026).
- [ ] ✅ **P (FLUX consumer terms)** BFL gets a licence to **train on input and output** unless you opt out by emailing legal@blackforestlabs.ai. The opt-out only applies going forward. Use the **developer** terms or API and confirm training is off.

### Processor terms
- [ ] ✅ **M** Art. 23(2)–(4): choose processors with sufficient guarantees. Sign a written contract saying the processor acts only on instructions and is bound by security duties. The CNDP publishes a model security clause.
- [ ] ✅ OpenRouter DPA: model providers are subprocessors, and EU SCCs are incorporated for EEA transfers. ⚠ It does not mention Moroccan law, so check that it meets Art. 23(3) or add a rider.
- [ ] ⚠ Get or confirm DPAs with OpenAI, BFL, the hosting provider and the email provider. Not fetched.

### Privacy policy contents
- [ ] ✅ **M** Art. 5 requires the controller's identity, purposes, recipients, whether answers are mandatory, access and rectification rights, the CNDP receipt or authorisation details, and the risk on open networks (Art. 5(4)). The CNDP template also names recipients "au Maroc ou à l'étranger" (in Morocco or abroad).
- [ ] ✅ **M** Access, rectification and objection rights (Art. 7–9). Refusing them is fined 20k–200k MAD per infraction (Art. 53).
- [ ] **G** (if in scope) Art. 13 contents, plus erasure under Art. 17(1)(f) for data collected through Art. 8 services. **C** §312.4 notice contents and the retention policy.
- [ ] AI disclosure, an explanation of what publishing exposes, a report channel, and version history.

### Content safety
- [ ] Moderate input text, then output text, then images. Re-check with the strictest settings at publish time. Add a report button, an auto-hide rule, an admin queue and an audit log.
- [ ] ✅ **P (Google)** Don't try to bypass its safety filters. Irrelevant anyway if Google is excluded.
- [ ] ✅ **G/AI Act** The AI Act applies from 2 Aug 2026 (Art. 113). Whether Art. 50 labelling covers this deployer is ⚠ unchecked.

---

## Details (with citations)

### 1. Morocco: Law 09-08 and the CNDP
Sources fetched:
- https://www.cndp.ma/wp-content/uploads/2023/11/Loi-09-08-Fr.pdf (BO n° 5714, 5-3-2009)
- https://www.cndp.ma/notifier-une-declaration-type-de-declaration-formulaires/
- https://www.cndp.ma/notifier-une-demande-dautorisation-prealable/
- https://www.cndp.ma/notifier-une-demande-de-transfert-a-letranger/
- https://www.cndp.ma/wp-content/uploads/2023/12/deliberation-n-236-2015-18-12-2015.pdf
- https://www.cndp.ma/mentions-types/

| Claim | Status | Evidence |
|---|---|---|
| Scope: controller established in Morocco (Art. 2(2)(a)) | VERIFIED | Law PDF, Art. 2 |
| Principles: fair, specific purpose, not excessive, limited retention (Art. 3) | VERIFIED | Art. 3(1)(a)–(e) |
| Unambiguous consent, or exceptions: legal obligation, contract, vital interest, public interest, legitimate interest (Art. 4) | VERIFIED | Art. 4 |
| Notice contents, including CNDP receipt details (Art. 5(1)(d)) | VERIFIED | Art. 5 |
| Rights: access, rectification, objection (Art. 7, 8, 9) | VERIFIED | Article headings |
| "Sensitive data" = race/ethnicity, political, religious or philosophical opinions, union membership, health incl. genetic. Images and biometrics not listed | VERIFIED | Art. 1(3) |
| Prior-authorisation categories (Art. 12(1)) | VERIFIED | Art. 12 + CNDP authorisation page |
| Declaration receipt in 24 h; CNDP can require authorisation within 8 days | VERIFIED | CNDP declaration page |
| Processor contract duties (Art. 23(2)–(4)) | VERIFIED | Art. 23 |
| Transfers: adequacy list (Art. 43); derogations incl. express consent, contract, CNDP authorisation (Art. 44) | VERIFIED | Art. 43–44 + CNDP transfer page |
| Adequate list = EU/EEA states, Canada, UK, Switzerland. **US absent** | VERIFIED | Deliberation 236-2015 |
| Transfer authorisation only after the underlying processing is declared or authorised; form F118; 2-month delay | VERIFIED | CNDP transfer page |
| Penalties: no declaration 10k–100k MAD (Art. 52). Unlawful transfer 3 months–1 year prison and/or 20k–200k MAD (Art. 60). Several offences up to 300k MAD | VERIFIED | Art. 52–61 |
| No minors-specific provision | VERIFIED (search of law text) | No "mineur", "enfant" or "représentant légal" hits |
| Majority at 18 (Moudawana Art. 209); parent consents for the child | UNVERIFIED | Not fetched |
| Penal Code Art. 447-1 et seq. (image without consent) | UNVERIFIED | Not fetched |
| Law 09-08 reform bill status in Dec 2026 | UNVERIFIED | Search failed. The CNDP home page lists 2026 activity but nothing on a reform |
| Convention 108 membership | PARTLY | cndp.ma links "convention-108" pages; accession date not checked |

*Inference:* the "photo → stylised avatar" step is not listed sensitive data. But OpenRouter's privacy policy itself says "face cloning … extracting facial geometry … may constitute a faceprint". If the chosen image model does identity-preserving face cloning, the CNDP could see it as biometric. Ask the CNDP.

### 2. GDPR
Source: https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32016R0679 (fetched)
- Art. 3(2)(a)/(b) targeting or monitoring test, and the Recital 23 accessibility-vs-targeting wording. **VERIFIED.**
- Art. 8(1): age 16, with Member States allowed to go down to 13, "in relation to the offer of information society services directly to a child". Art. 8(2): "reasonable efforts to verify … taking into consideration available technology". **VERIFIED.**
- Recital 38 (children merit specific protection) and Recital 51 (photos are biometric only when processed by "specific technical means allowing the unique identification"). **VERIFIED.**
- Art. 17(1)(f): erasure for data collected under Art. 8(1). **VERIFIED.**
- Art. 27 representative, Art. 28 processor terms, Art. 35 DPIA, EDPB Guidelines 3/2018 and 05/2021. **UNVERIFIED** (not re-read).
- OpenRouter DPA incorporates the EU SCCs for EEA transfers. **VERIFIED** (https://openrouter.ai/data-processing-agreement).
- EU AI Act: applies from 2 Aug 2026 (Art. 113). **VERIFIED** (CELEX:32024R1689). Art. 50 content and whether it applies here: **UNVERIFIED**.

### 3. COPPA
Sources:
- https://www.ecfr.gov/current/title-16/chapter-I/subchapter-C/part-312 (fetched)
- https://www.ftc.gov/business-guidance/resources/complying-coppa-frequently-asked-questions (fetched)

- Personal information includes first and last name, "a photograph … where such file contains a child's image", and biometric identifiers including "facial templates; or faceprints". **VERIFIED** (§312.2).
- "Directed to children" factors: subject matter, visual content, animated characters, child-oriented activities, age of models, and more. **VERIFIED** (§312.2).
- Separate consent for third-party disclosure unless integral. **VERIFIED** (§312.5(a)(2)).
- A government-issued photo ID matched against a face image is an accepted verifiable-consent method. **VERIFIED** (§312.5(b)).
- Written information security program, evaluated at least annually. **VERIFIED** (§312.8(b)).
- Retention: only as long as reasonably necessary, never indefinitely, with a written retention policy published in the notice. **VERIFIED** (§312.10).
- Foreign operators are covered if directed to US children or knowingly collecting from them. **VERIFIED** (FAQ).
- Amendment effective date (23 Jun 2025) and compliance date (22 Apr 2026). **UNVERIFIED**: the FTC press-release fetch returned a generic page. The eCFR text already contains the amended provisions.
- Penalty amount per violation. **UNVERIFIED.**
- "Parent-provided data about own child is outside COPPA." **UNVERIFIED** interpretation. Note that the FAQ treats a photo of a child as personal information in its own right.

### 4. AI provider terms (decision-critical)

| Provider | Finding | Status | Source |
|---|---|---|---|
| Google Gemini API / AI Studio | User must be 18+. **Must not be used in an app "directed towards or is likely to be accessed by individuals under the age of 18."** "Professional or business purposes, not for consumer use." EEA, CH and UK users only via Paid Services. Unpaid tier data is used to improve Google products, with possible human review. Paid tier is not used for training and is covered by the DPA. Morocco is an available region. Must comply with the Prohibited Use Policy and not bypass safety filters | VERIFIED (terms effective 23 Mar 2026) | https://ai.google.dev/gemini-api/terms → aistudio.google.com/docs/terms; …/available-regions |
| Google Generative AI Prohibited Use Policy | Bans content related to child sexual abuse or exploitation, and "using personal data or biometrics without legally-required consent". Last modified 17 Dec 2024. **An update takes effect 5 Jan 2027**; the preview still contains the CSAE ban, and the rest was not diffed | VERIFIED | https://policies.google.com/terms/generative-ai/use-policy (+ /update) |
| Google image models | **Imagen is shut down** ("Use Nano Banana"), so the brief's `personGeneration` and Imagen claims are stale. Gemini image models add a SynthID watermark. No minors-image rule found on the image-generation page | VERIFIED | https://ai.google.dev/gemini-api/docs/imagen ; …/image-generation |
| OpenRouter | Users 18+ (terms updated 31 Aug 2026). Customer is responsible for violations of upstream Model Terms, and access can be suspended at a provider's request. "OpenRouter does not use your Inputs or Outputs for model training." Images are not persisted beyond routing, except for abuse, security, billing or legal needs. The biometric section names face cloning and puts consent on the customer. Prompt logging is opt-in and grants a broad licence. DPA with SCCs; model providers are subprocessors. ZDR via settings or `provider.zdr: true`, with a CSAM exception. ZDR removes first-party OpenAI and AI Studio endpoints. Google Vertex Safety Retention keeps flagged prompts for up to 90 days | VERIFIED | https://openrouter.ai/terms ; /privacy ; /data-processing-agreement ; /docs/guides/features/zdr ; /docs/guides/privacy/provider-logging |
| OpenAI | Usage policies (effective 17 Dec 2026) under "Keep young people safe": no sexualisation of anyone under 18 and no exposing minors to age-inappropriate content. The Services Agreement (eff. 1 Jan 2026) §3.3(c) forbids letting minors use the services without parent or guardian consent. Likeness: no use of "someone's likeness … without their consent in ways that could confuse authenticity". API data is not used for training by default. Abuse-monitoring logs are kept up to 30 days; ZDR and Modified Abuse Monitoring need approval | VERIFIED | https://openai.com/policies/usage-policies/ ; /policies/services-agreement/ ; platform.openai.com/docs/guides/your-data |
| Black Forest Labs (FLUX) | Users 18+. Consumer terms give BFL a training licence on input and output, with opt-out by email. Developer terms §9 require "informed, documented consent of such person (or their lawful representative)" for the upload **and** the distribution of the output, and §10 covers biometric data. Uploading images of people without consent is banned. Usage policy (rev. 4 Aug 2026) bans any content depicting minors in a sexual, violent or harmful manner, biometric-processing purposes, and removing C2PA or watermarks | VERIFIED | https://bfl.ai/legal/terms-of-service ; /developer-terms-of-service ; /usage-policy |

### 5. Moderation tooling

| Tool | Finding | Status |
|---|---|---|
| OpenAI Moderation (`omni-moderation-latest`) | Free; accepts text and images (up to 20 MB). **`sexual/minors` is text only**, as are harassment, hate and illicit. `sexual`, `violence` and `self-harm` work on text and images. Unsupported categories return 0 for image-only input. Never send suspected CSAM; approved organisations can use the separate **OpenAI CSAM Image Classifier**. Moderation can also run inline in Responses and Chat Completions | VERIFIED (https://platform.openai.com/docs/guides/moderation) |
| Gemini safety settings | Categories `harassment`, `hate_speech`, `sexually_explicit`, `dangerous_content`, `jailbreak`. Thresholds `off`, `block_only_high`, `block_medium_and_above`, `block_low_and_above`. **Filters are Off by default.** Built-in child-safety protections can't be adjusted. Filters act on probability, not severity. (The brief's `CIVIC_INTEGRITY` and uppercase enum names are outdated.) Moot if Google is excluded | VERIFIED (https://ai.google.dev/gemini-api/docs/safety-settings) |
| Llama Guard 4 | 12B and "natively multimodal". Hazard categories S1–S14 include **S4 Child Exploitation**, S10 Hate, S11 Self-Harm and S12 Sexual Content. Images are classified together with the prompt; it is "not designed to perform image-only classification" | VERIFIED (https://www.llama.com/docs/model-cards-and-prompt-formats/llama-guard-4/). The HF model card was blocked (HTTP 403) |
| Llama Guard custom categories / hosted availability on OpenRouter | — | UNVERIFIED |
| Google Cloud Vision SafeSearch | adult, spoof, medical, violence, racy likelihoods | VERIFIED (cloud.google.com/vision/docs/detecting-safe-search). Note it is a Google product but under separate Cloud terms, and the under-18 clause there is not checked |
| AWS Rekognition DetectModerationLabels | Exists, with a Custom Moderation adapter | VERIFIED (docs.aws.amazon.com/rekognition/latest/dg/moderation.html) |
| Azure AI Content Safety | Image analysis for sexual, violence, hate and self-harm with severity levels; Prompt Shields for injection; custom categories in preview | VERIFIED (learn.microsoft.com/…/content-safety/overview) |
| PhotoDNA / Thorn Safer; NCMEC reporting; Moroccan CSAM reporting duty | — | UNVERIFIED. OpenAI's usage policy confirms OpenAI itself reports to NCMEC |

Practical stack, as an inference:
1. Run OpenAI moderation on every text input and output.
2. Run OpenAI or Azure image moderation on the upload and on generated images.
3. Add an LLM rubric check or Llama Guard 4 (with text) for age-appropriateness. This is needed because the image moderators have **no minors category for images**.
4. Re-check at publish time, and back it with the report and takedown flow.

---

## Verification status

**Corrections to the unverified brief:**
- Google's under-18 clause is **confirmed verbatim** and still current (effective 23 Mar 2026). It is a hard blocker for Google models in this product. The brief's claim of "region limits on images of children" was **not** found. Imagen is **shut down**, so its `personGeneration` claims are obsolete.
- The brief's prior-authorisation categories are **confirmed**; a photo is not "sensitive". Art. 43/44 numbers and contents are **confirmed**. The penalties table is **confirmed**: 10k–100k MAD for no declaration, 20k–200k MAD plus prison for unlawful transfer, and up to 300k MAD for some offences.
- The adequacy list is **confirmed** to exclude the US (Deliberation 236-2015; EU/EEA states, CA, UK, CH).
- The brief's guess that the CNDP "prefers authorisation over consent" is **partly supported**. Consent is a stand-alone derogation, but the CNDP's F118 procedure asks for proof of consent "where applicable", which suggests it expects filings even when relying on consent.
- OpenAI moderation: **`sexual/minors` is text only**. The brief said coverage was "partial" and didn't flag this key gap.
- Gemini safety categories changed: `jailbreak` was added, `civic_integrity` is not listed, and the default is Off.
- **New findings:**
  - OpenAI's Services Agreement explicitly permits minors with parental consent.
  - BFL's developer terms require documented consent of the lawful representative for both the upload and the distribution.
  - BFL's consumer terms allow training unless you opt out.
  - OpenRouter's privacy policy treats "face cloning" as possible biometric processing.
  - From 18 Oct 2026, Google on Vertex via OpenRouter has 90-day Safety Retention.
  - Google's Prohibited Use Policy changes on 5 Jan 2027.

**Still UNVERIFIED:**
- Moudawana age of majority and parental representation.
- Penal Code Art. 447-1.
- Status of the Law 09-08 reform.
- Moroccan CSAM reporting duties.
- COPPA amendment dates and penalty amount.
- GDPR Art. 27/28/35 and EDPB guidance details.
- Scope of AI Act Art. 50.
- Llama Guard on OpenRouter.
- Google Vertex/Cloud terms for minors.
- OpenAI and BFL DPAs.
- Whether OpenRouter's DPA satisfies Law 09-08 Art. 23(3).
- Whether CNDP practice prefers a pseudonym or first name for minors.

**Method limits:** the text proxy may drop content. Bing search returned unusable redirect links, so the reform status could not be checked. huggingface.co returned HTTP 403.

---

## Open questions for the grilling

1. **Google exclusion:** do we accept that Gemini or Nano Banana cannot be used anywhere in this product, including the photo-to-avatar step? Or do we get written confirmation from Google, or check Vertex terms, first? Which model replaces it: OpenAI image, or FLUX via the BFL developer API?
2. **Audience:** is the product strictly parent-operated, with no child login and private pages? Or will children read published stories on the site? This drives Google's clause, COPPA "directed to children", and OpenAI's parental-consent condition.
3. **Avatar method:** does the chosen model do identity-preserving "face cloning"? OpenRouter flags that as possibly biometric. Could we avoid it, with a stylised, non-identifying avatar or a preset avatar builder with no photo at all?
4. **CNDP path:**
   - Who files the declaration and then F118, under which legal entity?
   - Do we rely on express consent alone (Art. 44), or also seek CNDP transfer authorisation?
   - Can we launch a private beta while F118 is pending (up to 2 + 2 months)?
5. **Lawful representative:** is one parent's consent enough under Moroccan family law for publishing the child's likeness and name? Do we need a takedown path for the other parent?
6. **Publishing scope:** first name or pseudonym only? Avatar shown publicly, or a generic character? Should public pages be noindex? A short public-page lifetime?
7. **EU targeting:** French UI, plus any EUR pricing or EU marketing, could trigger GDPR. Do we commit to MAD-only pricing and no EU marketing, or comply fully (EU representative, DPIA, SCCs)?
8. **Provider data settings:**
   - Account-level OpenRouter ZDR on, and no "Safety Retention" for Google?
   - Prompt logging off?
   - BFL training opt-out or developer terms confirmed?
   - OpenAI ZDR application?
9. **Moderation:** since no image classifier has a minors category, do we add Llama Guard 4 or an LLM rubric check on every generated image, plus human approval for public stories? What thresholds and target age band?
10. **Retention numbers:**
    - Photo: 0, deleted after generation.
    - Avatar or profile inactivity: N months?
    - Account-deletion window and backup window?
    - Moderation and report logs: how long?

    These must go in the published written retention policy.
11. **Parental verification:** email-only for private use, plus a stronger check (card or ID) before publishing?
12. **Reform watch:** who tracks the Law 09-08 reform and Google's 5 Jan 2027 policy update?
