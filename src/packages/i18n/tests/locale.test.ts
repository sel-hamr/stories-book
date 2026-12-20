import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  directionOf,
  format,
  getMessages,
  LANGUAGE_NAMES,
  LOCALES,
  localeOfHeaders,
  resolveLocale,
} from "../index";

describe("resolveLocale", () => {
  it("falls back to French with no cookie and no Accept-Language", () => {
    expect(resolveLocale({})).toBe("fr");
    expect(DEFAULT_LOCALE).toBe("fr");
  });

  it("uses the cookie the visitor chose over the browser languages", () => {
    expect(resolveLocale({ cookie: "ar", acceptLanguage: "en-US,en;q=0.9" })).toBe("ar");
  });

  it("ignores a cookie that is not a supported locale", () => {
    expect(resolveLocale({ cookie: "de", acceptLanguage: "en-GB" })).toBe("en");
  });

  it("picks the best supported Accept-Language by quality, matching regional variants", () => {
    expect(resolveLocale({ acceptLanguage: "ar-MA,ar;q=0.9,fr;q=0.8" })).toBe("ar");
    expect(resolveLocale({ acceptLanguage: "de-DE;q=0.9,en;q=0.5,fr;q=0.7" })).toBe("fr");
    expect(resolveLocale({ acceptLanguage: "EN-us" })).toBe("en");
  });

  it("falls back to French when no browser language is supported", () => {
    expect(resolveLocale({ acceptLanguage: "de,es;q=0.8" })).toBe("fr");
    expect(resolveLocale({ acceptLanguage: "en;q=0, de" })).toBe("fr");
  });
});

describe("directionOf", () => {
  it("lays Arabic out right to left and the others left to right", () => {
    expect(directionOf("ar")).toBe("rtl");
    expect(directionOf("fr")).toBe("ltr");
    expect(directionOf("en")).toBe("ltr");
  });
});

describe("getMessages", () => {
  it("has the same keys in every locale, with no empty strings", () => {
    const shape = (value: unknown): unknown => {
      if (typeof value === "string") return value.trim() === "" ? "EMPTY" : "string";
      if (typeof value === "function") return "function";
      if (Array.isArray(value)) return value.map(shape);
      if (value && typeof value === "object") {
        return Object.fromEntries(
          Object.entries(value)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, inner]) => [key, shape(inner)]),
        );
      }
      return typeof value;
    };
    const english = shape(getMessages("en"));
    for (const locale of LOCALES) expect(shape(getMessages(locale))).toEqual(english);
  });

  it("names each language in its own script for the switch", () => {
    expect(LANGUAGE_NAMES.ar).toBe("العربية");
    expect(LANGUAGE_NAMES.fr).toBe("Français");
    expect(LANGUAGE_NAMES.en).toBe("English");
  });

  it("translates the Account pages", () => {
    expect(getMessages("fr").auth.signIn.submit).toBe("Se connecter");
    expect(getMessages("ar").auth.signIn.submit).toBe("تسجيل الدخول");
  });
});

describe("format", () => {
  it("fills named placeholders and leaves unknown ones", () => {
    expect(format("{index} of {count}", { index: 2, count: 6 })).toBe("2 of 6");
    expect(format("Hi {name}", {})).toBe("Hi {name}");
  });
});

describe("localeOfHeaders", () => {
  it("reads the locale cookie first, then Accept-Language, else French", () => {
    const cookie = "theme=dark; locale=ar; other=1";
    expect(localeOfHeaders(new Headers({ cookie, "accept-language": "en" }))).toBe("ar");
    expect(localeOfHeaders(new Headers({ cookie: "locale=de", "accept-language": "en" }))).toBe(
      "en",
    );
    expect(localeOfHeaders(new Headers())).toBe("fr");
  });
});
