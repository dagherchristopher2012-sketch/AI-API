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
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 24);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  // On the home page the header sits over the blue hero until the reader scrolls or opens the menu.
  const overHero = pathname === "/" && !scrolled && !open;
  const isActive = (href: string) => pathname === href || pathname?.startsWith(href);

  return (
    <header className="site-header sticky top-0 z-40 border-b border-border/70 bg-surface/85 backdrop-blur-md transition-colors" data-over-hero={overHero || undefined}>
      <div className="container-page flex h-[68px] items-center justify-between gap-4">
        <Link href="/" className="brand flex min-h-11 items-center gap-2 text-ink no-underline" aria-label={`${SITE.name}, home`}>
          <Mark />
          <span className="whitespace-nowrap text-[17px] font-semibold">{SITE.name}</span>
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {NAV.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="nav-link inline-flex min-h-10 items-center rounded-lg px-3 text-[15px] font-medium text-ink-secondary no-underline hover:bg-surface-tint hover:text-ink aria-[current=page]:bg-surface-tint aria-[current=page]:text-ink"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/calculate/" className="btn btn-primary hidden h-10 min-h-10 px-4 text-[15px] sm:inline-flex">
            Check your AI use
          </Link>
          <button
            type="button"
            className="btn btn-secondary h-11 w-11 px-0 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X size={20} strokeWidth={1.75} aria-hidden /> : <Menu size={20} strokeWidth={1.75} aria-hidden />}
          </button>
        </div>
      </div>
      <nav id="mobile-nav" aria-label="Main" hidden={!open} className="border-t border-border bg-surface md:hidden">
        <ul className="container-page grid gap-1 py-3">
          {NAV.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className="flex min-h-12 items-center rounded-lg px-3 text-[17px] font-medium text-ink no-underline hover:bg-surface-tint aria-[current=page]:bg-surface-tint"
              >
                {item.label}
              </Link>
            </li>
          ))}
          <li className="pt-2 sm:hidden">
            <Link href="/calculate/" className="btn btn-primary w-full">
              Check your AI use
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}

/** Wordmark glyph: a filled water drop in the accent colour. */
export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="text-accent">
      <path d="M12 2.2S4.6 10.6 4.6 15.2a7.4 7.4 0 0 0 14.8 0C19.4 10.6 12 2.2 12 2.2Z" fill="currentColor" />
      <path d="M8.6 15.4a3.4 3.4 0 0 0 3.4 3.4" fill="none" stroke="#fff" strokeOpacity="0.85" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
