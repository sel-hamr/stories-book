# Research: Accepting payments in Morocco

*For GitHub issue sel-hamr/stories-book#4. I checked the claims against live sources on 2026-12-20 using `curl` and the `r.jina.ai` text proxy. payzone.ma blocks automated requests with a Cloudflare 403, so all Payzone evidence comes from Wayback Machine snapshots. Bing search was blocked, so I used DuckDuckGo instead.*

## Answer

**Recommendation: use a Moroccan acquirer that settles in MAD. Start with Payzone, keep YouCan Pay as the fast-start fallback, and add cash on delivery (COD) for printed books.**

**(a) Monthly and yearly subscriptions**
- **Payzone** is the only provider checked whose own pages list both "Paiements récurrents" and "Tokenisation des cartes" (saving a customer's card so it can be charged again).
  - Its developer docs list "Rebill a Transaction", "Cancel a Subscription" and "Subscription Types" endpoints, plus callbacks.
  - It onboards both companies (SARL) and auto-entrepreneurs.
- **YouCan Pay** is self-serve and easy to integrate: it charges 3.9% + 2 MAD on Moroccan cards and sends HMAC-signed webhooks. However, I found no recurring-charge or saved-card endpoint in its public API, so renewals would be an emailed or in-app "pay again" link.
- **CMI** saves cards for repeat buyers, but its e-commerce brochure lists "paiement récurrent" only as "à venir" (coming soon). Signing up also goes through a partner bank and requires a guarantee deposit.
- **Fallback if automatic renewal fails or is delayed:** sell prepaid monthly or yearly periods, keep subscription state in our own database, and send a payment link before each renewal.

**(b) One-off printed book orders**
- Card payment through the same provider, Payzone or YouCan Pay, plus **cash on delivery** through a courier.
- YouCan Pay also accepts cash at CashPlus agencies.
- Because the books are personalised, consider asking for prepayment or a deposit to limit losses from refused COD deliveries.

**Rule these out for MAD:**
- **Stripe:** Morocco isn't a supported business country.
- **Paddle:** sells software and digital products only, not physical goods.
- **Lemon Squeezy:** closed to new sign-ups and shutting down on 31 March 2027.
- **PayPal:** MAD isn't a PayPal transaction currency. It's fine as an extra option for international buyers.

## Comparison table

| Provider | Moroccan business can sign up | Charges in MAD | Recurring billing / saved cards | Physical goods | Fees (published) | Onboarding | Integration / webhooks |
|---|---|---|---|---|---|---|---|
| **Payzone** | Yes ✅ | Yes (UNVERIFIED but implied: local acquirer) | ✅ "Paiements récurrents", "Tokenisation des cartes", Rebill / Cancel Subscription API | Yes | Per-transaction fee, custom quote, no public rate ✅ | Company: articles of association, commercial register extract under 3 months old, business tax (patente) certificate, business bank certificate (RIB). Auto-entrepreneur: AE card, ID card (CIN), RIB, national register certificate ✅. Review in 48–72 h ✅ | Payment Page API, callbacks/notifications, refunds, 3DS v2 ✅ |
| **YouCan Pay** | Yes: residents with a Moroccan bank account or CashPlus access ✅ | Yes (`currency="MAD"`) ✅ | No public recurring or saved-card API found ❌. The "Recurring Charge" docs are for YouCan *apps billing*, a different product | Yes ✅ | 3.9% + 2 MAD on Moroccan cards, 4.9% + 2 MAD on international cards. 30% of volume held for 30 days. Withdrawal minimum 500 MAD; transfers take 4–10 business days ✅ | Individuals accepted per the FAQ ✅. Business-type requirements UNVERIFIED | Server-side tokenize, then yp.js form, then webhook. `X-YOUCANPAY-SIGNATURE` HMAC-SHA256 of the raw body ✅ |
| **CMI** (through a partner bank) | Yes ✅ | Yes (UNVERIFIED but implied) | Saves cards ✅; recurring "à venir" in the 2024 brochure ⚠️ | Yes | Not published | Merchant questionnaire, guarantee deposit, permanent direct-debit order, through a partner acquirer bank ✅ | Hosted payment page with hash-signed form posts, payment links (PaybyMail), refunds ✅ |
| **Stripe** | No: Morocco missing from the supported countries list ✅ | — | — | — | — | — | — |
| **Paddle** | Yes: Morocco not on the blocked list ✅ | No (UNVERIFIED) | Yes | No: "sale of physical goods… not a good fit" ✅ | 5% + 50¢ ✅ | — | — |
| **Lemon Squeezy** | No: sign-ups closed, shutting down 31 Mar 2027 ✅ | — | — | — | — | — | — |
| **PayPal** | Yes: MA has its own fee schedule ✅ | No: MAD isn't in the supported currencies list ✅ | Yes (in other currencies) | Yes | 4.40% + fixed fee for MA-domestic receipts. Withdrawal to a Moroccan bank: free above 2,000 MAD, otherwise 30 MAD ✅ | — | Standard PayPal API |
| **COD** | Yes | Yes | No | Yes | Courier fees (UNVERIFIED) | — | Courier API, if any (UNVERIFIED) |
| **CashPlus via YouCan Pay** | Yes ✅ | Yes | No | Yes | As YouCan Pay | — | YouCan Pay "CashPlus Gateway" endpoint ✅ |

## Details

**Stripe.** The global availability page lists Australia through the United States. Paystack-backed "Extended network" countries are Ghana, Kenya, Nigeria and South Africa. Morocco isn't on the list. [stripe.com/global] VERIFIED

**Lemon Squeezy.** The docs banner says: "Lemon Squeezy is no longer accepting new sign-ups and will shut down on March 31, 2027". The blog post (18 Nov 2026) says merchants must move to Stripe Managed Payments, which is "not available in every country Lemon Squeezy supports". [docs.lemonsqueezy.com/help/getting-started/supported-countries; lemonsqueezy.com/blog/saying-goodbye-to-lemon-squeezy] VERIFIED. **This corrects the original brief**, which treated Lemon Squeezy as a viable future channel for international customers.

**Paddle.** Morocco isn't on the list of unsupported countries. Paddle states: "If your company's primary offering is human services … or the sale of physical goods, Paddle is not a good fit", and it lists "Physical products" as prohibited. Pricing is 5% + 50¢. [paddle.com/help/…/which-countries-are-supported-by-paddle; …/what-am-i-not-allowed-to-sell-on-paddle; paddle.com/pricing] VERIFIED. That Paddle charges in a foreign currency, using up Moroccan cardholders' allowance for online spending abroad, is UNVERIFIED.

**PayPal.** The developer list of supported currencies has 22 entries (AUD … USD) and no MAD. The Moroccan business fees page shows 4.40% + a fixed fee for MA domestic receipts, and free withdrawals to a bank above 2,000 MAD (otherwise 30 MAD). [developer.paypal.com/docs/reports/reference/paypal-supported-currencies/; paypal.com/ma/business/paypal-business-fees] VERIFIED

**YouCan Pay.**
- The pricing is listed under "Pricing plans" on the home page.
- The FAQ covers card fees, the 30% hold for 30 days, the 500 MAD withdrawal minimum, eligibility for "everyone living in Morocco", and the 10 MAD minimum price.
- The payment flow is: server calls `POST https://youcanpay.com/api/tokenize` with `currency="MAD"`, the browser runs yp.js (with 3DS), YouCan Pay sends a webhook, and the server checks the transaction against the Transactions API.
- Webhooks carry an `X-YOUCANPAY-SIGNATURE` HMAC-SHA256 of the raw body, keyed with the private key. Webhooks can be managed through the API, and delivery history is kept.
- The `llms.txt` index lists no recurring or card-on-file endpoints under YouCan Pay. Its only "Recurring Charge" pages are under `apps/billing`.

[youcanpay.com (redirected from pay.youcan.shop); youcanpay.com/faq; docs.youcan.shop/youcan-pay/payment-flow; …/webhooks; docs.youcan.shop/llms.txt] VERIFIED. Note that `youcanpay.io` no longer resolves; the domain is now youcanpay.com.

**Payzone.**
- The FAQ (Wayback snapshot of 2026-03-02) lists "Paiements uniques • Paiements récurrents • Liens de paiement personnalisés", and "Tokenisation des cartes • Paiements en un clic".
- It gives the document lists for companies and auto-entrepreneurs, a 48–72 h review, and per-transaction pricing with volume discounts and quotes on request.
- The home page (snapshot of 2026-04-20) mentions "solutions de paiement récurrent", and the menu has a "Paiement Recurrent" product.
- The developer portal (snapshot of 2025-09-11) lists Payment Page API, Callbacks/Notifications, Rebill a Transaction, Cancel a Subscription, Subscription Operations, Subscription Types, and 3D Secure v2.

[web.archive.org snapshots of payzone.ma/faqs/, payzone.ma/, developers.payzone.ma/] VERIFIED via archive only. The live site returned a 403.

**CMI.**
- The e-merchant page describes a hosted payment page in Arabic, French and English, "L'enregistrement automatique des cartes bancaires" (automatic card saving), local and international cards, 3DS, and a merchant area with capture, refund, cancel and PaybyMail links.
- Signing up goes through "Nos acquéreurs partenaires" (partner banks). The required documents are a merchant questionnaire, a guarantee deposit, and a permanent irrevocable direct-debit order.
- The 2024 e-commerce brochure PDF says: "Autres avantages à venir : paiement en n fois, paiement récurrent" (coming soon: instalments, recurring payment). It also describes form posts signed with a hash and a security key.

[cmi.co.ma/fr/solutions-paiement-ecommerce; cmi.co.ma/sites/default/files/2024-09/cmi_solutions_livret_e-com.pdf] VERIFIED. Whether recurring billing has launched since 2024 is UNVERIFIED.

**Next.js integration pattern (design, not sourced).**
1. A route handler creates the payment server-side (YouCan `tokenize` or Payzone Payment Page API) using a secret key.
2. The client renders the hosted page or yp.js.
3. A webhook or callback route reads the raw body with `await req.text()`, verifies the HMAC in constant time, re-reads the transaction from the API, and then marks the order or subscription period paid, with idempotency keyed on the order ID.
4. Subscription state lives in our own database. A cron job either triggers Payzone rebill or sends payment links when the provider can't charge saved cards automatically.

**COD and couriers.** I didn't fetch any primary source. The claims that COD is common for Moroccan e-commerce and causes losses from refused deliveries are UNVERIFIED.

## Verification status

| Claim | Status | Source |
|---|---|---|
| Stripe doesn't support Moroccan businesses | VERIFIED | stripe.com/global |
| Lemon Squeezy closed to sign-ups, shutting down 31 Mar 2027 | VERIFIED | LS docs and blog |
| Paddle allows Moroccan sellers but not physical goods; 5% + 50¢ | VERIFIED | Paddle help and pricing |
| Paddle and LS charge in foreign currency and hit Moroccan cardholders' spending allowance | UNVERIFIED | — |
| PayPal doesn't support MAD | VERIFIED | PayPal developer currency list |
| PayPal MA receive fee 4.40% + fixed; withdrawal rules | VERIFIED | paypal.com/ma business fees |
| YouCan Pay fees, 30% hold, 500 MAD withdrawal minimum, eligibility | VERIFIED | youcanpay.com, /faq |
| YouCan Pay accepts MAD; tokenize → yp.js → webhook flow; HMAC header | VERIFIED | docs.youcan.shop |
| YouCan Pay has no recurring or card-on-file API | VERIFIED as absent from the public docs index (the provider may still offer it privately) | docs.youcan.shop/llms.txt |
| Payzone supports recurring payments and tokenisation | VERIFIED (archive) | Wayback payzone.ma/faqs, developers.payzone.ma |
| Payzone onboards auto-entrepreneurs and SARLs; 48–72 h | VERIFIED (archive) | Wayback payzone.ma/faqs |
| Payzone exact fee rates | UNVERIFIED (not published) | — |
| CMI saves cards; recurring was "coming soon" in 2024 | VERIFIED | cmi.co.ma page and brochure PDF |
| CMI requires a partner bank, deposit and direct-debit order | VERIFIED | cmi.co.ma e-commerce page |
| CMI fees, timelines, auto-entrepreneur eligibility | UNVERIFIED | — |
| Providers are licensed by Bank Al-Maghrib | UNVERIFIED | — |
| COD prevalence and refused-delivery rates; courier APIs | UNVERIFIED | — |
| Consumer-protection, data-protection (CNDP) and foreign-exchange rules from the original brief | UNVERIFIED | — |

## Open questions for the grilling

1. **Payzone:** does its recurring feature allow merchant-initiated charges on a saved card *without 3DS* each period for Moroccan cards? What are the actual fee rate, deposit or reserve, and payout delay? Is the live API still the same as the 2025 developer portal?
2. **YouCan Pay:** is there a private or beta card-on-file or recurring feature? If not, are we fine with renewal links sent from our app, given the 30% hold for 30 days on cash flow?
3. **CMI:** has recurring billing launched since the 2024 brochure, and which partner bank would sign us up?
4. **Business type:** are we a SARL or an auto-entrepreneur today? Auto-entrepreneur status has turnover caps that subscription plus book revenue could exceed.
5. **Printed books:** prepay only, a deposit, or full COD? Which courier, and does it offer an API and COD settlement terms?
6. **International buyers:** do we need a non-MAD channel at all? If so, it would be PayPal or Paddle for the digital subscription only, since Lemon Squeezy is no longer an option.
7. **Pricing:** do we keep one provider for both products, or Payzone for subscriptions and YouCan Pay or COD for books?
