// Rows ↔ orders, and checking what a Parent typed for an order.
import { randomInt } from "node:crypto";
import type { printedBook } from "../../db/schema";
import { discountOf } from "./pricing";
import type { DeliveryAddress, InvalidOrderField, PrintedBook } from "./types";

type Row = typeof printedBook.$inferSelect;

export function orderOf(row: Row): PrintedBook {
  const discountMinor = discountOf(row.bookMinor, row.discountPercent);
  const paidOnlineMinor = row.paidReference ? row.dueOnlineMinor : 0;
  const cashDueMinor = row.payment === "cod" ? row.totalMinor - row.dueOnlineMinor : 0;
  return {
    id: row.id,
    accountId: row.accountId,
    seriesId: row.seriesId,
    storyIds: row.storyIds,
    title: row.title,
    payment: row.payment,
    status: row.status,
    locale: row.locale,
    price: {
      bookMinor: row.bookMinor,
      discountPercent: row.discountPercent,
      discountMinor,
      deliveryMinor: row.deliveryMinor,
      totalMinor: row.totalMinor,
    },
    dueOnlineMinor: row.dueOnlineMinor,
    paidOnlineMinor,
    cashDueMinor,
    recipient: row.recipient,
    phone: row.phone,
    address: row.address,
    city: row.city,
    carrier: row.carrier,
    trackingNumber: row.trackingNumber,
    cashCollectedAt: row.cashCollectedAt,
    cancelReason: row.cancelReason,
    parcelRefused: row.parcelRefused,
    createdAt: row.createdAt,
    statusChangedAt: row.statusChangedAt,
  };
}

const LIMITS: Record<keyof DeliveryAddress, number> = {
  recipient: 80,
  phone: 20,
  address: 300,
  city: 60,
};

/** The address trimmed, or the first field that is empty, too long or (phone) not a number. */
export function cleanAddress(
  input: DeliveryAddress,
): { kind: "ok"; address: DeliveryAddress } | { kind: "invalid"; field: InvalidOrderField } {
  const address = {} as DeliveryAddress;
  for (const field of ["recipient", "phone", "address", "city"] as const) {
    const value = (input[field] ?? "").trim().replace(/\s+/g, " ");
    if (!value || value.length > LIMITS[field]) return { kind: "invalid", field };
    address[field] = value;
  }
  if (!/^\+?[\d\s.-]{8,20}$/.test(address.phone)) return { kind: "invalid", field: "phone" };
  return { kind: "ok", address };
}

// No 0/O, 1/I: the Parent may read it out on the phone.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** An order number, e.g. `PB-4F7K2Q`. */
export function orderNumber(): string {
  let code = "";
  for (let at = 0; at < 6; at += 1) code += ALPHABET[randomInt(ALPHABET.length)];
  return `PB-${code}`;
}
