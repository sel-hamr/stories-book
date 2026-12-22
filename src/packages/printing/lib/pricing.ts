import type { PrintedBookPrice } from "./types";

/** Delivery anywhere in Morocco, MAD centimes, until it is admin data. */
export const PRINTED_BOOK_DELIVERY_MINOR = 3000;
/** Share of the total paid online for cash on delivery: books are personalised, never returned. */
export const COD_DEPOSIT_PERCENT = 30;

/** What the Plan's discount takes off the book price, MAD centimes. */
export const discountOf = (bookMinor: number, discountPercent: number) =>
  Math.round((bookMinor * discountPercent) / 100);

/**
 * The book price minus the Plan's discount, plus delivery. For cash on delivery the courier
 * collects at most 70% of the total in whole dirhams; the rest (about 30%) is the deposit online.
 */
export function priceOf(
  bookMinor: number,
  discountPercent: number,
  deliveryMinor: number,
): PrintedBookPrice {
  const discountMinor = discountOf(bookMinor, discountPercent);
  const totalMinor = bookMinor - discountMinor + deliveryMinor;
  const cashMinor = Math.floor((totalMinor * (100 - COD_DEPOSIT_PERCENT)) / 100 / 100) * 100;
  const depositMinor = totalMinor - cashMinor;
  return {
    bookMinor,
    discountPercent,
    discountMinor,
    deliveryMinor,
    totalMinor,
    depositMinor,
    cashMinor,
  };
}
