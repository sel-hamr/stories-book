// Payments adapter entry point. No real provider yet: production refuses every checkout.
export { notConfiguredPayments } from "./lib/not-configured";
export type {
  CheckoutRequest,
  CheckoutSession,
  Payments,
  PaymentWebhookEvent,
  PaymentWebhookType,
} from "./lib/payments";
export { signWebhookBody, verifyWebhookSignature } from "./lib/webhook-signature";
