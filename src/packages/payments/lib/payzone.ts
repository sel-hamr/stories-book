import type { Payments, PaymentWebhookEvent } from "./payments";

// Payzone runs PayXpert's Connect2Pay "Payment Page API" (developers.payzone.ma, read from the
// Wayback snapshot of 2025; the live site blocks scripted access). Every call uses HTTP Basic
// auth with the originator id and password. The flat request format of API 002.62 is used.
const API_VERSION = "002.62";
const SUCCESS = "000";

export interface PayzoneConfig {
  originator: string;
  password: string;
  /** Public origin of the app: Payzone posts callbacks and sends Parents back here. */
  appUrl: string;
  /** Default https://paiement.payzone.ma. */
  baseUrl?: string;
  /** Injected in tests; the global fetch otherwise. */
  fetch?: typeof fetch;
}

/** One transaction attempt of a payment, as the status call lists it. */
interface Attempt {
  transactionID?: string | number;
  operation?: string;
  resultCode?: string;
  amount?: number;
  orderID?: string;
}

interface PaymentStatus {
  merchantToken?: string;
  orderID?: string;
  order?: { id?: string };
  amount?: number;
  transactions?: Attempt[];
}

const INITIAL_OPERATIONS = new Set(["sale", "authorize"]);

/**
 * Card payments through Payzone. A checkout is a hosted payment page; its result arrives as a
 * callback, which is never trusted as such: its merchant token is used to re-read the payment
 * status from Payzone with our credentials. Renewals rebill the first successful transaction.
 */
export function createPayzonePayments(config: PayzoneConfig): Payments {
  const baseUrl = (config.baseUrl ?? "https://paiement.payzone.ma").replace(/\/$/, "");
  const doFetch = config.fetch ?? fetch;
  const authorization = `Basic ${Buffer.from(`${config.originator}:${config.password}`).toString("base64")}`;

  async function call<T>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
    const response = await doFetch(`${baseUrl}${path}`, {
      method,
      headers: {
        authorization,
        accept: "application/json",
        ...(body ? { "content-type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error(`Payzone ${method} ${path} answered ${response.status}`);
    return (await response.json()) as T;
  }

  return {
    async startCheckout(request) {
      const reference = `pz_${crypto.randomUUID().replaceAll("-", "")}`;
      const returnTo = new URL(request.returnUrl, config.appUrl);
      const redirect = new URL("/api/payments/return", config.appUrl);
      redirect.searchParams.set("to", `${returnTo.pathname}${returnTo.search}`);
      const prepared = await call<{ code?: string; message?: string; customerToken?: string }>(
        "POST",
        "/payment/prepare",
        {
          apiVersion: API_VERSION,
          orderID: reference,
          currency: "MAD",
          amount: request.amountMinor,
          orderDescription: request.item,
          shopperID: request.accountId.slice(0, 32),
          shippingType: "Virtual",
          paymentMethod: "CreditCard",
          paymentMode: "Single",
          operation: "Sale",
          secure3d: true,
          ctrlRedirectURL: redirect.toString(),
          ctrlCallbackURL: new URL("/api/payments/webhook", config.appUrl).toString(),
          ctrlCustomData: reference,
        },
      );
      if (prepared.code !== "200" || !prepared.customerToken) {
        throw new Error(`Payzone refused the payment: ${prepared.code} ${prepared.message ?? ""}`);
      }
      return { reference, checkoutUrl: `${baseUrl}/payment/${prepared.customerToken}` };
    },

    async readWebhook(body) {
      const merchantToken = merchantTokenOf(body);
      if (!merchantToken) return null;
      let status: PaymentStatus;
      try {
        status = await call<PaymentStatus>(
          "GET",
          `/payment/${encodeURIComponent(merchantToken)}/status?apiVersion=${API_VERSION}`,
        );
      } catch {
        return null;
      }
      return eventOf(status);
    },

    async chargeAgain({ reference, chargeToken, amountMinor }) {
      if (!chargeToken) throw new Error(`No Payzone transaction to rebill for ${reference}`);
      const answer = await call<{ code?: string; transactionID?: string | number }>(
        "POST",
        `/transaction/${encodeURIComponent(chargeToken)}/rebill`,
        { apiVersion: API_VERSION, amount: amountMinor },
      );
      const id = answer.transactionID ? String(answer.transactionID) : crypto.randomUUID();
      return {
        id: `payzone:${id}`,
        type: answer.code === SUCCESS ? "renewal.succeeded" : "renewal.failed",
        reference,
        amountMinor,
      };
    },
  };
}

function merchantTokenOf(body: string): string | null {
  try {
    const value = JSON.parse(body) as { merchantToken?: unknown };
    return typeof value.merchantToken === "string" && value.merchantToken
      ? value.merchantToken
      : null;
  } catch {
    return null;
  }
}

/** The event for the payment's latest initial transaction attempt, or null when none is known. */
function eventOf(status: PaymentStatus): PaymentWebhookEvent | null {
  const attempts = (status.transactions ?? []).filter((attempt) =>
    INITIAL_OPERATIONS.has((attempt.operation ?? "").toLowerCase()),
  );
  const last = attempts.at(-1);
  const reference = status.orderID ?? status.order?.id ?? last?.orderID;
  if (!last?.transactionID || !reference) return null;
  const transactionId = String(last.transactionID);
  const succeeded = last.resultCode === SUCCESS;
  return {
    id: `payzone:${transactionId}`,
    type: succeeded ? "payment.succeeded" : "payment.failed",
    reference,
    amountMinor: last.amount ?? status.amount ?? 0,
    ...(succeeded ? { chargeToken: transactionId } : {}),
  };
}
