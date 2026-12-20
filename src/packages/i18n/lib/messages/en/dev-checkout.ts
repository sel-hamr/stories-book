export const devCheckoutEn = {
  devCheckout: {
    metaTitle: "Mock checkout",
    title: "Mock",
    accent: "checkout.",
    lead: "Development only (PAYMENTS_MODE=mock). Each button posts the webhook a real provider would send to the real webhook route.",
    startLead:
      "Start a test checkout for your Account: 99 MAD, Pro monthly. It opens the mock checkout page.",
    start: "Start a test checkout",
    item: "Item",
    amount: "Amount",
    status: "Status",
    statuses: { pending: "Pending", paid: "Paid", failed: "Failed" },
    actions: {
      "pay-success": "Pay success",
      "pay-fail": "Pay fail",
      "trigger-renewal": "Trigger renewal",
      "renewal-fail": "Renewal fail",
    },
    sent: "Webhook sent: the handler answered {status}.",
    events: "Webhooks received",
    noEvents: "None yet.",
    back: "Back to where the checkout started",
  },
};
