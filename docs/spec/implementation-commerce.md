# Implementation decisions: commerce

## Plans and entitlements

- Plans are **data, not code**. An Admin edits them without a deploy. The entitlement core is built in-house. The payment provider only takes money, and **Subscription state lives in our DB** for every payment method.
- A **Plan** has **Plan Versions**: the Admin edits a draft, publishes it, and then migrates Accounts explicitly. An Account stays on its Plan Version until migrated.
- Each Plan Version holds:
  - price (MAD) per period (monthly, yearly),
  - monthly Credits (or one-time welcome Credits for Free),
  - features: HD illustrations, narration, clean PDF, Child Profile cap, allowed Story lengths, Printed Book discount.
- **Credit costs per action** are admin-editable (start: short Story 1, long Story 2, narration +1; medium to be set).
- **Overrides**: an Admin can change one Account's limits or Credits, departing from its Plan Version, with a reason.
- **Entitlement check** is a single question asked by every module: "what can this Account do now?" It resolves Plan Version + Overrides + Subscription status.

### Plan Version migration

- Manual: the Admin picks the Accounts to migrate and sees a preview of how many are affected.
- If the new price is higher, the Parents get an email and the change applies **30 days later**. Otherwise it is immediate.

### Starting values (provisional)

|                          | Free                         | Pro                          |
| ------------------------ | ---------------------------- | ---------------------------- |
| Price                    | 0                            | 99 MAD/month or 990 MAD/year |
| Credits                  | 2 welcome Credits, once only | 8 per month                  |
| Child Profiles           | 1                            | 4                            |
| HD, narration, clean PDF | No (watermarked PDF)         | Yes                          |
| Printed Book discount    | none                         | -15%                         |

- **Credit Pack**: 5 Credits for 59 MAD.
- **Printed Book**: 249 MAD + delivery. Unit printing cost still unknown.

## Credits

- One balance per Account, kept as a **ledger** of entries (grant, debit, refund, forfeit) so every movement is traceable.
- Two buckets: **Plan Credits** (reset monthly on the billing date, never roll over) and **Pack Credits** (Credit Packs and admin gifts, never reset).
- Spending takes Plan Credits first, then Pack Credits.
- A failed generation refunds to the buckets it came from.
- Admin **Credits gift**: unlimited, with a reason, behaves like a Credit Pack.
- The UI shows simple numbers ("about N stories a month").

## Subscriptions

- A Subscription is an Account's paid period on a Plan Version, monthly or yearly, either **auto-renewed** (card via Payzone) or **prepaid** (YouCan Pay fallback, bank transfer).
- **Upgrade** Free→Pro is immediate and grants the Plan Credits.
- **Voluntary downgrade or cancel** takes effect at the end of the paid period. No refunds, yearly included.
- **Card renewal fails**: 7-day grace period, 3 retries, an email each time, then downgrade to Free.
- **Prepaid period**: 7 days before expiry, an email with the RIB and an upload link (or a pay-again link). Unpaid at expiry → downgrade to Free.
- **On downgrade to Free**: Stories stay readable, Child Profiles above the cap become read-only, remaining Plan Credits are forfeited, Pack Credits are kept.
- **Ban** suspends the Subscription without renewal.

## Payment methods

Ruled out: Stripe (Morocco unsupported), Paddle (digital only), Lemon Squeezy (closing), PayPal (no MAD), CMI (no recurring yet).

### Payzone (primary, card)

- Card tokenisation and recurring billing for Pro subscriptions. Also one-off payments for Credit Packs and Printed Books.
- Webhooks update our DB. Each webhook is verified and handled idempotently.

### YouCan Pay (fallback)

- Self-serve, 3.9% + 2 MAD, HMAC-signed webhooks, CashPlus accepted. No recurring billing, so it's used only for **prepaid periods** and one-off purchases if Payzone fails us.

### Bank transfer (manual validation)

- Allowed for Pro (monthly or yearly), Credit Packs and Printed Books.
- The Parent sees the business's **RIB** and a **unique reference** (e.g. `SB-4F7K2`) to put in the transfer label. They upload a **screenshot or PDF of the receipt**, optionally with amount and date.
- The payment enters the Admin's **Pending payments** queue. The Admin **validates**, or **rejects with a reason**. The Parent is emailed either way. Promised turnaround: 24–48h.
- **Nothing is granted before validation**, so there's no provisional Pro.
- Receipts are stored privately (Admin only) and deleted **90 days after validation**. The reference and amount stay for accounting.

## Printed Books

- A Parent orders a Printed Book of a Story. One book may contain several Chapters of a Series (format and layout belong to the PDF open question).
- Price: Plan Version's Printed Book price, minus the Plan's discount, plus delivery.
- Payment: card, bank transfer, or **cash on delivery with a ~30% deposit paid online**, because books are personalised and can't be returned.
- Statuses: `Pending payment → Paid / Deposit paid (COD) → Printing → Shipped → Delivered`, plus `Cancelled` with a reason.
- **Shipped** requires a tracking number and a carrier (Amana, CTM…).
- Every status change emails the Parent.
- For COD, the Admin marks **Cash collected** on delivery. If the Parent refuses the parcel, the deposit is **not refunded**.
- The business prints and ships every book itself. No print-on-demand partner.
