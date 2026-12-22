// The email a Parent gets at each status change of a Printed Book order, in the language they
// ordered in, with the carrier and tracking number once shipped and the reason when cancelled.
import type { Database } from "../../db/index";
import { type Email, linkEmail } from "../../email/index";
import { format, getMessages, formatMoney as money } from "../../i18n/index";
import { contactOf } from "../../identity/contact";
import type { PrintedBook } from "./types";

export async function emailStatus(
  deps: { db: Database; email: Email; appUrl: string },
  order: PrintedBook,
): Promise<void> {
  const parent = await contactOf(deps.db, order.accountId);
  if (!parent || order.status === "pending-payment") return;
  const { locale } = order;
  const messages = getMessages(locale);
  const text = messages.printingEmails;
  const values = {
    title: order.title,
    order: order.id,
    carrier: order.carrier ?? "",
    tracking: order.trackingNumber ?? "",
    reason: order.cancelReason ?? "",
    paid: money(order.paidOnlineMinor, locale),
    cash: money(order.cashDueMinor, locale),
  };
  const status = order.parcelRefused ? "refused" : order.status;
  const body =
    status === "delivered" && order.payment === "cod" ? text.body.cashCollected : text.body[status];
  await deps.email.send(
    linkEmail({
      to: parent.email,
      locale,
      subject: format(text.subject[status], values),
      greeting: format(messages.accountEmails.greeting, { name: parent.name }),
      body: format(body, values),
      action: text.action,
      url: `${deps.appUrl}/account/printed-books/${encodeURIComponent(order.id)}`,
    }),
  );
}
