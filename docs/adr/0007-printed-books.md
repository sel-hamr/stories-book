# 7. Printed Books are orders of their own, paid through a Checkout; cash on delivery takes a 30% deposit online

Status: accepted (2026-12-22, ticket #22, spec open question 3 in part)

## Context

A Parent orders a Printed Book of a Story (or of several Chapters of its Series), pays by card, YouCan Pay, bank transfer, or cash on delivery with a deposit, and an Admin prints and ships it. The money side must reuse Checkouts (ADR 3, 4); the order has its own life after the money arrives.

## Decision

- A **`printing` package** owns orders (`printed_book`): its Chapters (one or more finished Chapters of one Series, in Series order), the delivery address, the price at the time of ordering and the status. The price never changes after ordering, whatever the Plan becomes.
- **Price**: the Plan Version's `printedBookPriceMinor` (249 MAD to start, a new admin-edited Plan Version field) minus the Plan's `printedBookDiscountPercent` (Overrides apply), plus delivery. Delivery is a code constant, **30 MAD** anywhere in Morocco, until a carrier's rates make it data. A book costs the same however many Chapters it holds, until the unit printing cost is known.
- **Payment** is one Checkout with the item `printed-book:<order>`, by any method Commerce offers. Paid (or validated by an Admin) → `Paid`, or `Deposit paid (COD)` for cash on delivery, in the transaction that records the payment, and the Parent is emailed. A payment for an order that no longer awaits one (cancelled, or paid by another checkout) is logged for a refund by hand.
- **Cash on delivery**: the deposit is about 30% of the total: the courier collects 70% of the total in whole dirhams and the rest is paid online (279 MAD → 84 MAD online, 195 MAD in cash; with the Pro discount 241.65 MAD → 72.65 MAD online, 169 MAD in cash). Delivered is reached only through **Cash collected**. A **refused parcel** cancels a shipped COD order with a reason and keeps the deposit: books are personalised and can't be resold.
- **Statuses**: `Pending payment` (shown as _Awaiting payment_, since a **Pending Payment** is a bank transfer awaiting an Admin) `→ Paid / Deposit paid → Printing → Shipped → Delivered`, or `Cancelled` with a reason from any open status. No step is skipped or taken twice. **Shipped** needs a carrier and a tracking number. Each change is audited with the Admin and emails the Parent in the language they ordered in; a cancellation tells the Admin what was paid online, to refund by hand (Payzone and YouCan Pay refunds are not automated).
- Orders and their address are the Account's and go with it; the payment Checkouts stay for accounting (ADR 3).

## Not decided here

- The **print file** (bleed, CMYK, 300 dpi), the book's physical format and the unit printing cost. The Admin prints from the Chapters' clean screen PDF meanwhile; giving Admins a download of an order's Chapters is a follow-up, since Admins otherwise see private Stories as metadata only, and a paid order is the Parent asking the business to read them.
