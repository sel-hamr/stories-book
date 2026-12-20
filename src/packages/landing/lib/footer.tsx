import { useState } from "react";
import { CONTAINER, cx, Logo } from "../../ui/index";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Model", href: "#model" },
      { label: "Studio", href: "#studio" },
      { label: "How it works", href: "#how-it-works" },
      { label: "Pricing", href: "#pricing" },
    ],
  },
  {
    title: "Explore",
    links: [
      { label: "Tools", href: "#tools" },
      { label: "Use cases", href: "#use-cases" },
      { label: "Customers", href: "#proof" },
      { label: "Questions", href: "#faq" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Contact", href: "mailto:hello@softfocus.example.com" },
      { label: "Press", href: "mailto:press@softfocus.example.com" },
      { label: "Careers", href: "mailto:jobs@softfocus.example.com" },
      { label: "Back to top", href: "#top" },
    ],
  },
];

export function Footer() {
  const [subscribed, setSubscribed] = useState(false);
  return (
    <footer className="relative pt-20 pb-10 sm:pt-28">
      <div className={CONTAINER}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <a
              href="#top"
              aria-label="Softfocus home"
              className="inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <Logo className="h-[26px]" />
            </a>
            <p className="mt-6 max-w-[20ch] text-[clamp(26px,2.6vw,36px)] leading-[1.1] font-medium tracking-[-0.035em]">
              Notes from the studio, once a month.
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setSubscribed(true);
              }}
              className="mt-8 max-w-[26rem]"
            >
              <label htmlFor="newsletter" className="sr-only">
                Email address
              </label>
              <div className="flex h-14 items-center rounded-full bg-muted p-1.5 pl-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
                <input
                  id="newsletter"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  disabled={subscribed}
                  className="h-full min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-muted-foreground focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={subscribed}
                  className="h-full rounded-full bg-foreground px-5 text-[14px] font-medium text-background transition-[opacity,scale] duration-300 active:scale-95 disabled:opacity-70"
                >
                  {subscribed ? "Subscribed" : "Subscribe"}
                </button>
              </div>
              <p
                aria-live="polite"
                className={cx(
                  "mt-3 text-[13px] text-muted-foreground transition-opacity duration-500",
                  subscribed ? "opacity-100" : "opacity-0",
                )}
              >
                Thanks, the next issue is on its way to you.
              </p>
            </form>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-6 gap-y-10 sm:grid-cols-3 sm:gap-10 lg:col-span-6 lg:col-start-7"
          >
            {COLUMNS.map((column) => (
              <div key={column.title}>
                <p className="text-[13px] text-muted-foreground">{column.title}</p>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="-my-1 inline-block rounded-full py-1 text-[15px] transition-colors duration-300 hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-20 flex flex-col gap-3 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Softfocus. All rights reserved.</p>
          <p>Made for people who think in drafts.</p>
        </div>
      </div>
    </footer>
  );
}
