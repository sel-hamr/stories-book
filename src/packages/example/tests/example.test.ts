import { describe, expect, it } from "vitest";
import { greet } from "../index";

describe("example package", () => {
  it("greets by name", () => {
    expect(greet("Ada")).toBe("Hello, Ada!");
  });

  it("normalizes whitespace", () => {
    expect(greet("  Ada   Lovelace ")).toBe("Hello, Ada Lovelace!");
  });

  it("greets a stranger when the name is empty", () => {
    expect(greet("   ")).toBe("Hello, stranger!");
  });
});
