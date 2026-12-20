// Entry point: the package's public interface.
// Copy-me template: duplicate this package or delete it.
import { buildGreeting } from "./lib/impl";

/** Greet someone by name. Whitespace is normalized; an empty name greets a stranger. */
export function greet(name: string): string {
  return buildGreeting(name);
}
