// Printing entry point: Printed Book orders. Priced from the Plan (book price minus the Plan's
// discount, plus delivery), paid online in full or as a ~30% deposit for cash on delivery, then
// moved by an Admin: Printing, Shipped (carrier and tracking required), Delivered (Cash collected
// for cash on delivery) or Cancelled with a reason. Each change emails the Parent.

export { PRINTED_BOOK_STATUSES } from "../db/schema";
export { COD_DEPOSIT_PERCENT, PRINTED_BOOK_DELIVERY_MINOR } from "./lib/pricing";
export { createPrinting } from "./lib/printing";
export { nextSteps } from "./lib/steps";
export type {
  AlsoApply,
  BookChapter,
  DeliveryAddress,
  InvalidOrderField,
  MoveResult,
  OrderChange,
  OrderInput,
  OrderResult,
  PrintedBook,
  PrintedBookPayment,
  PrintedBookPrice,
  PrintedBookStatus,
  Printing,
  PrintingDependencies,
} from "./lib/types";
