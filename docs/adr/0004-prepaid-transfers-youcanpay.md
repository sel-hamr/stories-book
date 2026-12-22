# 4. Bank transfers and YouCan Pay are Checkouts of their own method; prepaid periods are renewed by paying again

Status: accepted (2026-12-22, ticket #21)

## Context

Parents without a card pay by bank transfer, validated by hand by an Admin, or through YouCan Pay (card or CashPlus), which has no recurring billing. Both must fit the Checkout and Subscription model ADR 3 built for cards, and nothing may be granted before the money is confirmed.

## Decision

- Every payment is a **Checkout** with a `method` (`card`, `youcanpay`, `transfer`). A Subscription records the method of the Checkout that started it; `youcanpay` and `transfer` make a **Prepaid Period**, never charged.
- A **bank transfer** has no provider: its reference is ours (`SB-` and 5 characters with no 0/O/1/I), its page shows the RIB (`TRANSFER_HOLDER`, `TRANSFER_BANK`, `TRANSFER_RIB`). The Admin's decision is recorded as the Checkout's `payment.succeeded` or `payment.failed` event with the id `transfer:<reference>`, so one decision is all there is and the purchase is applied by the same code as a card payment, in the same transaction as the audit entry.
- Receipts are sniffed by their first bytes (PDF, PNG, JPEG, WebP; 10 MB), stored under a fresh key per upload (`receipts/<reference>/<time>`, so a late upload never replaces the file an Admin judged), served to Admins only as a download, and deleted by the renewal sweep 90 days after the decision, validation or rejection (a rejected receipt is not kept forever either), or at once with the Account. The `payment_transfer` row (reference, amounts, decision) is kept.
- A Pro transfer is not validated over a card Subscription started since: the Admin rejects it and refunds the money.
- A paid Pro Checkout that starts a Subscription (e.g. a renewal transfer validated after the Account went back to Free) starts it on the Pro Plan Version now on sale when that costs no more than was paid; a dearer one waits for the usual migration with 30 days' notice.
- **YouCan Pay** is a second `Payments` adapter, written from its official SDKs (`POST api/tokenize` with the private key, the hosted `payment-form/<token>`, `transaction.paid` / `transaction.failed` webhooks signed with HMAC-SHA256 of the body under the private key in `x-youcanpay-signature`). It has its own webhook route, `/api/payments/youcanpay`, and a webhook only applies to a Checkout of its own method.
- **Prepaid renewal**: 7 days before a Prepaid Period ends, the sweep claims the reminder for that period, starts a bank transfer Checkout for the next period (same Plan Version, period and price) and emails its reference, the RIB and the upload link (or a pay-again link when transfer is not set up). Paying a Pro Checkout by transfer or YouCan Pay while a Prepaid Period runs adds one period from its end; unpaid at the end, the Account goes back to Free with the `expired` reason.

## Consequences

The YouCan Pay adapter is checked against a fake of its documented API only; check it against the sandbox (`YOUCANPAY_SANDBOX=1`) before launch, especially the webhook's transaction fields. A Parent can't switch from card to a prepaid method (or back) while subscribed: they cancel, wait for the period to end, then pay the other way.
