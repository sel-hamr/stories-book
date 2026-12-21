# 3. Card payments through Payzone; Subscriptions renewed by our own sweep

Status: accepted (2026-12-21, ticket #20)

## Context

Pro (monthly or yearly) and Credit Packs are paid by card. The spec keeps Subscription state in our database and names Payzone as the card provider. Payzone's developer site blocks scripted access; its archived docs (developers.payzone.ma, 2025) show PayXpert's Connect2Pay Payment Page API: `POST /payment/prepare`, `GET /payment/{merchantToken}/status`, `POST /transaction/{id}/rebill`, callbacks to `ctrlCallbackURL`, HTTP Basic auth.

## Decision

- Everything is built and tested against the Payments interface with `PAYMENTS_MODE=mock` and a fake. Payzone is one more adapter behind it (`PAYZONE_ORIGINATOR`, `PAYZONE_PASSWORD`).
- A Payzone callback is **never trusted as sent**: the adapter takes its merchant token and re-reads the payment status from Payzone with our credentials. An unknown token is rejected like a bad signature. The event id is Payzone's transaction id, so replays are duplicates.
- Payzone's own subscription offers are not used. Our cron sweep (`POST /api/payments/renewals`, `CRON_SECRET`) charges renewals by **rebilling the first successful transaction**, so the billing date, retries, grace and downgrade live in one place for every method.
- A paid event and its effect (Pro with Plan Credits, Pack Credits, a renewal) are written in **one transaction**: a replay or a second success for the same checkout grants nothing.
- Card renewal failure: charged on the billing date, then retried on days 2, 4 and 6 (3 retries), one email per failed charge, Free on day 7. Cancel ends Pro at the end of the paid period. Plan Credits reset on each monthly billing date, yearly included.

## Consequences

The Payzone adapter is written from archived docs and must be checked against a Payzone sandbox before launch (response fields, whether rebill needs 3DS for Moroccan cards). Dashboard numbers (active Pro, card revenue) are exposed by `Commerce.dashboard` until the admin panel (#19) shows them.
