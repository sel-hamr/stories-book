import { useState } from "react";
import { useMessages } from "../../i18n/client";
import { CONTAINER, cx, Logo } from "../../ui/index";

// Where each footer link goes, in the same order as `footer.columns` in the dictionaries.
const COLUMN_LINKS = [
  ["#how-it-works", "#styles", "#features", "#tones"],
  ["#trust", "#pricing", "#faq"],
  ["mailto:hello@storiesbook.ma", "mailto:print@storiesbook.ma", "#top"],
];

export function Footer() {
  const { common, footer } = useMessages();
  const [subscribed, setSubscribed] = useState(false);
  return (
    <footer className="relative pt-20 pb-10 sm:pt-28">
      <div className={CONTAINER}>
        <div className="grid grid-cols-[minmax(0,1fr)] gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <a
              href="#top"
              aria-label={common.home}
              className="inline-flex rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
            >
              <Logo className="text-[22px]" />
            </a>
            <p className="mt-6 max-w-[20ch] font-display text-[clamp(26px,2.6vw,36px)] leading-[1.12] font-medium tracking-[-0.02em]">
              {footer.newsletterTitle}
            </p>
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setSubscribed(true);
              }}
              className="mt-8 max-w-[26rem]"
            >
              <label htmlFor="newsletter" className="sr-only">
                {footer.email}
              </label>
              <div className="flex h-14 items-center rounded-full bg-muted p-1.5 ps-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
                <input
                  id="newsletter"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  dir="ltr"
                  disabled={subscribed}
                  className="h-full min-w-0 flex-1 bg-transparent text-[15px] rtl:text-right placeholder:text-muted-foreground focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={subscribed}
                  className="h-full rounded-full bg-foreground px-5 text-[14px] font-medium text-background transition-[opacity,scale] duration-300 active:scale-95 disabled:opacity-70"
                >
                  {subscribed ? footer.subscribed : footer.subscribe}
                </button>
              </div>
              <p
                aria-live="polite"
                className={cx(
                  "mt-3 text-[13px] text-muted-foreground transition-opacity duration-500",
                  subscribed ? "opacity-100" : "opacity-0",
                )}
              >
                {footer.thanks}
              </p>
            </form>
          </div>
          <nav
            aria-label={footer.label}
            className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-6 gap-y-10 sm:grid-cols-3 sm:gap-10 lg:col-span-6 lg:col-start-7"
          >
            {footer.columns.map((column, columnIndex) => (
              <div key={column.title}>
                <p className="text-[13px] text-muted-foreground">{column.title}</p>
                <ul className="mt-4 flex flex-col gap-2.5">
                  {column.links.map((label, linkIndex) => (
                    <li key={label}>
                      <a
                        href={COLUMN_LINKS[columnIndex]?.[linkIndex]}
                        className="-my-1 inline-block rounded-full py-1 text-[15px] transition-colors duration-300 hover:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
                      >
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        {/* End padding keeps the legal line clear of the fixed colour-mode switch. */}
        <div className="mt-20 flex flex-col gap-3 pe-14 text-[13px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{footer.rights}</p>
          <p>{footer.legal}</p>
        </div>
      </div>
    </footer>
  );
}
