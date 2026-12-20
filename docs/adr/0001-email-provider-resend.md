# Resend sends our email, behind the Email adapter

Stories Book sends transactional email (verification, password reset, email change now; generation done, payments, order status, renewal reminders and moderation notices later) to Parents in Morocco, in French, English and Arabic. We send it with Resend, called only from the Email adapter (`src/packages/email`), so the domain never talks to a provider directly and tests use the Email fake. Resend has a simple API and a usable free tier, and is quick to set up for a small team.

## Considered Options

- **Postmark**: excellent transactional deliverability, but paid from the first email and stricter account approval.
- **Amazon SES**: cheapest at volume, but sandbox approval, more setup (IAM, regions) and no product UI worth having at our size.
- **Brevo**: generous free tier and EU-hosted, but its API and templates lean towards marketing email.

## Consequences

- The sending domain needs SPF, DKIM (records from Resend) and a DMARC policy before launch, or mail lands in spam.
- Swapping provider means one new adapter in `src/packages/email`; templates live in the app, not in Resend.
