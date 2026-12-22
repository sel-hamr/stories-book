"use client";

import type { ReactNode } from "react";
import { AccountFrame } from "../../account-pages/shell";
import { cx } from "../../ui/index";
import { FOCUS } from "./styles";

// The admin panel is used by Admins only: its own labels are in English. What Parents see (catalogue
// labels, emails) stays translated.
const AREAS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/accounts", label: "Accounts" },
  { href: "/admin/payments", label: "Pending payments" },
  { href: "/admin/printed-books", label: "Printed Books" },
  { href: "/admin/public-stories", label: "Public Stories" },
  { href: "/admin/plans", label: "Plans" },
  { href: "/admin/catalogues", label: "Catalogues" },
  { href: "/admin/generations", label: "Generations" },
  { href: "/admin/audit", label: "Audit log" },
] as const;

export type AdminArea = (typeof AREAS)[number]["href"];

/** The admin panel's frame: the signed-in header, the areas, then the page. */
export function AdminFrame({
  area,
  title,
  lead,
  children,
}: {
  area: AdminArea;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <AccountFrame title={title} lead={lead} admin>
      <nav aria-label="Admin" className="-mt-6 flex flex-wrap gap-2">
        {AREAS.map((link) => (
          <a
            key={link.href}
            href={link.href}
            aria-current={link.href === area ? "page" : undefined}
            className={cx(
              "inline-flex h-9 items-center rounded-full border px-4 text-[14px]",
              link.href === area
                ? "border-transparent bg-muted font-medium"
                : "border-foreground/12 text-foreground/70 hover:text-foreground",
              FOCUS,
            )}
          >
            {link.label}
          </a>
        ))}
      </nav>
      <div className="space-y-10">{children}</div>
    </AccountFrame>
  );
}
