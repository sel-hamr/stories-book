export const billingEn = {
  paymentEmails: {
    action: "Go to my Account",
    renewalFailed: {
      subject: "We couldn't renew your {plan} Plan",
      retry:
        "Your card was declined when renewing your {plan} Plan. We will try again in a few days. Your Plan stays active until {date}; update your card before then to keep it.",
      last: "Your card was declined again when renewing your {plan} Plan. On {date} your Account goes back to Free if the renewal is still unpaid.",
    },
    downgraded: {
      subject: "Your Account is back on Free",
      cancelled:
        "Your subscription ended as you asked. Your Stories stay readable and your Pack Credits are kept. Plan Credits left from Pro are gone.",
      unpaid:
        "We couldn't renew your subscription, so your Account is back on Free. Your Stories stay readable and your Pack Credits are kept. Plan Credits left from Pro are gone.",
      expired:
        "Your prepaid period ended without a new payment, so your Account is back on Free. Your Stories stay readable and your Pack Credits are kept. Plan Credits left from Pro are gone. You can go Pro again from your Account at any time.",
    },
    transferValidated: {
      subject: "Your bank transfer is confirmed",
      body: "We received your transfer {reference} of {amount}. Your purchase is active on your Account now.",
    },
    transferRejected: {
      subject: "We couldn't confirm your bank transfer",
      body: "We couldn't confirm your transfer {reference} of {amount}, so nothing was added to your Account. Reason: {reason}. You can start a new transfer or pay another way from your Account.",
    },
    prepaidReminder: {
      subject: "Your {plan} Plan ends on {date}",
      body: "Your prepaid {plan} Plan ends on {date}. To keep it, send {amount} by bank transfer to {holder}, {bank}, RIB {rib}, with the reference {reference} in the transfer label, then upload the receipt. Without a payment, your Account goes back to Free on {date}.",
      action: "Upload my receipt",
      bodyOnline:
        "Your prepaid {plan} Plan ends on {date}. To keep it, pay the next period ({amount}) from your Account. Without a payment, your Account goes back to Free on {date}.",
      actionOnline: "Pay the next period",
      footer: "Prefer paying online? Go Pro again from your Account with YouCan Pay.",
    },
  },
  priceEmails: {
    subject: "Your {plan} Plan price changes on {date}",
    body: "On {date}, your {plan} Plan moves to a new version at {amount} a month (it was {previous}). Nothing changes before then, and you can change or cancel your Plan from your Account.",
    bodyYearly:
      "On {date}, your {plan} Plan moves to a new version at {amount} a year (it was {previous}). Nothing changes before then, and you can change or cancel your Plan from your Account.",
    action: "Go to my Account",
  },
  billing: {
    title: "Plan and payments",
    current: "You are on the {plan} Plan.",
    renews: "Renews on {date} ({amount}).",
    endsOn: "Ends on {date}. It won't renew, and nothing is refunded.",
    grace:
      "Your last renewal failed. We will try again; your Plan ends on {date} if it stays unpaid.",
    monthly: "Go Pro, {amount} a month",
    yearly: "Go Pro, {amount} a year",
    proPitch: "{credits} Credits every month, up to {children} Child Profiles, HD illustrations.",
    cancel: "Cancel at period end",
    confirmCancel: "Cancel your subscription? You keep Pro until the end of the paid period.",
    resume: "Keep my subscription",
    packTitle: "Credit Pack",
    pack: "Buy {credits} Credits for {amount}",
    packHint: "Pack Credits never reset and are spent after your Plan Credits.",
    returned: "Thanks! Your payment is being confirmed; it shows up here in a moment.",
  },
};
