"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getLocale } from "../../../../packages/i18n/server";
import { currentAccount } from "../../../../packages/identity/server";
import type { PaymentMethod } from "../../../../packages/payments/index";
import { getCommerce } from "../../../../packages/payments/server";
import type { OrderState } from "../../../../packages/printing-pages/index";

/** The method the Parent picked, if it is offered now; card otherwise. */
const methodOf = (value: unknown): PaymentMethod => {
  const offered = getCommerce().methods;
  return offered.includes(value as PaymentMethod) ? (value as PaymentMethod) : "card";
};

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "");

/** Starts the online payment of an order and sends the Parent to pay it. */
export async function payPrintedBook(orderId: string, method: unknown): Promise<OrderState> {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const forwarded = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
  const page = `/account/printed-books/${encodeURIComponent(orderId)}`;
  const started = await getCommerce().buyPrintedBook(account.id, orderId, {
    returnUrl: page,
    locale: await getLocale(),
    method: methodOf(method),
    parentIp: forwarded || undefined,
  });
  if (started.kind === "checkout") redirect(started.session.checkoutUrl);
  return { error: started.kind === "not-payable" ? "not-payable" : "unavailable" };
}

/** Records a Printed Book order of this Story's Series, then starts paying it. */
export async function orderPrintedBook(
  _state: OrderState,
  formData: FormData,
): Promise<OrderState> {
  const account = await currentAccount();
  if (!account) redirect("/sign-in");
  const ordered = await getCommerce().printing.order(account.id, {
    storyIds: formData.getAll("storyIds").map(String),
    payment: text(formData, "payment") === "cod" ? "cod" : "full",
    locale: await getLocale(),
    recipient: text(formData, "recipient"),
    phone: text(formData, "phone"),
    address: text(formData, "address"),
    city: text(formData, "city"),
  });
  if (ordered.kind === "invalid") return { error: ordered.field };
  return payPrintedBook(ordered.order.id, formData.get("method"));
}

/** The order page's Pay button: an order left unpaid (or whose payment failed). */
export async function payOrder(
  orderId: string,
  _state: OrderState,
  formData: FormData,
): Promise<OrderState> {
  return payPrintedBook(orderId, formData.get("method"));
}
