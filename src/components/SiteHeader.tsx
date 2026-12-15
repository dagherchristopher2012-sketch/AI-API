"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { NAV, SITE } from "@/lib/site";
import { ThemeToggle } from "./ThemeToggle";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  const isActive = (href: string) => pathname === href || pathname?.startsWith(href);

  return (
    <header className="border-b border-border bg-surface">
      <div className="container-page flex min-h-[72px] items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 text-ink no-underline" aria-label={`${SITE.name}, home`}>
          <Mark />
          <span className="font-display text-[19px] font-semibold tracking-[-0.01em]">{SITE.name}</span>
        </Link>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="inline-flex min-h-11 items-center rounded-md px-3 text-[16px] font-bold text-ink-secondary no-underline hover:bg-surface-alt hover:text-ink aria-[current=page]:bg-surface-tint aria-[current=page]:text-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            type="button"
            className="btn btn-secondary px-3 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={20} strokeWidth={1.75} aria-hidden /> : <Menu size={20} strokeWidth={1.75} aria-hidden />}
            <span>Menu</span>
          </button>
        </div>
      </div>
      <nav id="mobile-nav" aria-label="Main" hidden={!open} className="border-t border-border lg:hidden">
        <ul className="container-page grid gap-1 py-3">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="flex min-h-11 items-center rounded-md px-3 font-bold text-ink no-underline hover:bg-surface-alt aria-[current=page]:bg-surface-tint aria-[current=page]:text-primary"
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

/** Wordmark glyph: the three nested boundaries from the design system. */
function Mark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <rect x="1" y="1" width="26" height="26" rx="8" fill="var(--boundary-3)" />
      <rect x="5" y="7" width="18" height="15" rx="5" fill="var(--boundary-2)" />
      <rect x="9" y="12" width="9" height="6" rx="2.5" fill="var(--boundary-1)" />
    </svg>
  );
}
