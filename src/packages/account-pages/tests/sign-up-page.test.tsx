import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LocaleProvider } from "../../i18n/client";
import { getMessages } from "../../i18n/index";
import { SignUpPage } from "../index";

// The language switch needs the App Router, which a static render does not mount.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh() {} }),
  usePathname: () => "/sign-up",
}));

function renderSignUp(locale: "en" | "fr" | "ar") {
  return renderToStaticMarkup(
    <LocaleProvider locale={locale} messages={getMessages(locale)}>
      <SignUpPage google={false} />
    </LocaleProvider>,
  );
}

function heading(html: string) {
  const match = html.match(/<h1 class="([^"]*)">(.*?)<\/h1>/);
  if (!match) throw new Error("no h1 in the sign-up page");
  return { classes: match[1].split(" "), text: match[2].replace(/<!-- -->/g, "") };
}

describe("sign-up page heading", () => {
  it("reads as one title in every locale", () => {
    expect(heading(renderSignUp("en")).text).toBe("Create your Account.");
    expect(heading(renderSignUp("fr")).text).toBe("Créez votre Compte.");
    expect(heading(renderSignUp("ar")).text).toBe("أنشئ حسابك.");
  });

  // At 56px "Create your Account." is ~493px wide and broke over two lines in the 440px column.
  it("caps its size so the title fits the 440px form column on one line", () => {
    const { classes } = heading(renderSignUp("en"));
    expect(classes).toContain("text-[clamp(36px,4.4vw,48px)]");
    expect(classes).not.toContain("text-[clamp(36px,4.4vw,56px)]");
  });
});
