import type { PrintedBookPrice } from "./types";

/** Delivery anywhere in Morocco, MAD centimes, until it is admin data. */
export const PRINTED_BOOK_DELIVERY_MINOR = 3000;
/** Share of the total paid online for cash on delivery: books are personalised, never returned. */
export const COD_DEPOSIT_PERCENT = 30;

/**
 * The book price minus the Plan's discount, plus delivery. The cash on delivery deposit is 30% of
 * the total rounded up to the dirham, so the cash left is a round amount for the courier.
 */
export function priceOf(
  bookMinor: number,
  discountPercent: number,
  deliveryMinor: number,
): PrintedBookPrice {
  const discountMinor = Math.round((bookMinor * discountPercent) / 100);
  const totalMinor = bookMinor - discountMinor + deliveryMinor;
  const depositMinor = Math.min(
    totalMinor,
    Math.ceil((totalMinor * COD_DEPOSIT_PERCENT) / 100 / 100) * 100,
  );
  return { bookMinor, discountPercent, discountMinor, deliveryMinor, totalMinor, depositMinor };
}
