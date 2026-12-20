"use client";

import { AuthShell, FormMessage, TextLink } from "../../../packages/account-pages/shell";
import { useMessages } from "../../../packages/i18n/client";
import { format } from "../../../packages/i18n/index";
import type { Checkout, MockCheckoutAction } from "../../../packages/payments/index";
import { PRIMARY_BUTTON, SECONDARY_BUTTON } from "./styles";

// Same order as MOCK_CHECKOUT_ACTIONS; kept here so this client view imports no server code.
const ACTIONS: MockCheckoutAction[] = [
  "pay-success",
  "pay-fail",
  "trigger-renewal",
  "renewal-fail",
];

export function StartTestCheckoutView({ start }: { start: () => Promise<void> }) {
  const text = useMessages().devCheckout;
  return (
    <AuthShell title={text.title} accent={text.accent} lead={text.startLead}>
      <form action={start}>
        <button type="submit" className={PRIMARY_BUTTON}>
          {text.start}
        </button>
      </form>
    </AuthShell>
  );
}

interface MockCheckoutViewProps {
  checkout: Checkout;
  /** HTTP status the webhook route answered to the last button press. */
  sent?: string;
  send: (formData: FormData) => Promise<void>;
}

export function MockCheckoutView({ checkout, sent, send }: MockCheckoutViewProps) {
  const text = useMessages().devCheckout;
  return (
    <AuthShell
      title={text.title}
      accent={text.accent}
      lead={text.lead}
      footer={<TextLink href={checkout.returnUrl}>{text.back}</TextLink>}
    >
      <div className="space-y-6">
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-[15px]">
          <dt className="text-muted-foreground">{text.item}</dt>
          <dd>{checkout.item}</dd>
          <dt className="text-muted-foreground">{text.amount}</dt>
          <dd>
            <bdi>{(checkout.amountMinor / 100).toFixed(2)} MAD</bdi>
          </dd>
          <dt className="text-muted-foreground">{text.status}</dt>
          <dd className="font-medium">{text.statuses[checkout.status]}</dd>
        </dl>
        {sent && <FormMessage tone="info">{format(text.sent, { status: sent })}</FormMessage>}
        <form action={send} className="grid gap-3 sm:grid-cols-2">
          {ACTIONS.map((action, index) => (
            <button
              key={action}
              type="submit"
              name="action"
              value={action}
              className={index === 0 ? PRIMARY_BUTTON : SECONDARY_BUTTON}
            >
              {text.actions[action]}
            </button>
          ))}
        </form>
        <section aria-labelledby="mock-events-title">
          <h2 id="mock-events-title" className="text-[17px] font-medium">
            {text.events}
          </h2>
          {checkout.events.length === 0 ? (
            <p className="mt-2 text-[14px] text-muted-foreground">{text.noEvents}</p>
          ) : (
            <ol className="mt-2 space-y-1">
              {checkout.events.map((event) => (
                <li key={event.id} dir="ltr" className="font-mono text-[13px]">
                  {event.receivedAt.toISOString()} {event.type}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </AuthShell>
  );
}
