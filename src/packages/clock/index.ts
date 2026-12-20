// Clock adapter: the domain reads the current time only through a Clock, so time rules are testable.
export type { Clock } from "./lib/clock";
export { systemClock } from "./lib/clock";
